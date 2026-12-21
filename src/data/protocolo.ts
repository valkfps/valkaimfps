/**
 * Caderno do protocolo (método do coach Zmaj), preenchido no ValkTac (valktac.valkaim.app/caderno/).
 *
 * Os dados moram no mesmo backup do ValkAim, no campo `protocolo`, e viajam na mesma sincronização
 * criptografada. O ValkTac lê e grava só este campo; o ValkAim mostra o diário na aba Anotações e soma
 * os minutos de VOD na meta do dia.
 *
 * CONTRATO COMPARTILHADO: o ValkTac tem uma cópia deste formato (src/caderno/tipos.ts no valkfps/valktac).
 * Mudou aqui, muda lá. Ids são texto (UUID) para não colidir com os ids numéricos do ValkAim.
 */

export const URL_VALKTAC = "https://valktac.valkaim.app";

export interface ItemCaderno {
  id: string;
  criado_em: string;
  atualizado_em: string;
}

/** Nota do dia (#daily-notes do protocolo). */
/** Um jogo revisado na nota do dia: o protocolo pede 2 (defesa de um, ataque de outro), em mapas que podem ser diferentes. */
export interface PartidaCaderno {
  /** Letra do jogo: A, B, C... */
  jogo: string;
  mapa: string;
  lado: string;
}

export interface DiaCaderno extends ItemCaderno {
  data: string;
  /**
   * Jogos revisados, cada um com mapa e lado. Opcional: notas antigas não têm.
   * Quem grava `partidas` também grava `mapa`, `lado` e `jogos` como resumo (ex.: "Haven, Sunset").
   */
  partidas?: PartidaCaderno[];
  /** Resumo dos mapas (ex.: "Haven, Sunset"). */
  mapa: string;
  /** Resumo dos lados (ex.: "Defesa, Ataque"). */
  lado: string;
  funcao: string;
  /** Resumo dos jogos revisados (ex.: "Jogo A: Haven defesa · Jogo B: Sunset ataque"). */
  jogos: string;
  /** As 3 linhas: padrão que repito, função que pulei, drill de hoje. */
  padrao: string;
  pulou: string;
  drill: string;
  /** O que treinou no custom e o que vazou de novo nas partidas. */
  dryrun: string;
  vazou: string;
  vod_min: number;
  custom_min: number;
  gravadas: number;
  /** Minutos do VOD e links, livre. */
  marcos: string;
}

export interface LineupCaderno extends ItemCaderno {
  mapa: string;
  lado: string;
  agente: string;
  util: string;
  de: string;
  para: string;
  proposito: string;
  /** aprendendo | pronta (3 segundos) | usada (em jogo) */
  status: string;
  link: string;
  notas: string;
  pronta_em: string | null;
  usada_em: string | null;
}

export interface LeakCaderno extends ItemCaderno {
  texto: string;
  aberto_em: string;
  fechado_em: string | null;
  fixado: boolean;
  /** Último dia em que o leak apareceu no VOD. */
  visto_em: string | null;
  notas: string;
}

export interface FuncaoCaderno extends ItemCaderno {
  data: string;
  mapa: string;
  funcao: string;
  principal: boolean;
  notas: string;
}

export interface SemanaCaderno extends ItemCaderno {
  /** Domingo da semana (AAAA-MM-DD). */
  semana: string;
  leak_fechado: string;
  proximo: string;
  notas: string;
}

/**
 * VOD local (arquivo de vídeo no PC da pessoa, aberto pelo ValkTac). O vídeo nunca sai do PC:
 * aqui ficam só o nome e a impressão digital, que acha o arquivo de novo mesmo renomeado ou movido.
 */
export interface VodCaderno extends ItemCaderno {
  nome: string;
  /** Caminho dentro da pasta escolhida (ex.: "VALORANT/2026-12-19/partida.mp4"). */
  caminho: string;
  tamanho: number;
  /** SHA-256 do tamanho + primeiro e último MB do arquivo (hex). */
  digital: string;
  /** Dia da gravação (AAAA-MM-DD), pela data do arquivo. */
  data: string;
  duracao: number;
  mapa: string;
  notas: string;
}

/** Marcação num VOD: segundo do vídeo, tipo e texto curto. Lista própria para mesclar marcação a marcação. */
export interface MarcaCaderno extends ItemCaderno {
  vod: string;
  t: number;
  /** leak | padrao | pulou | lineup | acerto */
  tipo: string;
  texto: string;
}

export interface ConfigCaderno {
  funcao_principal: string;
  funcao_secundaria: string;
  agente: string;
}

export interface Protocolo {
  diario: DiaCaderno[];
  lineups: LineupCaderno[];
  leaks: LeakCaderno[];
  funcao: FuncaoCaderno[];
  semanal: SemanaCaderno[];
  vods: VodCaderno[];
  marcas: MarcaCaderno[];
  config: ConfigCaderno;
}

/**
 * Integração com o ValkTac: opcional, ligada em Dados e ajustes (ou ao conectar pelo ValkTac).
 * Desligada, o caderno continua guardado no backup, mas some do ValkAim e o ValkTac para de sincronizar.
 */
export interface IntegracaoValkTac {
  ativo: boolean;
  /** Somar os minutos de VOD do caderno na meta do dia. */
  vod: boolean;
}

export function integracaoValida(bruto: unknown): IntegracaoValkTac {
  const b = (bruto && typeof bruto === "object" ? bruto : {}) as Partial<IntegracaoValkTac>;
  return { ativo: b.ativo === true, vod: b.vod !== false };
}

export const LISTAS_PROTOCOLO = ["diario", "lineups", "leaks", "funcao", "semanal", "vods", "marcas"] as const;

export function protocoloVazio(): Protocolo {
  return { diario: [], lineups: [], leaks: [], funcao: [], semanal: [], vods: [], marcas: [], config: { funcao_principal: "", funcao_secundaria: "", agente: "" } };
}

/**
 * Garante a forma do campo, descartando o que não tiver id de texto.
 * Campos que esta versão não conhece são mantidos, para uma versão nova do ValkTac não perder dados ao passar por esta.
 */
export function normalizarProtocolo(bruto: unknown): Protocolo {
  if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) return protocoloVazio();
  const b = bruto as Record<string, unknown>;
  const p = { ...b, ...protocoloVazio() } as Protocolo;
  for (const k of LISTAS_PROTOCOLO) {
    const l = b[k];
    if (Array.isArray(l)) (p as unknown as Record<string, unknown[]>)[k] = l.filter((x) => x && typeof x === "object" && typeof (x as { id?: unknown }).id === "string");
  }
  if (b.config && typeof b.config === "object" && !Array.isArray(b.config)) p.config = { ...p.config, ...(b.config as Partial<ConfigCaderno>) };
  return p;
}

/** Minutos de VOD anotados no caderno, por dia. */
export function vodDoCaderno(p: Protocolo): Map<string, number> {
  const m = new Map<string, number>();
  for (const d of p.diario) m.set(d.data, (m.get(d.data) ?? 0) + (Number(d.vod_min) || 0));
  return m;
}
