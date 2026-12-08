/**
 * Importa as runs do EasyAim. O EasyAim é um app web dentro de um Chromium (CEF): as runs da conta
 * logada ficam no IndexedDB do app, em
 * `%LOCALAPPDATA%\EasyAim\cef\Default\IndexedDB\https_app.easyaim.localhost_0.indexeddb.leveldb`.
 * - store `sessions`: uma run por registro ({n = fim da run em segundos Unix, scenario, score,
 *   accuracy, reaction, hits, misses, eliminations});
 * - store `scenarios`: nome de cada cenário ({n, title});
 * - store `scenarioData`: duração do cenário (data.time, em segundos).
 * O Chrome/Edge não deixa um site escolher pasta dentro de AppData (File System Access), então a
 * pasta é enviada pelo seletor de arquivos (webkitdirectory). Tudo é lido no navegador.
 */

import { alterar, gravarAgora, novoId, type EasyAimRun } from "./store";
import { lerIndexedDb, type ArquivoLevelDb, type StoreIdb } from "./leveldbIdb";

export interface ResultadoEasyAim {
  lidos: number;
  novos: number;
  repetidos: number;
  recordes: { scenario_name: string; score: number }[];
}

export const CAMINHO_EASYAIM = "%LOCALAPPDATA%\\EasyAim\\cef\\Default\\IndexedDB";
export const PASTA_EASYAIM = "https_app.easyaim.localhost_0.indexeddb.leveldb";

interface SessaoBruta {
  n?: number;
  scenario?: number;
  score?: number;
  accuracy?: number;
  reaction?: number;
  hits?: number;
  misses?: number;
  eliminations?: number;
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function dataLocal(seg: number) {
  const d = new Date(seg * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Transforma os stores do IndexedDB do EasyAim em runs do ValkAim. */
export function runsDoEasyAim(stores: StoreIdb[]): Omit<EasyAimRun, "id">[] {
  const store = (nome: string) => stores.find((s) => s.nome === nome)?.registros ?? [];

  const nomes = new Map<number, string>();
  for (const { valor } of store("recents")) {
    const v = valor as { scenario?: number; title?: string };
    if (typeof v?.scenario === "number" && v.title) nomes.set(v.scenario, v.title.trim());
  }
  for (const { valor } of store("scenarios")) {
    const v = valor as { n?: number; title?: string };
    if (typeof v?.n === "number" && v.title) nomes.set(v.n, v.title.trim());
  }
  const duracao = new Map<number, number>();
  for (const { chave, valor } of store("scenarioData")) {
    const t = num((valor as { data?: { time?: unknown } })?.data?.time);
    if (typeof chave === "number" && t && t > 0) duracao.set(chave, t);
  }
  const usuario = store("meta").find((r) => r.chave === "sessionsSince")?.valor as { user?: number } | undefined;
  const dono = num(usuario?.user) ?? 0;

  const runs: Omit<EasyAimRun, "id">[] = [];
  for (const { valor } of store("sessions")) {
    const s = valor as SessaoBruta;
    const fim = num(s?.n);
    const cen = num(s?.scenario);
    const score = num(s?.score);
    if (fim === null || cen === null || score === null || fim < 1e9) continue;
    const seg = duracao.get(cen);
    const acc = num(s.accuracy);
    runs.push({
      date: dataLocal(fim),
      scenario_name: nomes.get(cen) ?? `Cenário ${cen}`,
      score,
      accuracy: acc === null ? null : Math.round(acc * 100) / 100,
      reaction_ms: num(s.reaction),
      play_time_minutes: seg ? Math.round((seg / 60) * 100) / 100 : 1,
      scenario_id: cen,
      fim: new Date(fim * 1000).toISOString(),
      chave: `${dono}|${fim}`,
    });
  }
  return runs.sort((a, b) => (a.fim ?? "").localeCompare(b.fim ?? ""));
}

export function gravarRunsEasyAim(runs: Omit<EasyAimRun, "id">[]): ResultadoEasyAim {
  return alterar((d) => {
    const porChave = new Map(d.easyaim.filter((a) => a.chave).map((a) => [a.chave!, a]));
    const melhor = new Map<string, number>();
    for (const a of d.easyaim) melhor.set(a.scenario_name, Math.max(melhor.get(a.scenario_name) ?? -Infinity, a.score));

    let novos = 0;
    let repetidos = 0;
    const recordes = new Map<string, number>();
    for (const r of runs) {
      const existente = porChave.get(r.chave!);
      if (existente) {
        // O nome do cenário pode ter chegado depois (catálogo atualizado)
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
      const run: EasyAimRun = { id: novoId(), ...r };
      d.easyaim.push(run);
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

/**
 * Importa pelos arquivos vindos do seletor (pasta com webkitdirectory ou arquivos soltos).
 * Aceita a pasta `...indexeddb.leveldb`, a `IndexedDB` ou até a `EasyAim` inteira.
 */
export async function importarArquivosEasyAim(arquivos: File[]): Promise<ResultadoEasyAim> {
  const comCaminho = arquivos.map((arquivo) => ({
    caminho: ((arquivo as File & { webkitRelativePath?: string }).webkitRelativePath || arquivo.name).replace(/\\/g, "/"),
    arquivo,
  }));
  const ehLevelDb = (c: string) => /(^|\/)\d+\.(ldb|log|sst)$/i.test(c);
  const daPasta = comCaminho.filter((a) => ehLevelDb(a.caminho) && /easyaim\.localhost_0\.indexeddb\.leveldb\//i.test(a.caminho));
  // Se a pessoa selecionou os arquivos soltos (ou a própria pasta leveldb com outro nome), usa o que vier.
  const escolhidos = daPasta.length
    ? daPasta.filter((a) => /(^|\/)https_app\.easyaim/i.test(a.caminho)).length
      ? daPasta.filter((a) => /(^|\/)https_app\.easyaim/i.test(a.caminho))
      : daPasta
    : comCaminho.filter((a) => ehLevelDb(a.caminho) && !/\/(cache|code cache|gpucache|local storage|session storage)\//i.test(a.caminho));

  const lidos: ArquivoLevelDb[] = [];
  for (const { caminho, arquivo } of escolhidos) {
    try {
      lidos.push({ nome: caminho.split("/").pop()!, dados: new Uint8Array(await arquivo.arrayBuffer()) });
    } catch {
      /* arquivo travado pelo EasyAim aberto: segue com os outros */
    }
  }
  if (lidos.length === 0) {
    throw new Error(`Não achei o banco do EasyAim aí. Escolha a pasta ${PASTA_EASYAIM} (fica em ${CAMINHO_EASYAIM}).`);
  }
  const stores = lerIndexedDb(lidos);
  if (!stores.some((s) => s.nome === "sessions" || s.nome === "scenarios")) {
    throw new Error(`Essa pasta não é do EasyAim. Escolha ${PASTA_EASYAIM} (em ${CAMINHO_EASYAIM}).`);
  }
  const runs = runsDoEasyAim(stores);
  if (runs.length === 0) {
    throw new Error(
      "O EasyAim não tem runs salvas nesse PC. Ele só guarda as runs com a conta logada (Steam): entre na conta, jogue um cenário e tente de novo.",
    );
  }
  const res = gravarRunsEasyAim(runs);
  await gravarAgora();
  return res;
}
