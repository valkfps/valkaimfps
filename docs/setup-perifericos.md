# Setup do Valk (página de periféricos)

Página separada do ValkAim, sem link no app e fora do Google (`noindex` na página e no cabeçalho `X-Robots-Tag`).

- Endereço: `valkaim.app/setup/` e, depois de configurar o subdomínio, `setup.valkaim.app`.
- Arquivos: `public/setup/` (HTML, CSS e JS puros, sem build). O Vite só copia a pasta.
- **Para mudar os produtos, edite só `public/setup/produtos.js`.** Os campos estão explicados no topo do arquivo.
  Fotos: coloque em `public/setup/img/` e use `imagem: "/setup/img/nome.webp"`.
- Links de afiliado abrem em nova aba com `rel="sponsored"`. Produto com `provisorio: true` mostra a faixa EXEMPLO.
- Link filtrado: `?cat=mouse`, `?loja=amazon`, `?q=termo`. Link de um produto: `/setup/#id-do-produto`.
- Atalhos: `/` busca, `Q`/`E` trocam a aba, `Esc` limpa a busca.

## Subdomínio setup.valkaim.app

`functions/index.ts` faz a raiz `/` mostrar a página quando o endereço começa com `setup.`.
Para ligar: Cloudflare → Workers & Pages → valkaimfps → Custom domains → Set up a custom domain → `setup.valkaim.app`.
O Cloudflare cria o registro DNS sozinho porque o domínio já está na conta.
