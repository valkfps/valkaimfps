import { useState } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";
import { COMANDO_DESFAZER, COMANDO_INSTALAR, PASTA_ESPELHO } from "@/data/espelhoKovaaks";

/** Caminho padrão da pasta stats quando a Steam está instalada no lugar de sempre. */
export const CAMINHO_PADRAO_STATS = String.raw`C:\Program Files (x86)\Steam\steamapps\common\FPSAimTrainer\FPSAimTrainer\stats`;

function BotaoCopiar({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2500);
        } catch {
          /* sem permissão de área de transferência: o texto aparece logo abaixo para copiar à mão */
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 font-semibold text-amber-300 transition-colors hover:bg-amber-500/25"
    >
      {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copiado ? "Copiado!" : rotulo}
    </button>
  );
}

/**
 * Chrome e Edge recusam (por segurança) qualquer pasta dentro de Program Files no seletor de pastas,
 * e também quando ela é arrastada ou acessada por atalho. Como a pasta stats do KovaaK's fica lá na
 * instalação padrão da Steam, explicamos as duas saídas: mover o jogo (quem tem outro disco) ou o
 * espelho automático (quem só tem o C:).
 * `destaque` abre o passo a passo e chama a atenção (usado quando o seletor falhou ou foi fechado).
 */
export default function AvisoPastaBloqueada({ destaque = false }: { destaque?: boolean }) {
  return (
    <details
      key={destaque ? "aberto" : "fechado"}
      open={destaque}
      className={`group rounded-xl border p-3 text-xs ${
        destaque ? "border-amber-500/50 bg-amber-500/10" : "border-amber-500/30 bg-amber-500/5"
      }`}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        {destaque
          ? "O navegador bloqueou a pasta? Veja como resolver"
          : "O navegador diz que a pasta tem arquivos do sistema e não deixa escolher?"}
        <span className="ml-auto text-muted-foreground group-open:hidden">ver passo a passo</span>
      </summary>

      <div className="mt-3 space-y-3 text-amber-200">
        <p>
          Por segurança, o Chrome e o Edge não deixam nenhum site ler pastas dentro de <strong>Program Files</strong>. Se a
          Steam está no lugar padrão, a pasta stats do KovaaK's fica em{" "}
          <code className="break-all text-amber-300">{CAMINHO_PADRAO_STATS}</code> e cai nesse bloqueio. Não é erro do
          ValkAim nem do jogo, e atalhos de pasta também são barrados.
        </p>

        <div className="space-y-1.5">
          <p className="font-semibold text-amber-300">Tem outro disco (D:, E:...)? Mova o KovaaK's para ele:</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              Na Steam, vá em <strong>Configurações → Armazenamento</strong> e adicione uma biblioteca no outro disco, por
              exemplo <code>D:\SteamLibrary</code>. A Steam só aceita uma biblioteca por disco, por isso no C: não dá.
            </li>
            <li>
              Clique com o botão direito no KovaaK's → <strong>Propriedades → Arquivos instalados → Mover pasta de
              instalação</strong> e escolha essa biblioteca. O jogo é leve, leva poucos segundos.
            </li>
            <li>
              Volte aqui e clique em <strong>Escolher a pasta stats</strong>:{" "}
              <code className="break-all">D:\SteamLibrary\steamapps\common\FPSAimTrainer\FPSAimTrainer\stats</code>.
            </li>
          </ol>
        </div>

        <div className="space-y-1.5 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5">
          <p className="font-semibold text-amber-300">Só tem o disco C:? Ligue o espelho automático:</p>
          <p>
            Um comando do Windows copia os CSVs do KovaaK's, a cada minuto, para uma pasta que o navegador libera. Ele roda
            escondido, liga junto com o Windows e não mexe nos arquivos do jogo. Faz uma vez só.
          </p>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>
              <BotaoCopiar texto={COMANDO_INSTALAR} rotulo="Copiar comando" />
            </li>
            <li>
              Aperte a tecla <strong>Windows</strong>, digite <strong>PowerShell</strong> e abra (não precisa ser como
              administrador). Cole com <strong>Ctrl+V</strong> ou botão direito e aperte <strong>Enter</strong>.
            </li>
            <li>
              Volte aqui, clique em <strong>Escolher a pasta stats</strong> e escolha{" "}
              <code className="break-all">{PASTA_ESPELHO}</code>. O comando já deixa esse caminho copiado: é só colar na
              barra de endereço do seletor.
            </li>
          </ol>
          <details className="text-muted-foreground">
            <summary className="cursor-pointer">Ver o que o comando faz / como desligar</summary>
            <div className="mt-2 space-y-2">
              <p>
                Ele cria a pasta <code>ValkAim</code> no seu usuário, salva o script <code>espelho-kovaaks.ps1</code> e
                coloca esse script para iniciar com o Windows. O script acha a pasta stats pela Steam e usa o{" "}
                <code>robocopy</code> (que já vem no Windows) para copiar só os CSVs novos.
              </p>
              <pre className="max-h-48 overflow-auto whitespace-pre rounded-lg bg-black/30 p-2 font-mono text-[10px] leading-snug">
                {COMANDO_INSTALAR}
              </pre>
              <p>Para desligar, cole este no PowerShell (a pasta com os CSVs copiados continua lá):</p>
              <BotaoCopiar texto={COMANDO_DESFAZER} rotulo="Copiar comando para desligar" />
            </div>
          </details>
        </div>

        <p>
          Nos dois casos, com a pasta escolhida a <strong>sincronização automática</strong> funciona: o ValkAim lê os treinos
          novos sempre que você abre o site ou volta para a aba.
        </p>
        <p className="text-muted-foreground">
          Sem configurar nada, dá para usar <strong>Enviar a pasta stats</strong> depois de cada treino: escolha a pasta e
          confirme. As runs que já estavam salvas são ignoradas.
        </p>
      </div>
    </details>
  );
}
