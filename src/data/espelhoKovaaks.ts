/*
 * Espelho da pasta stats do KovaaK's para quem só tem o disco C:.
 *
 * O Chrome/Edge bloqueiam o seletor de pastas (File System Access) em Program Files, e também
 * seguem atalhos (junction/symlink) e pastas arrastadas até lá, então não há como o site ler essa
 * pasta direto. A saída é um script do PowerShell, rodando no PC da pessoa, que copia os CSVs para
 * %USERPROFILE%\ValkAim\kovaaks-stats a cada minuto. Essa pasta o navegador libera, e aí a
 * sincronização automática funciona como em qualquer outra instalação.
 *
 * Os textos ficam só em ASCII dentro do .ps1 (o PowerShell 5.1 do Windows é chato com acentos).
 */

export const PASTA_ESPELHO = String.raw`C:\Users\(seu usuário)\ValkAim\kovaaks-stats`;

/** Script que fica rodando escondido e copia os CSVs novos. */
const SCRIPT_ESPELHO = String.raw`# ValkAim: copia os CSVs do KovaaK's para uma pasta que o navegador consegue ler.
# Nao mexe nos arquivos do jogo: so copia de la para ca.
$mutex = New-Object System.Threading.Mutex($false, 'Local\ValkAimEspelhoKovaaks')
if (-not $mutex.WaitOne(0)) { exit }
$destino = Join-Path $env:USERPROFILE 'ValkAim\kovaaks-stats'
New-Item -ItemType Directory -Force $destino | Out-Null

function Achar-Stats {
  $bibliotecas = @()
  $steam = (Get-ItemProperty 'HKCU:\Software\Valve\Steam' -ErrorAction SilentlyContinue).SteamPath
  if ($steam) {
    $bibliotecas += $steam
    $vdf = Join-Path $steam 'steamapps\libraryfolders.vdf'
    if (Test-Path $vdf) {
      foreach ($m in [regex]::Matches((Get-Content $vdf -Raw), '"path"\s+"([^"]+)"')) {
        $bibliotecas += ($m.Groups[1].Value -replace '\\\\', '\')
      }
    }
  }
  $bibliotecas += (Join-Path ${'$'}{env:ProgramFiles(x86)} 'Steam')
  foreach ($b in $bibliotecas) {
    $p = Join-Path $b 'steamapps\common\FPSAimTrainer\FPSAimTrainer\stats'
    if (Test-Path $p) { return $p }
  }
  return $null
}

while ($true) {
  $origem = Achar-Stats
  if ($origem) { robocopy $origem $destino '*.csv' /R:1 /W:2 /NP /NFL /NDL /NJH /NJS | Out-Null }
  Start-Sleep -Seconds 60
}
`;

/** Comando para colar no PowerShell: instala o espelho, liga junto com o Windows e já começa a copiar. */
export const COMANDO_INSTALAR = String.raw`$d = Join-Path $env:USERPROFILE 'ValkAim'
New-Item -ItemType Directory -Force (Join-Path $d 'kovaaks-stats') | Out-Null
$s = Join-Path $d 'espelho-kovaaks.ps1'
@'
${SCRIPT_ESPELHO}'@ | Set-Content -Encoding UTF8 $s
Set-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'ValkAimKovaaks' -Value ('powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $s + '"')
Start-Process powershell.exe -WindowStyle Hidden -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"' + $s + '"')
Set-Clipboard (Join-Path $d 'kovaaks-stats')
Write-Host ''
Write-Host 'Pronto! No ValkAim, clique em "Escolher a pasta stats" e escolha esta pasta (o caminho ja esta copiado):' -ForegroundColor Green
Write-Host (Join-Path $d 'kovaaks-stats')
`;

/** Comando para desfazer: tira do início do Windows e para a cópia. A pasta com os CSVs fica. */
export const COMANDO_DESFAZER = String.raw`Remove-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'ValkAimKovaaks' -ErrorAction SilentlyContinue
Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*espelho-kovaaks.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Write-Host 'Espelho do ValkAim desligado.' -ForegroundColor Green
`;
