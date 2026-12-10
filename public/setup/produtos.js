/* ═══════════════════════════════════════════════════════════════
   SETUP DO VALK — lista de produtos
   É o único arquivo que precisa mudar para adicionar, tirar ou
   atualizar um periférico. Copie um bloco { ... }, troque os campos
   e salve. A ordem aqui é a ordem na página (dentro de cada categoria).

   Campos:
     id          texto curto, sem espaço (vira o link #id do produto)
     nome        nome que aparece no card
     categoria   mouse | mousepad | teclado | headset | microfone | monitor | cadeira | mesa | acessorio
     noSetup     true = aparece na aba "Meu setup" (o que eu uso hoje)
     selo        opcional: "uso-hoje" | "custo-beneficio" | "premium" | "entrada"
     specs       3 a 4 rótulos curtos (peso, formato, conexão...)
     veredito    uma frase minha: para quem é / por que entrou
     contra      opcional: o porém honesto
     preco       opcional, em reais, só número (ex.: 349.9). Sem preço = "ver preço na loja"
     precoDe     opcional: preço antigo, para mostrar desconto
     precoNota   opcional: de quando é o preço / condição (ex.: "no Pix, visto em 09/12")
     cupom       opcional: código de cupom
     video       opcional: link do vídeo onde testei
     imagem      opcional: caminho da foto (ex.: "/setup/img/viper.webp"). Sem foto = desenho da categoria
     lojas       lista de { loja, url, nota? }  — nota: texto curto embaixo do nome da loja (ex.: "envio do Brasil"); loja: "mercadolivre" | "amazon" | "aliexpress" | "kabum" | "shopee" | "pichau" | "terabyte" | "oficial"
     provisorio  true = texto ainda não aprovado pelo Valk (aparece a faixa RASCUNHO)
   ═══════════════════════════════════════════════════════════════ */

window.SETUP_PRODUTOS = [
  {
    id: "logitech-superlight-2",
    imagem: "/setup/img/logitech-superlight-2.webp",
    nome: "Logitech G Pro X Superlight 2",
    categoria: "mouse",
    specs: ["~60 g", "Sem fio", "Até 8000 Hz", "Simétrico"],
    veredito: "Referência no competitivo: leve, formato seguro para quase toda pegada e bateria que aguenta a semana.",
    contra: "Em 8000 Hz a bateria cai bastante. Entre 1000 e 2000 Hz ele já está ótimo.",
    preco: 671.89,
    precoDe: 999.9,
    precoNota: "no Pix, cor magenta, visto em 09/12",
    lojas: [{ loja: "mercadolivre", url: "https://meli.la/198KS1j" }, { loja: "amazon", url: "https://link.amazon/B0dYCYxgQ" }]
  },
  {
    id: "logitech-superstrike",
    imagem: "/setup/img/logitech-superstrike.webp",
    nome: "Logitech G Pro X2 Superstrike",
    categoria: "mouse",
    selo: "premium",
    specs: ["~61 g", "Clique magnético ajustável", "Sem fio, até 8000 Hz", "Sensor HERO 2"],
    veredito: "O formato do Superlight com clique magnético: você escolhe em que ponto o clique dispara, e ele volta mais rápido para o próximo tiro.",
    contra: "Caro. O ganho está no clique, não no controle da mira.",
    preco: 1158,
    precoNota: "visto em 09/12",
    lojas: [{ loja: "mercadolivre", url: "https://meli.la/21kuJsE" }, { loja: "amazon", url: "https://link.amazon/B03Y95HWJ" }]
  },
  {
    id: "aula-win60-he",
    imagem: "/setup/img/aula-win60-he.webp",
    nome: "Aula Win60 HE",
    categoria: "teclado",
    selo: "custo-beneficio",
    specs: ["60% magnético", "Rapid trigger", "8000 Hz", "Hot-swap"],
    veredito: "O jeito mais barato de ter rapid trigger: soltou a tecla, o boneco para na hora. Ajuda muito no counter-strafe.",
    contra: "Layout americano (sem ç) e, por ser 60%, sem setas e sem F1 a F12 diretas.",
    preco: 272.34,
    precoDe: 389.06,
    precoNota: "visto em 09/12",
    lojas: [{ loja: "mercadolivre", url: "https://meli.la/1xy8VGU" }, { loja: "amazon", url: "https://link.amazon/B0il9YbYQ" }, { loja: "aliexpress", url: "https://s.click.aliexpress.com/e/_c4cGbiZ7", nota: "envio do Brasil" }]
  },
  {
    id: "mchose-v9-pro",
    imagem: "/setup/img/mchose-v9-pro.webp",
    nome: "Mchose V9 Pro",
    categoria: "headset",
    specs: ["Sem fio 2.4 GHz + Bluetooth", "Driver 53 mm", "~275 g", "Bateria longa"],
    veredito: "Headset sem fio com receptor 2.4 GHz (sem o atraso do Bluetooth) e bateria que dura semanas entre uma carga e outra.",
    contra: "Deixe o 7.1 desligado no Valorant: ele embaralha a direção dos passos. Use o HRTF do próprio jogo.",
    preco: 499.99,
    precoNota: "visto em 09/12",
    lojas: [{ loja: "mercadolivre", url: "https://meli.la/1ogiddg" }]
  },
  {
    id: "lg-27gx790a",
    imagem: "/setup/img/lg-27gx790a.webp",
    nome: "LG UltraGear 27GX790A (OLED 480 Hz)",
    categoria: "monitor",
    selo: "premium",
    specs: ["OLED 27\"", "1440p", "480 Hz", "DisplayPort 2.1"],
    veredito: "Topo de linha: OLED de 480 Hz, imagem limpíssima em movimento. Para quem já tem PC que passa de 400 FPS no Valorant.",
    contra: "Caro, e sem PC forte os 480 Hz não aparecem. Se o seu FPS fica abaixo de uns 300, um 240 Hz resolve.",
    preco: 5199,
    precoDe: 7263,
    precoNota: "visto em 09/12",
    lojas: [{ loja: "mercadolivre", url: "https://meli.la/1HdvWT3" }]
  },
  {
    id: "arzopa-z1c",
    imagem: "/setup/img/arzopa-z1c.webp",
    nome: "Arzopa Z1C (monitor portátil 16\")",
    categoria: "monitor",
    specs: ["16,1\" IPS", "1080p", "60 Hz", "~770 g, USB-C"],
    veredito: "Segunda tela fina para deixar Discord, OBS ou o ValkAim aberto do lado. Liga com um cabo USB-C só.",
    contra: "É 60 Hz: serve de tela de apoio, não para jogar competitivo.",
    preco: 629,
    precoNota: "visto em 09/12",
    lojas: [{ loja: "mercadolivre", url: "https://meli.la/1LCo6Yg" }]
  },
  {
    id: "fifine-am8",
    imagem: "/setup/img/fifine-am8.webp",
    nome: "Fifine AM8",
    categoria: "microfone",
    selo: "custo-beneficio",
    specs: ["Dinâmico", "USB-C e XLR", "Cardioide", "Saída de fone"],
    veredito: "Microfone de mesa barato para live e call. Por ser dinâmico, pega menos o som do quarto que um condensador. Começa no USB e já tem XLR se um dia você comprar uma interface.",
    contra: "Tem que falar perto dele, o corpo é de plástico e os botões de volume só funcionam no USB.",
    preco: 340.9,
    precoNota: "visto em 09/12",
    lojas: [{ loja: "mercadolivre", url: "https://meli.la/1HzX7XQ" }, { loja: "amazon", url: "https://link.amazon/B00bFMJWb" }]
  },
  {
    id: "hollyland-lark-a1-duo",
    imagem: "/setup/img/hollyland-lark-a1-duo.webp",
    nome: "Hollyland Lark A1 Duo",
    categoria: "microfone",
    specs: ["2 lapelas sem fio", "Receptor USB-C", "~9 h por mic", "Estojo carregador"],
    veredito: "Dois microfones de lapela sem fio que ligam direto no USB-C do celular ou do PC. Bom para gravar vídeo, short ou conversa a dois sem cabo.",
    contra: "Para live sentado no PC, um microfone de mesa sai mais barato e soa mais encorpado.",
    preco: 393.6,
    precoDe: 625,
    precoNota: "visto em 09/12",
    lojas: [{ loja: "mercadolivre", url: "https://meli.la/1ieVBBC" }, { loja: "amazon", url: "https://link.amazon/B0ezRwscK" }]
  }
];
