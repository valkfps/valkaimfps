/* ═══════════════════════════════════════════════════════════════
   SETUP DO VALK — cupons
   Cada loja manda cupons para os afiliados. Cadastre aqui e a página
   mostra sozinha se ainda vale, quantos dias faltam, e esconde os vencidos.

   Campos:
     codigo      o código que a pessoa digita na loja
     loja        mercadolivre | amazon | aliexpress | kabum | shopee | pichau | terabyte | oficial
     desconto    texto curto: "10% OFF", "R$ 30 OFF", "Frete grátis"
     ondeVale    onde aplica: "Periféricos da Logitech", "Todo o site", "Produto X"
     minimo      opcional: compra mínima em reais (só número)
     limite      opcional: desconto máximo em reais (só número)
     validoDe    opcional: "AAAA-MM-DD" (antes disso aparece "começa em")
     validoAte   "AAAA-MM-DD" (último dia que vale, inclusive)
                 ou com hora e fuso da campanha: "2026-12-13T23:59:59-03:00" (some no minuto exato)
     regras      opcional: observação curta ("1 uso por conta", "só no app", "só no Pix")
     link        opcional: link de afiliado da página onde o cupom vale
     produtos    opcional: lista de ids de produtos.js onde o cupom aparece no card
     conferido   "AAAA-MM-DD": quando você testou o cupom pela última vez
     exemplo     true = só para ver o visual (aparece a faixa EXEMPLO)
   ═══════════════════════════════════════════════════════════════ */

window.SETUP_CUPONS = [
  // AliExpress Gift Season (Brasil): 07/12 00:00 até 13/12 23:59:59, horário de Brasília
  {
    codigo: "TDP1",
    loja: "aliexpress",
    desconto: "R$ 12 OFF",
    ondeVale: "Gift Season: até 70% off, com envio do Brasil",
    minimo: 95,
    validoDe: "2026-12-07T00:00:00-03:00",
    validoAte: "2026-12-13T23:59:59-03:00"
  },
  {
    codigo: "TDP2",
    loja: "aliexpress",
    desconto: "R$ 25 OFF",
    ondeVale: "Gift Season: até 70% off, com envio do Brasil",
    minimo: 200,
    validoDe: "2026-12-07T00:00:00-03:00",
    validoAte: "2026-12-13T23:59:59-03:00"
  },
  {
    codigo: "TDP3",
    loja: "aliexpress",
    desconto: "R$ 45 OFF",
    ondeVale: "Gift Season: até 70% off, com envio do Brasil",
    minimo: 350,
    validoDe: "2026-12-07T00:00:00-03:00",
    validoAte: "2026-12-13T23:59:59-03:00"
  },
  {
    codigo: "TDP4",
    loja: "aliexpress",
    desconto: "R$ 95 OFF",
    ondeVale: "Gift Season: até 70% off, com envio do Brasil",
    minimo: 750,
    validoDe: "2026-12-07T00:00:00-03:00",
    validoAte: "2026-12-13T23:59:59-03:00"
  },
  {
    codigo: "TDP5",
    loja: "aliexpress",
    desconto: "R$ 180 OFF",
    ondeVale: "Gift Season: até 70% off, com envio do Brasil",
    minimo: 1420,
    validoDe: "2026-12-07T00:00:00-03:00",
    validoAte: "2026-12-13T23:59:59-03:00"
  },
  {
    codigo: "TDP6",
    loja: "aliexpress",
    desconto: "R$ 260 OFF",
    ondeVale: "Gift Season: até 70% off, com envio do Brasil",
    minimo: 2100,
    validoDe: "2026-12-07T00:00:00-03:00",
    validoAte: "2026-12-13T23:59:59-03:00"
  },
  {
    codigo: "TDP7",
    loja: "aliexpress",
    desconto: "R$ 340 OFF",
    ondeVale: "Gift Season: até 70% off, com envio do Brasil",
    minimo: 2780,
    validoDe: "2026-12-07T00:00:00-03:00",
    validoAte: "2026-12-13T23:59:59-03:00"
  },

  // Exemplo de como cadastrar (apague as barras // para ativar):
  // {
  //   codigo: "VALK10",
  //   loja: "mercadolivre",
  //   desconto: "10% OFF",
  //   ondeVale: "Periféricos selecionados",
  //   minimo: 200,
  //   limite: 50,
  //   validoAte: "2026-12-31",
  //   regras: "1 uso por conta",
  //   link: "https://meli.la/...",
  //   conferido: "2026-12-09"
  // }
];
