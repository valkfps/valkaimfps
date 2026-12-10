/* Setup do Valk — monta a página a partir de produtos.js. Sem dependências. */
(function () {
  "use strict";
  const PRODUTOS = (window.SETUP_PRODUTOS || []).filter((p) => p && p.id && p.nome);
  const diaTxt = (t) => { const x = new Date(t); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const hojeTxt = diaTxt(Date.now());
  // validoDe/validoAte aceitam só a data ("2026-12-13") ou data e hora com fuso ("2026-12-13T23:59:59-08:00").
  // Com hora, o cupom some no minuto exato e as datas aparecem no horário de quem está vendo.
  const CUPONS = (window.SETUP_CUPONS || []).filter((c) => c && c.codigo && c.loja).map((c) => {
    const x = Object.assign({}, c);
    if (c.validoAte && c.validoAte.length > 10) { x.fimMs = Date.parse(c.validoAte); x.validoAte = diaTxt(x.fimMs); }
    if (c.validoDe && c.validoDe.length > 10) { x.inicioMs = Date.parse(c.validoDe); x.validoDe = diaTxt(x.inicioMs); }
    return x;
  });
  // Vencidos somem sozinhos (validoAte é o último dia que vale)
  const cuponsAtivos = CUPONS.filter((c) => c.fimMs ? Date.now() <= c.fimMs : !c.validoAte || c.validoAte >= hojeTxt);

  const ICONES = {
    setup: '<path d="M3 18h18M5 18V8h9v10M14 12h5v6M8 11h3"/>',
    todos: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 3v6"/>',
    mousepad: '<rect x="2" y="6" width="20" height="12" rx="1"/><path d="M5 15h4"/>',
    teclado: '<rect x="2" y="6" width="20" height="12" rx="1"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    microfone: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>',
    headset: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6"/><rect x="17" y="14" width="4" height="6"/>',
    monitor: '<rect x="2" y="4" width="20" height="13"/><path d="M8 21h8M12 17v4"/>',
    cadeira: '<path d="M7 3h10v9H7zM5 12h14M9 12v5M15 12v5M8 21l4-4 4 4"/>',
    mesa: '<path d="M2 8h20M4 8v12M20 8v12M4 13h16"/>',
    acessorio: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6"/><circle cx="12" cy="12" r="4"/>'
  };
  const NOME_CAT = {
    setup: "Meu setup", todos: "Todos", mouse: "Mouses", mousepad: "Mousepads", teclado: "Teclados",
    headset: "Headsets", microfone: "Microfones", monitor: "Monitores", cadeira: "Cadeiras", mesa: "Mesas", acessorio: "Acessórios"
  };
  const LOJAS = {
    mercadolivre: { nome: "Mercado Livre", cor: "#FFE600" },
    amazon: { nome: "Amazon", cor: "#FF9900" },
    aliexpress: { nome: "AliExpress", cor: "#FF4747" },
    kabum: { nome: "KaBuM!", cor: "#FF6500" },
    shopee: { nome: "Shopee", cor: "#EE4D2D" },
    pichau: { nome: "Pichau", cor: "#3B82F6" },
    terabyte: { nome: "Terabyte", cor: "#9CA3AF" },
    oficial: { nome: "Site oficial", cor: "#FFFFFF" }
  };
  const SINGULAR = { mouse: "Mouse", mousepad: "Mousepad", teclado: "Teclado", headset: "Headset", microfone: "Microfone", monitor: "Monitor", cadeira: "Cadeira", mesa: "Mesa", acessorio: "Acessório" };
  const SELOS = { "uso-hoje": "Uso hoje", "custo-beneficio": "Custo-benefício", premium: "Topo de linha", entrada: "Entrada" };
  const ORDEM_CAT = ["mouse", "mousepad", "teclado", "headset", "microfone", "monitor", "cadeira", "mesa", "acessorio"];

  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const urlOk = (u) => typeof u === "string" && /^https?:\/\//i.test(u);
  const brl = (n) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const semAcento = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const svg = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONES[k] || ICONES.acessorio) + "</svg>";

  // Abas: Meu setup, Todos e as categorias que têm produto
  const cats = ORDEM_CAT.filter((c) => PRODUTOS.some((p) => p.categoria === c));
  const temSetup = PRODUTOS.some((p) => p.noSetup);
  const abas = (temSetup ? ["setup", "todos"] : ["todos"]).concat(cats);
  const contar = (aba) => PRODUTOS.filter((p) => noFiltroAba(p, aba)).length;
  function noFiltroAba(p, aba) {
    if (aba === "todos") return true;
    if (aba === "setup") return !!p.noSetup;
    return p.categoria === aba;
  }
  const lojasUsadas = Object.keys(LOJAS).filter((l) => PRODUTOS.some((p) => (p.lojas || []).some((x) => x.loja === l)));

  // Estado (fica na URL para dar para mandar link filtrado: ?cat=mouse&loja=amazon)
  const qs = new URLSearchParams(location.search);
  const estado = {
    aba: abas.includes(qs.get("cat")) ? qs.get("cat") : (PRODUTOS.some((p) => p.noSetup) ? "setup" : "todos"),
    loja: lojasUsadas.includes(qs.get("loja")) ? qs.get("loja") : "",
    busca: qs.get("q") || ""
  };

  function salvarUrl() {
    const u = new URLSearchParams();
    if (estado.aba !== abas[0]) u.set("cat", estado.aba);
    if (estado.loja) u.set("loja", estado.loja);
    if (estado.busca) u.set("q", estado.busca);
    const s = u.toString();
    history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash);
  }

  function desenharAbas() {
    $("#abas").innerHTML = abas.map((a) =>
      '<button type="button" role="tab" class="aba" data-aba="' + a + '" aria-selected="' + (a === estado.aba) + '">' +
      svg(a) + esc(NOME_CAT[a]) + "<small>" + contar(a) + "</small></button>").join("");
    $("#titulo-aba").textContent = NOME_CAT[estado.aba];
  }

  function desenharLojas() {
    $("#filtro-lojas").innerHTML =
      '<button type="button" class="chip" data-loja="" aria-pressed="' + !estado.loja + '">Todas</button>' +
      lojasUsadas.map((l) =>
        '<button type="button" class="chip" data-loja="' + l + '" aria-pressed="' + (estado.loja === l) + '"><i style="background:' + LOJAS[l].cor + '"></i>' + esc(LOJAS[l].nome) + "</button>").join("");
  }

  // Fotos da pasta /setup/img/ têm versões de 480 e 800 px (scripts/setup-fotos/retocar.py):
  // o navegador baixa a mais próxima do tamanho do card e não reduz 3x na hora, que é o que serrilha.
  function foto(p) {
    const m = /^(\/setup\/img\/[\w-]+)\.webp$/.exec(p.imagem);
    const set = m
      ? ' srcset="' + m[1] + '-480.webp 480w, ' + m[1] + '-800.webp 800w, ' + p.imagem + ' 1200w"' +
        ' sizes="(max-width: 720px) calc(100vw - 40px), 420px" width="1200" height="800"'
      : "";
    return '<img src="' + esc(p.imagem) + '"' + set + ' alt="' + esc(p.nome) + '" loading="lazy" decoding="async" />';
  }

  function card(p, i) {
    const lojas = (p.lojas || []).filter((x) => LOJAS[x.loja]);
    const cupomVinc = !p.cupom && cuponsAtivos.find((c) => (c.produtos || []).includes(p.id));
    if (cupomVinc) p = Object.assign({}, p, { cupom: cupomVinc.codigo });
    const desconto = p.preco && p.precoDe && p.precoDe > p.preco ? Math.round((1 - p.preco / p.precoDe) * 100) : 0;
    const img = p.imagem ? foto(p) : svg(p.categoria);
    return (
      '<article class="card" id="' + esc(p.id) + '" style="animation-delay:' + Math.min(i, 8) * 60 + 'ms">' +
        '<div class="card-img cantos">' +
          (p.selo && SELOS[p.selo] ? '<span class="selo ' + esc(p.selo) + '">' + SELOS[p.selo] + "</span>" : "") +
          (p.provisorio ? '<span class="exemplo" title="Texto aguardando aprovação">RASCUNHO</span>' : "") +
          img +
        "</div>" +
        '<div class="card-corpo">' +
          "<h3>" + esc(p.nome) + "</h3>" +
          (p.specs && p.specs.length ? '<div class="specs">' + p.specs.map((s) => "<span>" + esc(s) + "</span>").join("") + "</div>" : "") +
          (p.veredito ? '<p class="veredito">' + esc(p.veredito) + "</p>" : "") +
          (p.contra ? '<p class="contra"><b>Porém:</b> ' + esc(p.contra) + "</p>" : "") +
          '<div class="preco">' +
            (p.preco
              ? '<b class="mono">' + brl(p.preco) + "</b>" + (desconto ? "<s>" + brl(p.precoDe) + '</s><span class="off">-' + desconto + "%</span>" : "")
              : '<span class="ref">Ver preço na loja</span>') +
            (p.preco && p.precoNota ? '<span class="nota">' + esc(p.precoNota) + " · pode ter mudado</span>" : "") +
          "</div>" +
          (p.cupom ? '<button type="button" class="cupom" data-cupom="' + esc(p.cupom) + '"><span>Cupom</span><code>' + esc(p.cupom) + "</code><span>copiar</span></button>" : "") +
          '<div class="lojas">' +
            lojas.map((x) => {
              const ok = urlOk(x.url);
              return '<a class="loja' + (ok ? "" : " sem-link") + '" ' +
                (ok ? 'href="' + esc(x.url) + '" target="_blank" rel="sponsored noopener"' : 'aria-disabled="true" title="Link ainda não cadastrado"') +
                '><i style="background:' + LOJAS[x.loja].cor + '"></i><span>' + esc(LOJAS[x.loja].nome) +
                (x.nota ? "<small>" + esc(x.nota) + "</small>" : "") + "</span>↗</a>";
            }).join("") +
          "</div>" +
          (urlOk(p.video) ? '<a class="card-video" href="' + esc(p.video) + '" target="_blank" rel="noopener">Ver o teste no vídeo</a>' : "") +
        "</div>" +
      "</article>"
    );
  }

  function desenharCards() {
    const termo = semAcento(estado.busca).trim();
    // Buscando, procura em tudo (não só na aba aberta)
    const lista = PRODUTOS.filter((p) =>
      (termo ? true : noFiltroAba(p, estado.aba)) &&
      (!estado.loja || (p.lojas || []).some((x) => x.loja === estado.loja)) &&
      (!termo || semAcento([p.nome, NOME_CAT[p.categoria], (p.specs || []).join(" "), p.veredito].join(" ")).includes(termo)));
    $("#grade").innerHTML = lista.map(card).join("");
    $("#vazio").hidden = lista.length > 0;
    $("#titulo-aba").textContent = termo ? "Busca: " + estado.busca : NOME_CAT[estado.aba];
  }

  function tudo() { desenharAbas(); desenharLojas(); desenharCards(); salvarUrl(); }

  function trocarAba(passo) {
    const i = abas.indexOf(estado.aba);
    estado.aba = abas[(i + passo + abas.length) % abas.length];
    tudo();
    const atual = document.querySelector('.aba[aria-selected="true"]');
    if (atual) atual.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // Eventos
  $("#abas").addEventListener("click", (e) => {
    const b = e.target.closest("[data-aba]"); if (!b) return;
    estado.aba = b.dataset.aba; estado.busca = ""; $("#busca").value = ""; tudo();
  });
  $("#filtro-lojas").addEventListener("click", (e) => {
    const b = e.target.closest("[data-loja]"); if (!b) return;
    estado.loja = b.dataset.loja; tudo();
  });
  document.querySelectorAll(".tecla").forEach((k, i) => k.addEventListener("click", () => trocarAba(i === 0 ? -1 : 1)));
  $("#busca").value = estado.busca;
  $("#busca").addEventListener("input", (e) => {
    estado.busca = e.target.value; desenharCards(); salvarUrl();
  });
  $("#busca").addEventListener("keydown", (e) => {
    if (e.key === "Enter") document.getElementById("catalogo").scrollIntoView();
  });
  $("#limpar").addEventListener("click", () => {
    estado.loja = ""; estado.busca = ""; $("#busca").value = ""; estado.aba = "todos"; tudo();
  });
  $("#grade").addEventListener("click", (e) => {
    const c = e.target.closest("[data-cupom]");
    if (c) { copiar(c.dataset.cupom); return; }
    if (e.target.closest(".sem-link")) e.preventDefault();
  });
  document.addEventListener("keydown", (e) => {
    const digitando = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === "/" && !digitando) { e.preventDefault(); $("#busca").focus(); return; }
    if (e.key === "Escape" && digitando) { $("#busca").value = ""; estado.busca = ""; desenharCards(); salvarUrl(); $("#busca").blur(); return; }
    if (digitando || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "q" || e.key === "Q") trocarAba(-1);
    if (e.key === "e" || e.key === "E") trocarAba(1);
  });

  let toastT;
  function toast(t) {
    const el = $("#toast"); el.textContent = t; el.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 1800);
  }
  function copiar(t) {
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
      .then(() => toast("Cupom " + t + " copiado"))
      .catch(() => toast("Cupom: " + t));
  }

  // Números do topo sobem de 0 até o total
  function contarAte(el, alvo) {
    const t0 = performance.now(), dur = 900;
    (function passo(t) {
      const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(alvo * ease);
      if (k < 1) requestAnimationFrame(passo);
    })(t0);
  }
  contarAte($("#n-produtos"), PRODUTOS.length);
  contarAte($("#n-lojas"), lojasUsadas.length);
  if (temSetup) contarAte($("#n-setup"), PRODUTOS.filter((p) => p.noSetup).length);
  else $("#n-setup").parentElement.remove();

  // Fases do "Como eu testo" passam uma a uma quando aparecem na tela
  const fases = document.querySelectorAll("[data-fase]");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((ents) => {
      if (!ents.some((x) => x.isIntersecting)) return;
      fases.forEach((f, i) => setTimeout(() => f.classList.add("ok"), 350 + i * 650));
      io.disconnect();
    }, { threshold: 0.5 });
    io.observe(document.querySelector(".fases"));
  } else fases.forEach((f) => f.classList.add("ok"));

  // Cupons: status calculado pela data de hoje (horário local)
  function diaLocal(d) { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }
  function diasEntre(a, b) { return Math.round((Date.parse(b + "T12:00:00") - Date.parse(a + "T12:00:00")) / 864e5); }
  const hoje = diaLocal(Date.now());
  const dataBr = (d) => d ? d.slice(8, 10) + "/" + d.slice(5, 7) : "";
  function desenharCupons() {
    const lista = cuponsAtivos.slice().sort((a, b) => (a.validoAte || "9999").localeCompare(b.validoAte || "9999"));
    $("#lista-cupons").innerHTML = lista.map((c, i) => {
      const futuro = c.inicioMs ? Date.now() < c.inicioMs : c.validoDe && c.validoDe > hoje;
      const resta = c.validoAte ? diasEntre(hoje, c.validoAte) : null;
      const vence = !futuro && resta !== null && resta <= 3;
      const status = futuro ? "Começa em " + dataBr(c.validoDe)
        : resta === null ? "Válido" : resta === 0 ? "Válido · vence hoje" : resta === 1 ? "Válido · vence amanhã" : "Válido até " + dataBr(c.validoAte) + " · " + resta + " dias";
      const regras = [];
      if (c.minimo) regras.push("Mínimo " + brl(c.minimo));
      if (c.limite) regras.push("Desconto até " + brl(c.limite));
      if (c.regras) regras.push(c.regras);
      const hora = (ms) => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      const loja = LOJAS[c.loja] || { nome: c.loja, cor: "#fff" };
      return '<article class="cupom-card' + (vence ? " vence" : "") + (futuro ? " futuro" : "") + '" style="animation-delay:' + Math.min(i, 8) * 60 + 'ms">' +
        '<div class="cupom-esq">' +
          '<div class="cupom-topo"><i style="background:' + loja.cor + '"></i>' + esc(loja.nome) + "</div>" +
          '<div class="cupom-desc">' + esc(c.desconto) + "</div>" +
          '<p class="cupom-onde">' + esc(c.ondeVale) + "</p>" +
          (regras.length ? '<div class="cupom-regras">' + regras.map((r) => "<span>" + esc(r) + "</span>").join("") + "</div>" : "") +
          '<div class="cupom-status"><i></i>' + status + (c.fimMs && !futuro ? " <small>até " + hora(c.fimMs) + " (seu horário)</small>" : "") + (c.conferido ? " <small>testado em " + dataBr(c.conferido) + "</small>" : "") + "</div>" +
          (c.exemplo ? '<span class="exemplo">EXEMPLO</span>' : "") +
        "</div>" +
        '<div class="cupom-dir">' +
          '<code class="cupom-codigo">' + esc(c.codigo) + "</code>" +
          '<button type="button" class="cupom-copiar" data-cupom="' + esc(c.codigo) + '">Copiar</button>' +
          (urlOk(c.link) ? '<a class="cupom-ir" href="' + esc(c.link) + '" target="_blank" rel="sponsored noopener">Ir para a loja ↗</a>' : "") +
        "</div>" +
      "</article>";
    }).join("");
    $("#sem-cupom").hidden = lista.length > 0;
  }
  $("#lista-cupons").addEventListener("click", (e) => { const b = e.target.closest("[data-cupom]"); if (b) copiar(b.dataset.cupom); });
  desenharCupons();

  // Painel "Setup atual" do topo
  const itensSetup = PRODUTOS.filter((p) => p.noSetup);
  if (itensSetup.length) {
    $("#hud-lista").innerHTML = itensSetup.map((p) =>
      '<li><a href="#' + esc(p.id) + '">' + svg(p.categoria) + "<small>" + esc(SINGULAR[p.categoria] || "") + "</small><b>" + esc(p.nome) + "</b></a></li>").join("");
  } else document.querySelector(".hud").remove();
  document.querySelector(".hud-ver") && document.querySelector(".hud-ver").addEventListener("click", (e) => {
    e.preventDefault(); estado.aba = "setup"; estado.busca = ""; estado.loja = ""; $("#busca").value = ""; tudo();
    document.getElementById("catalogo").scrollIntoView();
  });

  tudo();

  // Link direto para um produto: /setup/#id-do-produto abre a aba certa e destaca o card
  function irParaProduto() {
    const id = decodeURIComponent(location.hash.slice(1));
    const p = PRODUTOS.find((x) => x.id === id);
    if (!p) return;
    if (!noFiltroAba(p, estado.aba)) { estado.aba = p.noSetup && estado.aba === "setup" ? "setup" : p.categoria; estado.busca = ""; estado.loja = ""; tudo(); }
    const el = document.getElementById(id);
    if (el) { el.classList.add("alvo"); setTimeout(() => el.scrollIntoView({ block: "center" }), 50); }
  }
  window.addEventListener("hashchange", irParaProduto);
  irParaProduto();
})();
