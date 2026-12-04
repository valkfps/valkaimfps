import { AlertTriangle } from "lucide-react";

/** Caminho padrão da pasta stats quando a Steam está instalada no lugar de sempre. */
export const CAMINHO_PADRAO_STATS = String.raw`C:\Program Files (x86)\Steam\steamapps\common\FPSAimTrainer\FPSAimTrainer\stats`;

/**
 * Chrome e Edge recusam (por segurança) qualquer pasta dentro de Program Files no seletor de pastas,
 * e também quando ela é arrastada ou acessada por atalho. Como a pasta stats do KovaaK's fica lá na
 * instalação padrão da Steam, explicamos as duas saídas: mover o jogo (quem tem outro disco) ou enviar
 * a pasta depois de cada treino (quem só tem o C:).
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
              <code className="break-all">D:\SteamLibrary\steamapps\common\FPSAimTrainer\FPSAimTrainer\stats</code>. Daí
              em diante a <strong>sincronização automática</strong> funciona: o ValkAim lê os treinos novos sempre que você
              abre o site ou volta para a aba.
            </li>
          </ol>
        </div>

        <div className="space-y-1.5 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5">
          <p className="font-semibold text-amber-300">Só tem o disco C:? Sincronize pela sua conta do KovaaK's:</p>
          <p>
            Em <strong>Ou sincronize pela sua conta do KovaaK's</strong> (aqui embaixo), coloque o seu usuário do site
            kovaaks.com. O ValkAim busca as runs novas sozinho, sem precisar da pasta.
          </p>
          <p className="font-semibold text-amber-300">Ou use "Enviar a pasta stats":</p>
          <p>
            O envio de pasta comum não cai nesse bloqueio. Depois de treinar, clique em <strong>Enviar a pasta stats</strong>{" "}
            (aqui embaixo), escolha a pasta stats e confirme. O navegador costuma abrir direto na última pasta usada, e as
            runs que já estavam salvas são puladas, então só entram as novas.
          </p>
          <p className="text-muted-foreground">
            A diferença é que o navegador não deixa o site lembrar essa pasta, por isso é preciso enviar de novo a cada
            treino. A sincronização automática só funciona com a pasta fora de Program Files.
          </p>
        </div>

      </div>
    </details>
  );
}
