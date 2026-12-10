# Fotos da página Setup

Padrão: produto sem fundo, centralizado numa tela transparente de 1200×800, ocupando no máximo 1000×620, WebP.
Monitores ganham na tela o papel de parede do canal (preto + carmesim) no lugar da arte da loja.

1. Baixe a foto principal do anúncio para `orig/<id>.webp` (id igual ao de `public/setup/produtos.js`).
2. `pip install "rembg[cpu]"` e `python3 cut.py orig cut` (tira o fundo com o modelo isnet-general-use).
3. `python3 compor.py orig cut final` junta o recorte com a máscara do fundo branco, troca a tela dos monitores
   (cantos em `TELAS`), apaga reflexos (`APAGAR`) e padroniza o enquadramento.
4. Copie `final/<id>.webp` para `public/setup/img/` e coloque `imagem: "/setup/img/<id>.webp"` no produto.
5. `python3 retocar.py ../../public/setup/img`: tira sobras do fundo da loja (regiões em `LIMPAR`), suaviza a borda
   do recorte e gera `<id>-480.webp` e `<id>-800.webp`. A página usa essas versões pelo `srcset`, então o navegador
   não precisa reduzir a foto de 1200 px na hora (era isso que serrilhava). Rodar de novo não estraga as já retocadas.
