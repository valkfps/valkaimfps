import { useState } from "react";
import { Loader2, RefreshCw, Save, Trash2, UserRound } from "lucide-react";
import {
  conferirUsuario,
  configKovaaksConta,
  salvarConfigKovaaksConta,
  sincronizarKovaaksConta,
  type ResultadoConta,
} from "@/data/kovaaksApi";

const botao = "px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50";
const campo = "w-full rounded-lg bg-secondary border border-border px-2.5 py-1.5 text-sm";

function dataHora(iso?: string | null) {
  if (!iso) return "nunca";
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

/** Sincronizar as runs pela conta do site do KovaaK's (sem pasta). O usuário fica só neste navegador. */
export default function KovaaksConta({
  avisar,
  aoSincronizar,
}: {
  avisar: (tipo: "ok" | "erro", texto: string) => void;
  aoSincronizar?: () => void;
}) {
  const salvo = configKovaaksConta();
  const [usuario, setUsuario] = useState(salvo?.usuario ?? "");
  const [automatico, setAutomatico] = useState(salvo?.automatico ?? true);
  const [ocupado, setOcupado] = useState(false);
  const [resultado, setResultado] = useState<ResultadoConta | null>(null);
  const [, tick] = useState(0);
  const atual = configKovaaksConta();

  const rodar = async (fn: () => Promise<ResultadoConta>) => {
    setOcupado(true);
    try {
      const r = await fn();
      setResultado(r);
      aoSincronizar?.();
      avisar(
        "ok",
        `KovaaK's (conta): ${r.novos} run(s) nova(s)` + (r.atualizados ? `, ${r.atualizados} completada(s).` : "."),
      );
    } catch (e) {
      avisar("erro", e instanceof Error ? e.message : String(e));
    } finally {
      setOcupado(false);
      tick((n) => n + 1);
    }
  };

  const salvar = () =>
    rodar(async () => {
      const nome = await conferirUsuario(usuario);
      setUsuario(nome);
      const mesmo = atual?.usuario.toLowerCase() === nome.toLowerCase();
      const c = { usuario: nome, automatico, ultima: mesmo ? atual?.ultima : null, contagens: mesmo ? atual?.contagens : undefined };
      salvarConfigKovaaksConta(c);
      return sincronizarKovaaksConta(c);
    });

  const esquecer = () => {
    salvarConfigKovaaksConta(null);
    setUsuario("");
    setResultado(null);
    tick((n) => n + 1);
    avisar("ok", "Usuário do KovaaK's apagado deste navegador. As runs já salvas continuam.");
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-secondary/20 p-3">
      <div className="flex items-start gap-2">
        <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
        <div>
          <p className="text-sm font-bold text-foreground">Ou sincronize pela sua conta do KovaaK's</p>
          <p className="text-xs text-muted-foreground">
            Sem pasta: o ValkAim busca suas runs no site do KovaaK's. Funciona com o jogo em Program Files e em qualquer PC.
          </p>
        </div>
      </div>

      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer font-semibold text-foreground">Como funciona e o que precisa</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            Use o <strong>nome de usuário do seu perfil em kovaaks.com</strong> (não é o nome da Steam). Se ainda não tem,
            entre no site com a Steam e crie o perfil.
          </li>
          <li>Só entram runs feitas com o jogo online (as que vão para o ranking).</li>
          <li>
            A cada sincronização vêm as <strong>10 últimas runs de cada cenário</strong> que teve partida nova. A primeira
            traz os seus 30 cenários mais jogados; o histórico antigo continua vindo pela pasta ou pelos CSVs.
          </li>
          <li>Se você importar o CSV da mesma run depois, ele não duplica: só completa tiros, acertos e dano.</li>
          <li>O usuário fica só neste navegador e não entra no backup.</li>
        </ul>
      </details>

      <label className="block space-y-1 text-xs font-semibold">
        Usuário no site do KovaaK's
        <input
          className={campo}
          placeholder="seu usuário em kovaaks.com"
          autoComplete="off"
          spellCheck={false}
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
        />
      </label>
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" checked={automatico} onChange={(e) => setAutomatico(e.target.checked)} />
        Sincronizar sozinho ao abrir o site (no máximo a cada 15 minutos)
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={salvar} disabled={ocupado} className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}>
          {ocupado ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Salvar e sincronizar
        </button>
        {atual && (
          <>
            <button
              onClick={() => rodar(() => sincronizarKovaaksConta())}
              disabled={ocupado}
              className={`${botao} bg-secondary border border-border`}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Sincronizar agora
            </button>
            <button onClick={esquecer} disabled={ocupado} className={`${botao} text-red-400 hover:bg-red-500/10`}>
              <Trash2 className="h-3.5 w-3.5" /> Esquecer usuário
            </button>
            <span className="text-xs text-muted-foreground">Última: {dataHora(atual.ultima)}</span>
          </>
        )}
      </div>

      {resultado && (
        <div className="space-y-1 rounded-xl border border-border bg-secondary/20 p-3 text-xs">
          <div>
            {resultado.cenarios} cenário(s) com partidas novas: <strong>{resultado.novos} run(s) nova(s)</strong>,{" "}
            {resultado.repetidos} já salva(s)
            {resultado.atualizados ? `, ${resultado.atualizados} completada(s)` : ""}.
            {resultado.pendentes ? ` Faltam ${resultado.pendentes} cenário(s), que entram na próxima sincronização.` : ""}
          </div>
          {resultado.recordes.length > 0 && (
            <div className="text-emerald-400">
              Recordes: {resultado.recordes.slice(0, 8).map((r) => `${r.scenario_name} (${r.score})`).join(", ")}
              {resultado.recordes.length > 8 ? ` e mais ${resultado.recordes.length - 8}` : ""}
            </div>
          )}
        </div>
      )}

      <p className="text-[11px] text-muted-foreground">
        Usa a API do próprio site do KovaaK's, que não é oficial nem documentada e pode mudar sem aviso. O ValkAim não é
        afiliado ao KovaaK's.
      </p>
    </div>
  );
}
