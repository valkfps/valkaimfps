/**
 * Janela aberta pelo botão "Conectar com o ValkAim" do Caderno do ValkTac.
 *
 * Entrega a frase de sincronização para a janela do ValkTac por postMessage, só depois de um clique e só
 * para a origem do ValkTac (o navegador não entrega a mensagem a nenhum outro site). A frase não passa por
 * link, servidor nem histórico.
 */
import { useState } from "react";
import { configNuvem, ligarNuvem, sincronizarNuvem } from "@/data/nuvem";
import { alterar, getDados } from "@/data/store";
import { URL_VALKTAC } from "@/data/protocolo";

const ORIGENS = [URL_VALKTAC, "http://localhost:4321"];

function origemPedida(): string {
  const o = new URLSearchParams(location.search).get("origem");
  return o && ORIGENS.includes(o) ? o : URL_VALKTAC;
}

export default function ConectarValkTac() {
  const [fase, setFase] = useState<"pronto" | "enviando" | "feito" | "erro">("pronto");
  const [erro, setErro] = useState("");
  const temFrase = !!configNuvem();
  const ativo = getDados().valktac.ativo;
  const destino = origemPedida();
  const aberto = typeof window !== "undefined" && !!window.opener;

  async function conectar() {
    setFase("enviando");
    try {
      // Conectar é o "sim" para a integração (opcional): liga aqui e espalha para os outros aparelhos
      if (!getDados().valktac.ativo) alterar((d) => {
        d.valktac = { ...d.valktac, ativo: true };
      });
      const frase = configNuvem()?.frase ?? (await ligarNuvem());
      // O ValkTac só sincroniza com a integração ligada na nuvem: envia antes de entregar a frase
      await sincronizarNuvem();
      if (!window.opener) throw new Error("A janela do ValkTac foi fechada. Abra o Caderno e clique em Conectar de novo.");
      window.opener.postMessage({ tipo: "valkaim-frase", frase }, destino);
      setFase("feito");
      setTimeout(() => window.close(), 1500);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
      setFase("erro");
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-card border border-border rounded-xl p-6 space-y-4">
        <h1 className="text-2xl font-bold">Conectar o ValkTac</h1>
        {!aberto ? (
          <p className="text-sm text-muted-foreground">
            Abra esta página pelo botão "Conectar com o ValkAim" no{" "}
            <a className="text-rose-400 underline" href={`${URL_VALKTAC}/caderno/`}>Caderno do ValkTac</a>.
          </p>
        ) : fase === "feito" ? (
          <p className="text-sm">Pronto. O ValkTac já está sincronizando com os seus dados. Esta janela fecha sozinha.</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              O Caderno do ValkTac vai usar a mesma frase de sincronização deste aparelho. Com ela, o caderno fica no mesmo
              backup criptografado do ValkAim e aparece na aba Anotações do Histórico.
            </p>
            <p className="text-sm text-muted-foreground">
              A frase vai direto para a janela do ValkTac, sem passar por link nem servidor. O servidor continua guardando só
              dados cifrados.
            </p>
            {!ativo && (
              <p className="text-sm text-amber-400">
                A integração com o ValkTac é opcional e está desligada. Conectar liga a integração (dá para desligar depois em Dados e
                ajustes).
              </p>
            )}
            {!temFrase && (
              <p className="text-sm text-amber-400">
                A sincronização ainda não está ligada neste aparelho. Ao conectar, ela é ligada e uma frase nova é criada (ela
                aparece em Ajustes, para você guardar).
              </p>
            )}
            {fase === "erro" && <p className="text-sm text-red-400">{erro}</p>}
            <button
              onClick={conectar}
              disabled={fase === "enviando"}
              className="w-full rounded-lg bg-rose-500 hover:bg-rose-600 disabled:opacity-60 text-white font-semibold py-3"
            >
              {fase === "enviando" ? "Conectando..." : temFrase ? (ativo ? "Conectar" : "Ligar a integração e conectar") : "Ligar a sincronização e conectar"}
            </button>
            <button onClick={() => window.close()} className="w-full rounded-lg bg-secondary py-3 text-sm">
              Cancelar
            </button>
          </>
        )}
      </div>
    </main>
  );
}
