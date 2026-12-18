/**
 * Importa as runs do Oblivity. O jogo (Unity) guarda tudo em
 * `%USERPROFILE%\AppData\LocalLow\Poly Games\Oblivity`:
 * - `Player\Trainer\RunStacks\<n>_<cenário>_<ticks>`: resumo de uma sessão num cenário. Fica
 *   desatualizado (é gravado depois da 1ª run), então não é usado;
 * - `Player\Trainer\RunStacks\<n>_<cenário>_<ticks>_runs\<N>`: uma run por arquivo, JSON com Score,
 *   avg_accuracy (0 a 100), time (s), sensitivity, dpi, avg_ttk, kpm e kills_S/hits_S/miss_S (os
 *   segundos de cada kill, acerto e erro). A run não tem horário: os ticks do .NET no nome da pasta
 *   são o início da sessão, em horário local; o horário de cada run vem do arquivo (lastModified);
 * - `Workshop\Scenarios\<id do workshop>#<Nome>.scenario`: o nome do cenário está no nome do
 *   arquivo, e o ScenarioID da run é "d" + esse id;
 * - `Player.log`: "Init with Scenario: id <ScenarioID> title <Nome>", usado se faltar nome.
 * O Chrome/Edge não deixa um site escolher pasta dentro de AppData (File System Access), então a
 * pasta é enviada pelo seletor de arquivos (webkitdirectory). Tudo é lido no navegador.
 */

import { alterar, gravarAgora, novoId, type OblivityRun } from "./store";

export interface ResultadoOblivity {
  lidos: number;
  novos: number;
  repetidos: number;
  /** Cenários que ficaram sem nome (a pessoa enviou só a RunStacks). */
  semNome: number;
  recordes: { scenario_name: string; score: number }[];
}

export const CAMINHO_OBLIVITY = "%USERPROFILE%\\AppData\\LocalLow\\Poly Games";
export const PASTA_OBLIVITY = "Oblivity";

interface RunBruta {
  Index?: number;
  Score?: number;
  sensitivity?: number;
  dpi?: number;
  Name?: string;
  time?: number;
  avg_accuracy?: number;
  avg_ttk?: number;
  kpm?: number;
  kills_S?: unknown[];
  hits_S?: unknown[];
  miss_S?: unknown[];
}

interface ArquivoComCaminho {
  caminho: string;
  arquivo: File;
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const arred = (v: number, casas = 2) => Math.round(v * 10 ** casas) / 10 ** casas;

function dataLocal(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Ticks do .NET (DateTime.Now, sem fuso) para Date no horário local do PC. */
export function ticksParaData(ticks: string): Date | null {
  try {
    const ms = Number((BigInt(ticks) - 621355968000000000n) / 10000n);
    if (!Number.isFinite(ms) || ms < 946684800000) return null; // antes de 2000: não é data
    const u = new Date(ms);
    return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds());
  } catch {
    return null;
  }
}

/** "0_d2785464737_639331416340105041" -> cenário e início da sessão. */
export function lerNomeStack(nome: string): { cenario: string; inicio: Date } | null {
  const m = /^\d+_(.+)_(\d{15,20})$/.exec(nome);
  if (!m) return null;
  const inicio = ticksParaData(m[2]);
  return inicio ? { cenario: m[1], inicio } : null;
}

/** Nomes dos cenários pelos arquivos `<id>#<Nome>.scenario` do Workshop. */
export function nomesPelosArquivos(caminhos: string[]): Map<string, string> {
  const nomes = new Map<string, string>();
  for (const c of caminhos) {
    const arq = c.split("/").pop() ?? "";
    const m = /^([^#]+)#(.+)\.scenario$/i.exec(arq);
    if (!m) continue;
    const id = m[1].trim();
    const nome = m[2].trim();
    if (!nome) continue;
    nomes.set(id, nome);
    if (/^\d+$/.test(id)) nomes.set(`d${id}`, nome);
  }
  return nomes;
}

/** Nomes dos cenários pelas linhas "Init with Scenario: id <id> title <nome>" do Player.log. */
export function nomesPeloLog(texto: string, nomes: Map<string, string>) {
  for (const m of texto.matchAll(/Init with Scenario: id (\S+) title ([^\r\n]+)/g)) {
    const nome = m[2].trim();
    if (nome && !nomes.has(m[1])) nomes.set(m[1], nome);
  }
}

/**
 * Transforma uma run do Oblivity em run do ValkAim. `stack` é o nome da pasta `..._runs` sem o
 * sufixo; `modificado` é o lastModified do arquivo (ms), que marca o fim da run.
 */
export function runDoOblivity(
  bruta: RunBruta,
  stack: string,
  numeroArquivo: number,
  modificado: number,
  nomes: Map<string, string>,
): Omit<OblivityRun, "id"> | null {
  const info = lerNomeStack(stack);
  const score = num(bruta?.Score);
  if (!info || score === null) return null;
  const indice = num(bruta.Index) ?? numeroArquivo;
  const seg = num(bruta.time);
  const inicio = info.inicio.getTime();
  // O arquivo é gravado no fim da run. Se a data dele não faz sentido (arquivo copiado), estima
  // pelo início da sessão + as runs anteriores.
  const fim =
    modificado >= inicio - 60_000 && modificado <= inicio + 24 * 3600_000
      ? modificado
      : inicio + indice * ((seg ?? 60) + 5) * 1000;
  const acc = num(bruta.avg_accuracy);
  const ttk = num(bruta.avg_ttk);
  const kpm = num(bruta.kpm);
  const sens = num(bruta.sensitivity);
  return {
    date: dataLocal(new Date(fim)),
    scenario_name: nomes.get(info.cenario) ?? `Cenário ${info.cenario}`,
    score: arred(score),
    accuracy: acc === null ? null : arred(acc),
    kills: Array.isArray(bruta.kills_S) ? bruta.kills_S.length : null,
    hits: Array.isArray(bruta.hits_S) ? bruta.hits_S.length : null,
    misses: Array.isArray(bruta.miss_S) ? bruta.miss_S.length : null,
    ttk_ms: ttk === null || ttk <= 0 ? null : Math.round(ttk * 1000),
    kpm: kpm === null ? null : arred(kpm, 1),
    sensitivity: sens === null ? null : arred(sens, 3),
    dpi: num(bruta.dpi),
    play_time_minutes: seg && seg > 0 ? arred(seg / 60) : 1,
    scenario_id: info.cenario,
    fim: new Date(fim).toISOString(),
    chave: typeof bruta.Name === "string" && bruta.Name ? bruta.Name : `${stack}_${indice}`,
  };
}

export function gravarRunsOblivity(runs: Omit<OblivityRun, "id">[]): Omit<ResultadoOblivity, "semNome"> {
  return alterar((d) => {
    const porChave = new Map(d.oblivity.filter((a) => a.chave).map((a) => [a.chave!, a]));
    const melhor = new Map<string, number>();
    for (const a of d.oblivity) melhor.set(a.scenario_name, Math.max(melhor.get(a.scenario_name) ?? -Infinity, a.score));

    let novos = 0;
    let repetidos = 0;
    const recordes = new Map<string, number>();
    for (const r of runs) {
      const existente = porChave.get(r.chave!);
      if (existente) {
        // O nome do cenário pode chegar depois (pessoa enviou a pasta inteira desta vez)
        if (existente.scenario_name.startsWith("Cenário ") && !r.scenario_name.startsWith("Cenário ")) {
          existente.scenario_name = r.scenario_name;
        }
        repetidos++;
        continue;
      }
      const anterior = melhor.get(r.scenario_name);
      if (anterior === undefined || r.score > anterior) {
        recordes.set(r.scenario_name, Math.max(recordes.get(r.scenario_name) ?? -Infinity, r.score));
        melhor.set(r.scenario_name, r.score);
      }
      const run: OblivityRun = { id: novoId(), ...r };
      d.oblivity.push(run);
      porChave.set(run.chave!, run);
      novos++;
    }
    return {
      lidos: runs.length,
      novos,
      repetidos,
      recordes: [...recordes].map(([scenario_name, score]) => ({ scenario_name, score })),
    };
  });
}

/** Arquivo de run: `.../<stack>_runs/<N>` (sem extensão). */
function ehArquivoDeRun(caminho: string) {
  return /(^|\/)[^/]+_runs\/\d+$/.test(caminho);
}

/**
 * Importa pelos arquivos vindos do seletor (pasta com webkitdirectory ou arquivos soltos).
 * Aceita a pasta `Oblivity` inteira (recomendado, traz os nomes dos cenários), a `Player`, a
 * `Trainer` ou a `RunStacks`.
 */
export async function importarArquivosOblivity(arquivos: File[]): Promise<ResultadoOblivity> {
  const comCaminho: ArquivoComCaminho[] = arquivos.map((arquivo) => ({
    caminho: ((arquivo as File & { webkitRelativePath?: string }).webkitRelativePath || arquivo.name).replace(/\\/g, "/"),
    arquivo,
  }));
  // Lixeira do jogo e replays não interessam
  const uteis = comCaminho.filter((a) => !/(^|\/)(RecycleBin|Replays)\//i.test(a.caminho));
  const deRun = uteis.filter((a) => ehArquivoDeRun(a.caminho));
  if (deRun.length === 0) {
    throw new Error(
      `Não achei runs do Oblivity aí. Escolha a pasta ${PASTA_OBLIVITY} (fica em ${CAMINHO_OBLIVITY}); as runs ficam em Player\\Trainer\\RunStacks.`,
    );
  }

  const nomes = nomesPelosArquivos(uteis.map((a) => a.caminho));
  const cenariosDasRuns = new Set(
    deRun.map((a) => lerNomeStack(a.caminho.split("/").slice(-2, -1)[0].replace(/_runs$/, ""))?.cenario).filter(Boolean) as string[],
  );
  if ([...cenariosDasRuns].some((c) => !nomes.has(c))) {
    for (const log of uteis.filter((a) => /(^|\/)Player(-prev)?\.log$/i.test(a.caminho))) {
      try {
        nomesPeloLog(await log.arquivo.text(), nomes);
      } catch {
        /* log aberto pelo jogo: segue sem ele */
      }
    }
  }

  const runs: Omit<OblivityRun, "id">[] = [];
  for (const { caminho, arquivo } of deRun) {
    const partes = caminho.split("/");
    const stack = partes[partes.length - 2].replace(/_runs$/, "");
    try {
      const bruta = JSON.parse(await arquivo.text()) as RunBruta;
      const run = runDoOblivity(bruta, stack, Number(partes[partes.length - 1]), arquivo.lastModified, nomes);
      if (run) runs.push(run);
    } catch {
      /* arquivo sendo gravado pelo jogo ou corrompido: segue com os outros */
    }
  }
  if (runs.length === 0) {
    throw new Error("Os arquivos de run do Oblivity não puderam ser lidos. Feche o Oblivity e tente de novo.");
  }
  runs.sort((a, b) => (a.fim ?? "").localeCompare(b.fim ?? ""));
  const semNome = new Set(runs.filter((r) => r.scenario_name.startsWith("Cenário ")).map((r) => r.scenario_id)).size;
  const res = gravarRunsOblivity(runs);
  await gravarAgora();
  return { ...res, semNome };
}
