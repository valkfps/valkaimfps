/**
 * Leitor mínimo do IndexedDB do Chromium (LevelDB em disco), para ler dados de apps feitos com
 * CEF/Electron direto da pasta do perfil (ex.: o EasyAim). Roda no navegador, sem dependências:
 * - LevelDB: tabelas .ldb (blocos com Snappy) e o .log (write-ahead log), ficando a versão mais nova
 *   de cada chave;
 * - chaves do IndexedDB (prefixo banco/store/índice) e nomes dos object stores;
 * - valores serializados pelo Blink/V8 (objetos, arrays, strings, números, datas, Map/Set).
 * Só leitura. Valores trocados por blob (muito grandes) são ignorados.
 */

/* ───────────── Bytes ───────────── */

class Leitor {
  pos: number;
  b: Uint8Array;
  fim: number;
  constructor(b: Uint8Array, inicio = 0, fim = b.length) {
    this.b = b;
    this.pos = inicio;
    this.fim = fim;
  }
  get acabou() {
    return this.pos >= this.fim;
  }
  u8() {
    if (this.pos >= this.fim) throw new Error("fim inesperado");
    return this.b[this.pos++];
  }
  varint(): number {
    let r = 0;
    let mult = 1;
    for (let i = 0; i < 10; i++) {
      const x = this.u8();
      r += (x & 0x7f) * mult;
      if (!(x & 0x80)) return r;
      mult *= 128;
    }
    throw new Error("varint inválido");
  }
  bytes(n: number) {
    if (this.pos + n > this.fim) throw new Error("fim inesperado");
    const s = this.b.subarray(this.pos, this.pos + n);
    this.pos += n;
    return s;
  }
  u32() {
    const v = new DataView(this.b.buffer, this.b.byteOffset + this.pos, 4).getUint32(0, true);
    this.pos += 4;
    return v;
  }
  f64() {
    const v = new DataView(this.b.buffer, this.b.byteOffset + this.pos, 8).getFloat64(0, true);
    this.pos += 8;
    return v;
  }
}

/* ───────────── Snappy (formato bruto) ───────────── */

export function snappyDescomprimir(src: Uint8Array): Uint8Array {
  const r = new Leitor(src);
  const tam = r.varint();
  const out = new Uint8Array(tam);
  let o = 0;
  while (!r.acabou) {
    const tag = r.u8();
    const tipo = tag & 3;
    if (tipo === 0) {
      let len = tag >> 2;
      if (len >= 60) {
        const nb = len - 59;
        len = 0;
        for (let i = 0; i < nb; i++) len |= r.u8() << (8 * i);
        len >>>= 0;
      }
      len += 1;
      out.set(r.bytes(len), o);
      o += len;
      continue;
    }
    let len: number;
    let off: number;
    if (tipo === 1) {
      len = ((tag >> 2) & 7) + 4;
      off = ((tag >> 5) << 8) | r.u8();
    } else if (tipo === 2) {
      len = (tag >> 2) + 1;
      off = r.u8() | (r.u8() << 8);
    } else {
      len = (tag >> 2) + 1;
      off = (r.u8() | (r.u8() << 8) | (r.u8() << 16) | (r.u8() << 24)) >>> 0;
    }
    if (off === 0 || off > o) throw new Error("snappy: offset inválido");
    for (let i = 0; i < len; i++, o++) out[o] = out[o - off];
  }
  return o === tam ? out : out.subarray(0, o);
}

/* ───────────── LevelDB ───────────── */

interface Registro {
  seq: number;
  apagado: boolean;
  valor: Uint8Array;
}

/** chave (bytes em latin1) → versão mais nova */
type Tabela = Map<string, Registro & { chave: Uint8Array }>;

const latin1 = (b: Uint8Array) => {
  let s = "";
  for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096));
  return s;
};

function guardar(t: Tabela, chave: Uint8Array, reg: Registro) {
  const k = latin1(chave);
  const atual = t.get(k);
  if (!atual || reg.seq >= atual.seq) t.set(k, { ...reg, chave });
}

function lerBloco(arq: Uint8Array, offset: number, tamanho: number): Uint8Array {
  const dados = arq.subarray(offset, offset + tamanho);
  const tipo = arq[offset + tamanho];
  if (tipo === 0) return dados;
  if (tipo === 1) return snappyDescomprimir(dados);
  throw new Error(`bloco com compressão ${tipo} não suportada`);
}

function* entradasDoBloco(bloco: Uint8Array): Generator<[Uint8Array, Uint8Array]> {
  const n = new DataView(bloco.buffer, bloco.byteOffset + bloco.length - 4, 4).getUint32(0, true);
  const fim = bloco.length - 4 - 4 * n;
  const r = new Leitor(bloco, 0, fim);
  let chave = new Uint8Array(0);
  while (!r.acabou) {
    const comum = r.varint();
    const novo = r.varint();
    const tamValor = r.varint();
    const k = new Uint8Array(comum + novo);
    k.set(chave.subarray(0, comum));
    k.set(r.bytes(novo), comum);
    chave = k;
    yield [chave, r.bytes(tamValor)];
  }
}

function lerHandle(v: Uint8Array) {
  const r = new Leitor(v);
  return { offset: r.varint(), tamanho: r.varint() };
}

/** Lê uma tabela .ldb (ou .sst) para dentro de `t`. */
export function lerLdb(arq: Uint8Array, t: Tabela) {
  if (arq.length < 48) return;
  const rodape = new Leitor(arq, arq.length - 48);
  rodape.varint();
  rodape.varint(); // metaindex
  const idx = { offset: rodape.varint(), tamanho: rodape.varint() };
  const indice = lerBloco(arq, idx.offset, idx.tamanho);
  for (const [, v] of entradasDoBloco(indice)) {
    const h = lerHandle(v);
    let bloco: Uint8Array;
    try {
      bloco = lerBloco(arq, h.offset, h.tamanho);
    } catch {
      continue;
    }
    for (const [ik, valor] of entradasDoBloco(bloco)) {
      if (ik.length < 8) continue;
      const tipo = ik[ik.length - 8];
      let seq = 0;
      for (let i = 7; i >= 1; i--) seq = seq * 256 + ik[ik.length - 8 + i];
      guardar(t, ik.subarray(0, ik.length - 8), { seq, apagado: tipo === 0, valor });
    }
  }
}

/** Lê o write-ahead log (.log) para dentro de `t`. */
export function lerLog(arq: Uint8Array, t: Tabela) {
  const BLOCO = 32768;
  let pos = 0;
  let partes: Uint8Array[] = [];
  const lote = (b: Uint8Array) => {
    if (b.length < 12) return;
    const r = new Leitor(b);
    let seq = 0;
    for (let i = 7; i >= 0; i--) seq = seq * 256 + b[i];
    r.pos = 12;
    try {
      while (!r.acabou) {
        const tag = r.u8();
        const chave = r.bytes(r.varint());
        if (tag === 1) guardar(t, chave, { seq, apagado: false, valor: r.bytes(r.varint()) });
        else if (tag === 0) guardar(t, chave, { seq, apagado: true, valor: new Uint8Array(0) });
        else break;
        seq++;
      }
    } catch {
      /* lote cortado no fim do arquivo */
    }
  };
  while (pos + 7 <= arq.length) {
    const resto = BLOCO - (pos % BLOCO);
    if (resto < 7) {
      pos += resto;
      continue;
    }
    const len = arq[pos + 4] | (arq[pos + 5] << 8);
    const tipo = arq[pos + 6];
    if (tipo === 0 && len === 0) {
      pos += resto; // preenchimento
      continue;
    }
    const dados = arq.subarray(pos + 7, pos + 7 + len);
    pos += 7 + len;
    if (tipo === 1) lote(dados);
    else if (tipo === 2) partes = [dados];
    else if (tipo === 3) partes.push(dados);
    else if (tipo === 4) {
      partes.push(dados);
      const tot = partes.reduce((s, p) => s + p.length, 0);
      const junto = new Uint8Array(tot);
      let o = 0;
      for (const p of partes) {
        junto.set(p, o);
        o += p.length;
      }
      partes = [];
      lote(junto);
    }
  }
}

/* ───────────── Valores do V8/Blink ───────────── */

function utf16be(b: Uint8Array) {
  let s = "";
  for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode((b[i] << 8) | b[i + 1]);
  return s;
}

class DesserializadorV8 {
  objs: unknown[] = [];
  private r: Leitor;
  constructor(r: Leitor) {
    this.r = r;
  }

  ler(): unknown {
    const r = this.r;
    for (;;) {
      const tag = r.u8();
      switch (tag) {
        case 0x00: // padding
          continue;
        case 0x3f: // '?' verificação
          r.varint();
          continue;
        case 0x5f: // '_'
          return undefined;
        case 0x30: // '0'
          return null;
        case 0x54: // 'T'
          return true;
        case 0x46: // 'F'
          return false;
        case 0x49: {
          // 'I' int32 zigzag
          const z = r.varint();
          return z % 2 ? -(z + 1) / 2 : z / 2;
        }
        case 0x55: // 'U'
          return r.varint();
        case 0x4e: // 'N'
          return r.f64();
        case 0x22: // '"' latin1
          return latin1(r.bytes(r.varint()));
        case 0x63: {
          // 'c' two-byte (UTF-16LE)
          const b = r.bytes(r.varint());
          let s = "";
          for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode(b[i] | (b[i + 1] << 8));
          return s;
        }
        case 0x53: // 'S' utf8
          return new TextDecoder().decode(r.bytes(r.varint()));
        case 0x5e: // '^' referência
          return this.objs[r.varint()];
        case 0x44: {
          // 'D' data
          const d = new Date(r.f64());
          this.objs.push(d);
          return d;
        }
        case 0x6f: {
          // 'o' objeto
          const o: Record<string, unknown> = {};
          this.objs.push(o);
          this.props(o, 0x7b);
          return o;
        }
        case 0x41: {
          // 'A' array denso
          const n = r.varint();
          const a: unknown[] = new Array(n);
          this.objs.push(a);
          for (let i = 0; i < n; i++) {
            if (r.b[r.pos] === 0x2d) {
              r.pos++; // buraco
              continue;
            }
            a[i] = this.ler();
          }
          this.props(a as unknown as Record<string, unknown>, 0x24);
          r.varint();
          return a;
        }
        case 0x61: {
          // 'a' array esparso
          const n = r.varint();
          const a: unknown[] = new Array(n);
          this.objs.push(a);
          this.props(a as unknown as Record<string, unknown>, 0x40);
          r.varint();
          return a;
        }
        case 0x3b: {
          // ';' Map
          const m = new Map();
          this.objs.push(m);
          while (r.b[r.pos] !== 0x3a) m.set(this.ler(), this.ler());
          r.pos++;
          r.varint();
          return m;
        }
        case 0x27: {
          // "'" Set
          const s = new Set();
          this.objs.push(s);
          while (r.b[r.pos] !== 0x2c) s.add(this.ler());
          r.pos++;
          r.varint();
          return s;
        }
        case 0x42: {
          // 'B' ArrayBuffer (+ view opcional)
          const buf = r.bytes(r.varint()).slice();
          this.objs.push(buf);
          if (r.b[r.pos] === 0x56) {
            r.pos++;
            r.u8();
            const off = r.varint();
            const len = r.varint();
            if (r.b[r.pos] !== undefined && r.b[r.pos] < 0x10) r.varint(); // flags (v14+)
            const v = buf.subarray(off, off + len);
            this.objs.push(v);
            return v;
          }
          return buf;
        }
        case 0x79: // 'y' Boolean(true)
          return true;
        case 0x78: // 'x'
          return false;
        case 0x6e: // 'n' Number objeto
          return r.f64();
        case 0x73: // 's' String objeto
          return this.ler();
        case 0x52: {
          // 'R' RegExp
          const src = this.ler();
          r.varint();
          return String(src);
        }
        default:
          throw new Error(`tag V8 0x${tag.toString(16)} não suportada`);
      }
    }
  }

  private props(o: Record<string, unknown>, fim: number) {
    const r = this.r;
    while (r.b[r.pos] !== fim) {
      const k = this.ler();
      o[String(k)] = this.ler();
    }
    r.pos++;
    r.varint();
  }
}

/** Desserializa o valor gravado pelo IndexedDB do Chromium (versão + envelope Blink + V8). */
export function lerValorIdb(v: Uint8Array): unknown {
  const r0 = new Leitor(v);
  r0.varint(); // versão do registro
  let dados = v.subarray(r0.pos);
  // Envelope do Chromium: 0xFF 0x11 0x01 = trocado por blob; 0xFF 0x11 0x02 = comprimido com Snappy
  if (dados[0] === 0xff && dados[1] === 0x11) {
    if (dados[2] === 0x02) dados = snappyDescomprimir(dados.subarray(3));
    else throw new Error("valor guardado como blob");
  }
  const r = new Leitor(dados);
  // Cabeçalhos: 0xFF <versão> (Blink e V8), 0xFE <offset u64><tamanho u32> (trailer do Blink)
  for (;;) {
    const t = r.b[r.pos];
    if (t === 0xff) {
      r.pos++;
      r.varint();
    } else if (t === 0xfe) {
      r.pos += 13;
    } else if (t === 0x00) {
      r.pos++;
    } else break;
  }
  return new DesserializadorV8(r).ler();
}

/* ───────────── IndexedDB ───────────── */

interface Prefixo {
  db: number;
  store: number;
  indice: number;
  tam: number;
}

function lerPrefixo(k: Uint8Array): Prefixo | null {
  if (k.length < 4) return null;
  const p = k[0];
  const nDb = (p >> 5) + 1;
  const nStore = ((p >> 2) & 7) + 1;
  const nIdx = (p & 3) + 1;
  const tam = 1 + nDb + nStore + nIdx;
  if (k.length < tam) return null;
  const int = (o: number, n: number) => {
    let x = 0;
    for (let i = n - 1; i >= 0; i--) x = x * 256 + k[o + i];
    return x;
  };
  return { db: int(1, nDb), store: int(1 + nDb, nStore), indice: int(1 + nDb + nStore, nIdx), tam };
}

/** Chave primária do registro (IDBKey codificada). */
function lerChaveIdb(r: Leitor): unknown {
  const tipo = r.u8();
  switch (tipo) {
    case 0:
      return null;
    case 1:
      return utf16be(r.bytes(r.varint() * 2));
    case 2:
    case 3:
      return r.f64();
    case 4: {
      const n = r.varint();
      const a: unknown[] = [];
      for (let i = 0; i < n; i++) a.push(lerChaveIdb(r));
      return a;
    }
    case 6:
      return r.bytes(r.varint());
    default:
      throw new Error("chave desconhecida");
  }
}

export interface ArquivoLevelDb {
  nome: string;
  dados: Uint8Array;
}

export interface StoreIdb {
  db: number;
  nome: string;
  registros: { chave: unknown; valor: unknown }[];
}

/**
 * Lê a pasta `<origem>.indexeddb.leveldb` e devolve cada object store com seus registros.
 * Registros que não dá para ler (blob etc.) ficam de fora.
 */
export function lerIndexedDb(arquivos: ArquivoLevelDb[]): StoreIdb[] {
  const t: Tabela = new Map();
  // Tabelas primeiro, depois os logs (em ordem), mas a sequência decide de qualquer jeito.
  const ordem = [...arquivos].sort((a, b) => a.nome.localeCompare(b.nome));
  for (const a of ordem) if (/\.(ldb|sst)$/i.test(a.nome)) lerLdb(a.dados, t);
  for (const a of ordem) if (/\.log$/i.test(a.nome) && /^\d+\.log$/i.test(a.nome)) lerLog(a.dados, t);

  const nomes = new Map<string, string>();
  const stores = new Map<string, StoreIdb>();
  for (const reg of t.values()) {
    if (reg.apagado) continue;
    const p = lerPrefixo(reg.chave);
    if (!p || p.db === 0) continue;
    const resto = reg.chave.subarray(p.tam);
    if (p.store === 0 && p.indice === 0) {
      // Metadados do banco: 50 <id do store> 0 → nome (UTF-16BE)
      if (resto[0] === 50) {
        const r = new Leitor(resto, 1);
        const id = r.varint();
        if (r.u8() === 0) nomes.set(`${p.db}|${id}`, utf16be(reg.valor));
      }
      continue;
    }
    if (p.indice !== 1) continue; // 1 = dados do object store
    try {
      const chave = lerChaveIdb(new Leitor(resto));
      const valor = lerValorIdb(reg.valor);
      const k = `${p.db}|${p.store}`;
      let s = stores.get(k);
      if (!s) stores.set(k, (s = { db: p.db, nome: "", registros: [] }));
      s.registros.push({ chave, valor });
    } catch {
      /* ignora o registro */
    }
  }
  for (const [k, s] of stores) s.nome = nomes.get(k) ?? `store ${k.split("|")[1]}`;
  return [...stores.values()];
}
