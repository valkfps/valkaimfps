/** Cartão "Caderno do ValkTac" em Dados e ajustes: liga ou desliga a integração, que é opcional. */
import { useEffect, useState } from "react";
import { alterar, aoMudar, getDados } from "@/data/store";
import { configNuvem } from "@/data/nuvem";
import { URL_VALKTAC } from "@/data/protocolo";

export default function ValkTacIntegracao() {
  const [, setVersao] = useState(0);
  useEffect(() => aoMudar(() => setVersao((v) => v + 1)), []);
  const d = getDados();
  const { ativo, vod } = d.valktac;
  const p = d.protocolo;
  const total = p.diario.length + p.lineups.length + p.leaks.length + p.funcao.length + p.semanal.length + p.marcas.length;
  const sync = !!configNuvem();

  const mudar = (campo: "ativo" | "vod", valor: boolean) =>
    alterar((x) => {
      x.valktac = { ...x.valktac, [campo]: valor };
    });

  return (
    <div className="space-y-4 text-sm">
      <p className="text-muted-foreground">
        O{" "}
        <a href={`${URL_VALKTAC}/caderno/`} target="_blank" rel="noopener noreferrer" className="text-rose-400 underline underline-offset-2">
          Caderno do ValkTac
        </a>{" "}
        segue o protocolo de revisão do coach Zmaj: diário de 3 linhas, lineups instaladas, leaks, função e revisão de domingo. Ligado,
        ele entra no mesmo backup criptografado daqui e aparece na aba Anotações do Histórico.
      </p>

      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-rose-500" checked={ativo} onChange={(e) => mudar("ativo", e.target.checked)} />
        <span>
          <span className="font-semibold text-foreground">Integrar com o Caderno do ValkTac</span>
          <span className="block text-xs text-muted-foreground">
            Desligado, o caderno some do ValkAim e o ValkTac para de sincronizar com este backup. Nada é apagado.
          </span>
        </span>
      </label>

      {ativo && (
        <label className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-rose-500" checked={vod} onChange={(e) => mudar("vod", e.target.checked)} />
          <span>
            <span className="font-semibold text-foreground">Contar os minutos de VOD do caderno na meta do dia</span>
            <span className="block text-xs text-muted-foreground">Vale o maior número entre o painel e o caderno, para não contar duas vezes.</span>
          </span>
        </label>
      )}

      {ativo && (
        <div className="rounded-lg bg-secondary/40 border border-border p-3 space-y-1">
          <p>
            {total > 0 ? `${total} registro(s) do caderno neste backup.` : "O caderno ainda está vazio."}
            {p.leaks.some((l) => !l.fechado_em) ? ` Leaks abertos: ${p.leaks.filter((l) => !l.fechado_em).length}.` : ""}
          </p>
          {sync ? (
            <p className="text-xs text-muted-foreground">
              Para ligar o ValkTac a este backup, abra o Caderno e clique em "Conectar com o ValkAim". Ele usa a frase de sincronização deste
              aparelho.
            </p>
          ) : (
            <p className="text-xs text-amber-400">
              A sincronização entre aparelhos está desligada. O ValkTac só enxerga este backup com ela ligada (cartão acima), ou ao conectar
              pelo Caderno, que liga para você.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
