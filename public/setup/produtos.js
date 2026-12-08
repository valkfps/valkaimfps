/* ═══════════════════════════════════════════════════════════════
   SETUP DO VALK — lista de produtos
   É o único arquivo que precisa mudar para adicionar, tirar ou
   atualizar um periférico. Copie um bloco { ... }, troque os campos
   e salve. A ordem aqui é a ordem na página (dentro de cada categoria).

   Campos:
     id          texto curto, sem espaço (vira o link #id do produto)
     nome        nome que aparece no card
     categoria   mouse | mousepad | teclado | headset | monitor | cadeira | mesa | acessorio
     noSetup     true = aparece na aba "Meu setup" (o que eu uso hoje)
     selo        opcional: "uso-hoje" | "custo-beneficio" | "premium" | "entrada"
     specs       3 a 4 rótulos curtos (peso, formato, conexão...)
     veredito    uma frase minha: para quem é / por que entrou
     contra      opcional: o porém honesto
     preco       opcional, em reais, só número (ex.: 349.9). Sem preço = "ver preço na loja"
     precoDe     opcional: preço antigo, para mostrar desconto
     cupom       opcional: código de cupom
     video       opcional: link do vídeo onde testei
     imagem      opcional: caminho da foto (ex.: "/setup/img/viper.webp"). Sem foto = desenho da categoria
     lojas       lista de { loja, url }  — loja: "mercadolivre" | "amazon" | "aliexpress" | "kabum" | "shopee" | "pichau" | "terabyte" | "oficial"
     provisorio  true = exemplo, ainda sem link de afiliado real (aparece a faixa EXEMPLO)
   ═══════════════════════════════════════════════════════════════ */

window.SETUP_PRODUTOS = [
  {
    id: "mouse-exemplo-leve",
    nome: "Mouse sem fio leve (exemplo)",
    categoria: "mouse",
    noSetup: true,
    selo: "uso-hoje",
    specs: ["Sem fio", "~55 g", "Simétrico", "Pegada claw"],
    veredito: "Exemplo de como fica o mouse que eu uso hoje. Troque pelo modelo real.",
    contra: "Exemplo: a pegada palm grande pode achar pequeno.",
    preco: 399.9,
    precoDe: 499.9,
    video: "",
    lojas: [
      { loja: "mercadolivre", url: "#" },
      { loja: "amazon", url: "#" },
      { loja: "aliexpress", url: "#" }
    ],
    provisorio: true
  },
  {
    id: "mouse-exemplo-barato",
    nome: "Mouse custo-benefício (exemplo)",
    categoria: "mouse",
    selo: "custo-beneficio",
    specs: ["Sem fio", "~60 g", "Ergonômico"],
    veredito: "Exemplo de alternativa barata para quem está começando no aim trainer.",
    lojas: [
      { loja: "aliexpress", url: "#" },
      { loja: "mercadolivre", url: "#" }
    ],
    provisorio: true
  },
  {
    id: "mousepad-exemplo",
    nome: "Mousepad de controle XL (exemplo)",
    categoria: "mousepad",
    noSetup: true,
    selo: "uso-hoje",
    specs: ["Controle", "90 × 40 cm", "Base emborrachada"],
    veredito: "Exemplo: superfície mais travada, ajuda a parar a mira na cabeça.",
    cupom: "VALK10",
    lojas: [{ loja: "amazon", url: "#" }],
    provisorio: true
  },
  {
    id: "teclado-exemplo",
    nome: "Teclado 65% magnético (exemplo)",
    categoria: "teclado",
    noSetup: true,
    specs: ["Switch magnético", "Rapid trigger", "65%"],
    veredito: "Exemplo: o rapid trigger ajuda no counter-strafe do Valorant.",
    preco: 549,
    lojas: [
      { loja: "kabum", url: "#" },
      { loja: "amazon", url: "#" }
    ],
    provisorio: true
  },
  {
    id: "headset-exemplo",
    nome: "Headset com fio (exemplo)",
    categoria: "headset",
    specs: ["Com fio", "Leve", "Microfone destacável"],
    veredito: "Exemplo: passos bem separados sem precisar de som 7.1.",
    lojas: [{ loja: "mercadolivre", url: "#" }],
    provisorio: true
  },
  {
    id: "monitor-exemplo",
    nome: "Monitor 240 Hz 24\" (exemplo)",
    categoria: "monitor",
    noSetup: true,
    selo: "premium",
    specs: ["240 Hz", "24,5\"", "1080p"],
    veredito: "Exemplo: a maior diferença que eu senti em tracking.",
    lojas: [
      { loja: "kabum", url: "#" },
      { loja: "pichau", url: "#" }
    ],
    provisorio: true
  },
  {
    id: "acessorio-exemplo",
    nome: "Bungee / suporte de cabo (exemplo)",
    categoria: "acessorio",
    selo: "entrada",
    specs: ["Barato", "Fio sem arrasto"],
    veredito: "Exemplo: o upgrade mais barato para quem ainda usa mouse com fio.",
    lojas: [{ loja: "aliexpress", url: "#" }],
    provisorio: true
  }
];
