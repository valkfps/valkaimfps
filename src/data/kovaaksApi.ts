/**
 * Sincroniza as runs do KovaaK's pela conta do site kovaaks.com, sem precisar da pasta stats.
 * Serve para quem tem o jogo em Program Files (o navegador bloqueia a pasta) e para quem treina
 * em outro PC.
 *
 * A API é a mesma que o próprio site do KovaaK's usa ("webapp-backend"). Não é oficial nem
 * documentada (o FAQ do KovaaK's diz para explorar os endereços do site), então pode mudar.
 * O navegador chama direto (CORS liberado); o nome de usuário fica só neste navegador.
 *
 * Como funciona:
 *  1. `user/scenario/total-play` lista os cenários jogados com o total de partidas de cada um.
 *  2. Os cenários cujo total mudou desde a última vez (guardado aqui) têm as últimas runs
 *     buscadas em `user/scenario/last-scores/by-name` (a API devolve as 10 mais recentes).
 *  3. Cada run vira um "arquivo" com o mesmo formato do Stats.csv (horário local do fim da run),
 *     para não duplicar com o CSV. Se o CSV da mesma run for importado depois, ele completa os
 *     detalhes (tiros, acertos, dano) que a API não traz.
 */

import { duracaoDaRun, gravarRuns, type ResultadoImportacao, type RunLida } from "./kovaaks";
import { getDados, gravarAgora } from "./store";

const API = "https://kovaaks.com/webapp-backend";
const CHAVE_CONFIG = "valkaim-kovaaks-conta";
/** Runs que vieram da API: `leitura` 0 para o CSV da mesma run completar os detalhes depois. */
export const LEITURA_API = 0;
/** Na primeira sincronização (sem contagens guardadas), quantos cenários mais jogados buscar. */
const PRIMEIRA_VEZ = 30;
/** Teto de cenários buscados por sincronização; o resto fica para a próxima. */
const MAX_POR_VEZ = 60;
const INTERVALO_AUTO_MS = 15 * 60 * 1000;
const ATRASO_ENVIO_MS = 2000;

export interface ConfigKovaaksConta {
  usuario: string;
  automatico: boolean;
  ultima?: string | null;
  /** Total de partidas por cenário na última sincronização. */
  contagens?: Record<string, number>;
}

export function configKovaaksConta(): ConfigKovaaksConta | null {
  try {
    const s = localStorage.getItem(CHAVE_CONFIG);
    return s ? (JSON.parse(s) as ConfigKovaaksConta) : null;
  } catch {
    return null;
  }
}

export function salvarConfigKovaaksConta(c: ConfigKovaaksConta | null) {
  try {
    if (c) localStorage.setItem(CHAVE_CONFIG, JSON.stringify(c));
    else localStorage.removeItem(CHAVE_CONFIG);
  } catch {
    throw new Error("Este navegador não deixou guardar a configuração (modo anônimo?).");
  }
}

async function chamar<T>(caminho: string, params: Record<string, string | number>): Promise<T> {
  const q = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  let r: Response;
  try {
    r = await fetch(`${API}/${caminho}?${q}`, { headers: { Accept: "application/json" } });
  } catch {
    throw new Error("Não deu para falar com o site do KovaaK's. Confira a internet e tente de novo.");
  }
  if (!r.ok) throw new Error(`O site do KovaaK's respondeu com erro (${r.status}). Tente de novo mais tarde.`);
  try {
    return (await r.json()) as T;
  } catch {
    throw new Error("O site do KovaaK's mandou uma resposta inesperada. A API pode ter mudado.");
  }
}

interface Perfil {
  webapp?: { username?: string | null } | null;
  steamAccountName?: string | null;
}

/** Confere se o usuário existe e devolve o nome como o site escreve. */
export async function conferirUsuario(usuario: string): Promise<string> {
  const nome = usuario.trim();
  if (!nome) throw new Error("Escreva o seu nome de usuário do site do KovaaK's.");
  let p: Perfil | null = null;
  try {
    p = await chamar<Perfil>("user/profile/by-username", { username: nome });
  } catch (e) {
    if (e instanceof Error && /\((404|400)\)/.test(e.message)) p = null;
    else throw e;
  }
  const oficial = p?.webapp?.username;
  if (!oficial) {
    throw new Error(
      `Não achei "${nome}" no site do KovaaK's. Use o nome de usuário do seu perfil em kovaaks.com (não é o nome da Steam).`,
    );
  }
  return oficial;
}

interface Pagina {
  total: number;
  data: { scenarioName: string; counts?: { plays?: number } }[];
}

async function cenariosJogados(usuario: string): Promise<Map<string, number>> {
  const mapa = new Map<string, number>();
  const max = 100;
  for (let page = 0; page < 30; page++) {
    const p = await chamar<Pagina>("user/scenario/total-play", { username: usuario, page, max });
    for (const d of p.data ?? []) if (d.scenarioName) mapa.set(d.scenarioName, d.counts?.plays ?? 0);
    if (!p.data?.length || (page + 1) * max >= (p.total ?? 0)) break;
  }
  return mapa;
}

interface UltimaRun {
  score: number;
  attributes?: {
    epoch?: string | number;
    score?: number;
    challengeStart?: string;
    pauseDuration?: number;
    kills?: number;
    fov?: number;
    horizSens?: number;
    sensScale?: string;
    hash?: string;
  };
}

const dois = (n: number) => String(n).padStart(2, "0");

/** Converte uma run da API no mesmo formato de uma run lida do Stats.csv. */
export function runDaApi(cenario: string, u: UltimaRun): RunLida | null {
  const a = u.attributes ?? {};
  const epoch = Number(a.epoch);
  const score = Number(a.score ?? u.score);
  if (!Number.isFinite(epoch) || !(score > 0)) return null;
  // O Stats.csv tem o horário local do PC no fim da run; o navegador está no mesmo fuso. O epoch da
  // API é o envio do score, ~2 s depois do fim (conferido com os CSVs: 23.05.36 no arquivo, 23:05:38 na API).
  const t = new Date(epoch - ATRASO_ENVIO_MS);
  const date = `${t.getFullYear()}-${dois(t.getMonth() + 1)}-${dois(t.getDate())}`;
  const arquivo =
    `${cenario} - Challenge - ${t.getFullYear()}.${dois(t.getMonth() + 1)}.${dois(t.getDate())}-` +
    `${dois(t.getHours())}.${dois(t.getMinutes())}.${dois(t.getSeconds())} Stats.csv`;
  const duracao_s = duracaoDaRun(arquivo, a.challengeStart, a.pauseDuration ?? null);
  return {
    date,
    scenario_name: cenario,
    score,
    play_time_minutes: duracao_s ? Math.round((duracao_s / 60) * 100) / 100 : 1,
    arquivo,
    duracao_s,
    kills: typeof a.kills === "number" ? a.kills : null,
    tiros: null,
    acertos: null,
    dano_feito: null,
    dano_possivel: null,
    sens_escala: a.sensScale ?? null,
    sens: typeof a.horizSens === "number" ? a.horizSens : null,
    fov: typeof a.fov === "number" ? a.fov : null,
    dpi: null,
    hash: a.hash ?? null,
    leitura: LEITURA_API,
  };
}

/** Horário (ms) do fim da run pelo nome do arquivo "... - AAAA.MM.DD-HH.MM.SS Stats.csv". */
function fimPeloArquivo(nome: string | null | undefined): number | null {
  const m = nome?.match(/(\d{4})\.(\d{2})\.(\d{2})-(\d{2})\.(\d{2})\.(\d{2}) Stats\.csv$/i);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
}

/** Tira as runs que já estão salvas (mesmo cenário, fim com até 5 s de diferença e mesmo score). */
function semRepetidas(runs: RunLida[]): { novas: RunLida[]; repetidas: number } {
  const porCenario = new Map<string, { fim: number; score: number }[]>();
  for (const k of getDados().kovaaks) {
    const fim = fimPeloArquivo(k.arquivo);
    if (fim === null) continue;
    const l = porCenario.get(k.scenario_name) ?? [];
    l.push({ fim, score: k.score });
    porCenario.set(k.scenario_name, l);
  }
  const novas: RunLida[] = [];
  let repetidas = 0;
  for (const r of runs) {
    const fim = fimPeloArquivo(r.arquivo)!;
    const igual = porCenario
      .get(r.scenario_name)
      ?.some((x) => Math.abs(x.fim - fim) <= 5000 && Math.abs(x.score - r.score) < 0.01);
    if (igual) repetidas++;
    else novas.push(r);
  }
  return { novas, repetidas };
}

export interface ResultadoConta extends ResultadoImportacao {
  cenarios: number;
  pendentes: number;
}

export async function sincronizarKovaaksConta(cfg = configKovaaksConta()): Promise<ResultadoConta> {
  if (!cfg?.usuario) throw new Error("Configure o seu usuário do KovaaK's primeiro.");
  const atuais = await cenariosJogados(cfg.usuario);
  const antes = cfg.contagens;

  let alvo: string[];
  if (!antes) {
    // Primeira vez: os mais jogados e os que já aparecem no ValkAim nos últimos 30 dias.
    const limite = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const recentes = new Set(getDados().kovaaks.filter((k) => k.date >= limite).map((k) => k.scenario_name));
    const maisJogados = [...atuais].sort((a, b) => b[1] - a[1]).slice(0, PRIMEIRA_VEZ).map(([n]) => n);
    alvo = [...new Set([...maisJogados, ...[...recentes].filter((n) => atuais.has(n))])];
  } else {
    // Só conta como novo se o total SUBIU: o site às vezes devolve um total antigo (cache), que oscila.
    alvo = [...atuais].filter(([n, plays]) => plays > (antes[n] ?? -1)).map(([n]) => n);
  }
  const agora = alvo.slice(0, MAX_POR_VEZ);
  const depois = new Set(alvo.slice(MAX_POR_VEZ));

  const runs: RunLida[] = [];
  const fila = [...agora];
  const trabalhar = async () => {
    for (let n = fila.shift(); n !== undefined; n = fila.shift()) {
      const lista = await chamar<UltimaRun[]>("user/scenario/last-scores/by-name", {
        username: cfg.usuario,
        scenarioName: n,
      });
      for (const u of Array.isArray(lista) ? lista : []) {
        const r = runDaApi(n, u);
        if (r) runs.push(r);
      }
    }
  };
  await Promise.all([trabalhar(), trabalhar(), trabalhar(), trabalhar()]);

  const { novas, repetidas } = semRepetidas(runs);
  const res = gravarRuns(novas, runs.length);
  res.repetidos += repetidas;
  await gravarAgora();

  // Guarda as contagens; as que ficaram para depois mantêm o valor antigo para entrar na próxima.
  const contagens: Record<string, number> = {};
  for (const [n, plays] of atuais) contagens[n] = depois.has(n) ? (antes?.[n] ?? -1) : Math.max(plays, antes?.[n] ?? 0);
  salvarConfigKovaaksConta({ ...cfg, contagens, ultima: new Date().toISOString() });
  return { ...res, cenarios: agora.length, pendentes: depois.size };
}

/** Para a sincronização automática: só roda se configurado, ligado e a cada 15 minutos no máximo. */
export async function sincronizarKovaaksContaSeConfigurado(): Promise<number | null> {
  const c = configKovaaksConta();
  if (!c?.automatico || !c.usuario) return null;
  if (c.ultima && Date.now() - new Date(c.ultima).getTime() < INTERVALO_AUTO_MS) return null;
  const r = await sincronizarKovaaksConta(c);
  return r.novos + r.atualizados;
}
