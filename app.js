(function () {
  "use strict";

  var CHAVE = "biblioteca-virtual.v1";
  var CORES = ["#374001", "#E88006", "#5A1903", "#E86431", "#E94130"];
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
    "agosto", "setembro", "outubro", "novembro", "dezembro"];

  var dados = carregar();
  var busca = "";
  // Ações guardam o id, não o objeto: outra aba pode recarregar `dados`
  // enquanto uma janela está aberta, e o objeto antigo já não estaria na lista.
  var idLivroEditando = null;
  var estrelasForm = 0;
  var ultimaIdeiaNova = null;
  var ideiaEditando = null;
  var capasTentadas = {};
  var vistaAnterior = "";
  var focarEdicao = false;

  var el = {
    principal: document.getElementById("principal"),
    estante: document.getElementById("estante"),
    livro: document.getElementById("livro"),
    ideias: document.getElementById("ideias-todas"),
    busca: document.getElementById("busca"),
    janelaLivro: document.getElementById("janela-livro"),
    formLivro: document.getElementById("form-livro"),
    tituloJanela: document.getElementById("janela-livro-titulo"),
    erroTitulo: document.getElementById("erro-titulo"),
    estrelas: document.getElementById("estrelas-escolha"),
    confirmar: document.getElementById("janela-confirmar"),
    confirmarTexto: document.getElementById("confirmar-texto"),
    arquivo: document.getElementById("arquivo-importar"),
    aviso: document.getElementById("aviso")
  };

  /* ---------- Dados ---------- */

  function carregar() {
    try {
      var bruto = localStorage.getItem(CHAVE);
      if (bruto) {
        var lido = JSON.parse(bruto);
        if (lido && Array.isArray(lido.livros)) return lido;
      }
    } catch (e) { /* armazenamento indisponível ou corrompido: começa vazio */ }
    return { versao: 1, livros: [] };
  }

  function salvar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(dados));
    } catch (e) {
      avisar("Não consegui guardar neste navegador. Exporte uma cópia de segurança.");
    }
  }

  function novoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function acharLivro(id) {
    for (var i = 0; i < dados.livros.length; i++) {
      if (dados.livros[i].id === id) return dados.livros[i];
    }
    return null;
  }

  // Ordem da estante: data em que terminou de ler; sem ela, quando foi cadastrado.
  function dataOrdem(livro) {
    return livro.lido || (livro.criado || "").slice(0, 10);
  }

  function livrosOrdenados() {
    return dados.livros.slice().sort(function (a, b) {
      var da = dataOrdem(a), db = dataOrdem(b);
      if (da !== db) return da < db ? 1 : -1;
      return (a.criado || "") < (b.criado || "") ? 1 : -1;
    });
  }

  function ideiasOrdenadas(livro) {
    return livro.ideias.slice().sort(function (a, b) {
      return a.criada < b.criada ? 1 : -1;
    });
  }

  /* ---------- Texto ---------- */

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Busca sem acentos e sem diferença de maiúsculas: "fe" encontra "Fé".
  function normal(s) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  // Marca o trecho buscado preservando o texto original (com acentos).
  function destacar(texto, termo) {
    texto = String(texto || "");
    if (!termo) return esc(texto);
    var n = normal(texto);
    var saida = "", pos = 0, achado;
    // normalize("NFD") seguido da remoção de diacríticos mantém o comprimento
    // de letras latinas precompostas, então os índices coincidem com o original.
    if (n.length !== texto.length) return esc(texto);
    while ((achado = n.indexOf(termo, pos)) !== -1) {
      saida += esc(texto.slice(pos, achado)) + "<mark>" + esc(texto.slice(achado, achado + termo.length)) + "</mark>";
      pos = achado + termo.length;
    }
    return saida + esc(texto.slice(pos));
  }

  function dataLonga(iso) {
    if (!iso) return "";
    var p = iso.slice(0, 10).split("-");
    if (p.length !== 3) return "";
    return Number(p[2]) + " de " + MESES[Number(p[1]) - 1] + " de " + p[0];
  }

  function hojeLocal() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var dia = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + dia;
  }

  function agoraLocal() {
    var d = new Date();
    return hojeLocal() + "T" + d.toTimeString().slice(0, 8) + "." + String(d.getMilliseconds()).padStart(3, "0");
  }

  function plural(n, um, varios) {
    return n + " " + (n === 1 ? um : varios);
  }

  /* ---------- Capas ---------- */

  function semente(texto) {
    var h = 2166136261;
    for (var i = 0; i < texto.length; i++) {
      h ^= texto.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // Vitral em losangos com as cores da paleta e a inicial do título num medalhão.
  function vitral(livro) {
    var s = semente(livro.id + livro.titulo);
    function proximo() {
      s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0;
      s = Math.imul(s ^ (s >>> 13), 3266489909) >>> 0;
      return (s ^= s >>> 16) / 4294967296;
    }
    var vidros = "";
    for (var lin = -1; lin < 13; lin++) {
      for (var col = -1; col < 5; col++) {
        var cx = col * 25 + (lin % 2 ? 12.5 : 0);
        var cy = lin * 12.5;
        var cor = CORES[Math.floor(proximo() * CORES.length)];
        var op = (0.7 + proximo() * 0.3).toFixed(2);
        vidros += '<path d="M' + cx + " " + (cy - 12.5) + "L" + (cx + 12.5) + " " + cy + "L" + cx + " " + (cy + 12.5) + "L" + (cx - 12.5) + " " + cy +
          'Z" fill="' + cor + '" fill-opacity="' + op + '"/>';
      }
    }
    var inicial = esc((livro.titulo || "?").trim().charAt(0).toUpperCase() || "?");
    // O id do gradiente vai para dentro de url(#…): usa um número derivado,
    // nunca o id do livro, que pode vir de um arquivo importado.
    var g = "v" + semente(String(livro.id)).toString(36);
    return '<svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><radialGradient id="' + g + '" cx="50%" cy="22%" r="75%">' +
      '<stop offset="0" stop-color="#FFE7B0" stop-opacity=".55"/><stop offset=".6" stop-color="#FFE7B0" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="100" height="150" fill="#1A0601"/>' +
      '<g stroke="#1A0601" stroke-width="1.8" stroke-linejoin="round">' + vidros + "</g>" +
      '<rect width="100" height="150" fill="url(#' + g + ')"/>' +
      '<circle cx="50" cy="78" r="21" fill="#1A0601" stroke="#E88006" stroke-width="2.5"/>' +
      '<circle cx="50" cy="78" r="16.5" fill="none" stroke="#F6C25B" stroke-width=".8"/>' +
      '<text x="50" y="86.5" text-anchor="middle" font-family="Cinzel Decorative, Cinzel, serif" font-weight="700" font-size="24" fill="#F6C25B">' + inicial + "</text>" +
      "</svg>";
  }

  function capa(livro, extraClasse) {
    var img = livro.capa
      ? '<img src="' + esc(livro.capa) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
      : "";
    return '<span class="arco' + (extraClasse ? " " + extraClasse : "") + '"><span class="arco-dentro">' + vitral(livro) + img + "</span></span>";
  }

  // A imagem só aparece quando carrega; se falhar, o vitral continua por baixo.
  function prepararImagens(raiz) {
    raiz.querySelectorAll(".arco-dentro img").forEach(function (img) {
      if (img.complete && img.naturalWidth > 1) { img.classList.add("carregada"); return; }
      img.addEventListener("load", function () {
        if (img.naturalWidth > 1) img.classList.add("carregada");
        else img.remove();
      });
      img.addEventListener("error", function () { img.remove(); });
    });
  }

  function buscarJson(url) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    return fetch(url, ctrl ? { signal: ctrl.signal } : {}).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }, function (e) { clearTimeout(timer); throw e; });
  }

  function primeiraCapa(resposta) {
    var docs = (resposta && resposta.docs) || [];
    for (var i = 0; i < docs.length; i++) {
      if (docs[i].cover_i) return docs[i].cover_i;
    }
    return null;
  }

  // Procura a capa no Open Library pelo título (e autor, se houver).
  // Uma falha de rede deixa o livro "pendente" e marcado como tentado: só se
  // tenta de novo quando a internet volta ou na próxima abertura do app, nunca
  // a cada redesenho (cada tecla da busca redesenha).
  // "nenhuma" significa que a busca respondeu sem capa e não se repete.
  function procurarCapa(livro) {
    if (!livro || livro.capaBusca === "manual" || livro.capaBusca === "nenhuma" || capasTentadas[livro.id]) return;
    if (livro.capa && livro.capaBusca !== "pendente") return;
    if (typeof fetch !== "function" || (navigator.onLine === false)) return;
    capasTentadas[livro.id] = true;
    var base = "https://openlibrary.org/search.json?limit=5&fields=cover_i&title=" + encodeURIComponent(livro.titulo);
    var pedido = livro.autor
      ? buscarJson(base + "&author=" + encodeURIComponent(livro.autor)).then(function (r) {
        return primeiraCapa(r) || buscarJson(base).then(primeiraCapa);
      })
      : buscarJson(base).then(primeiraCapa);
    pedido.then(function (idCapa) {
      var atual = acharLivro(livro.id);
      if (!atual || atual.capaBusca === "manual") return;
      // Sem capa nova para o título editado, a capa anterior continua.
      if (idCapa) atual.capa = "https://covers.openlibrary.org/b/id/" + idCapa + "-M.jpg";
      atual.capaBusca = atual.capa ? "encontrada" : "nenhuma";
      salvar();
      desenhar();
    }).catch(function () { /* fica marcado; ver o evento "online" */ });
  }

  /* ---------- Rotas ---------- */

  function rota() {
    var h = location.hash.replace(/^#\/?/, "");
    if (h === "ideias") return { vista: "ideias" };
    var m = h.match(/^livro\/(.+)$/);
    if (m) {
      var id;
      try { id = decodeURIComponent(m[1]); } catch (e) { id = ""; }
      var livro = acharLivro(id);
      if (livro) return { vista: "livro", livro: livro };
    }
    return { vista: "estante" };
  }

  function irPara(hash) {
    if (location.hash === hash) desenhar();
    else location.hash = hash;
  }

  /* ---------- Desenho ---------- */

  function confere(livro, termo) {
    if (!termo) return true;
    var texto = [livro.titulo, livro.autor, (livro.temas || []).join(" ")]
      .concat(livro.ideias.map(function (i) { return i.texto + " " + (i.pagina || ""); }))
      .join(" ");
    return normal(texto).indexOf(termo) !== -1;
  }

  function desenhar() {
    var r = rota();
    var termo = normal(busca.trim());
    var vista = r.vista + (r.livro ? ":" + r.livro.id : "");
    var entrando = vista !== vistaAnterior;
    vistaAnterior = vista;
    [el.estante, el.livro, el.ideias].forEach(function (s) { s.classList.toggle("entrando", entrando); });
    el.principal.dataset.vista = r.vista;
    document.querySelectorAll(".abas a").forEach(function (a) {
      var atual = (a.dataset.aba === "ideias") === (r.vista === "ideias");
      if (atual) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (r.vista === "ideias") {
      desenharTodasIdeias(termo);
      document.title = "Todas as ideias · Biblioteca";
    } else {
      desenharEstante(termo, r.livro);
      if (r.livro) desenharLivro(r.livro, termo);
      else el.livro.innerHTML = "";
      document.title = r.livro ? r.livro.titulo + " · Biblioteca" : "Biblioteca · Tolle, lege";
    }
  }

  function desenharEstante(termo, aberto) {
    var livros = livrosOrdenados().filter(function (l) { return confere(l, termo); });
    if (!dados.livros.length) {
      el.estante.innerHTML =
        '<div class="vazio">' +
        '<div class="vazio-arco">' + capa({ id: "inicio", titulo: "B" }) + "</div>" +
        "<h2>Sua estante espera</h2>" +
        "<p>Guarde aqui cada livro que você leu e as ideias que ele fez nascer em você.</p>" +
        '<button class="botao botao-ouro" type="button" data-acao="novo-livro">✚ Primeiro livro</button>' +
        "</div>";
      return;
    }
    if (!livros.length) {
      el.estante.innerHTML =
        '<div class="vazio"><h2>Nada encontrado</h2><p>Nenhum livro ou ideia contém “' + esc(busca.trim()) + '”.</p>' +
        '<button class="botao botao-sombra" type="button" data-acao="limpar-busca">Limpar busca</button></div>';
      return;
    }
    el.estante.innerHTML = livros.map(function (l, i) {
      var atual = aberto && aberto.id === l.id;
      return '<a class="volume" href="#/livro/' + encodeURIComponent(l.id) + '" style="--i:' + Math.min(i, 12) + '"' +
        (atual ? ' aria-current="true"' : "") + ">" +
        capa(l) +
        '<span class="volume-titulo">' + destacar(l.titulo, termo) + "</span>" +
        (l.autor ? '<span class="volume-autor">' + destacar(l.autor, termo) + "</span>" : "") +
        '<span class="volume-ideias">✦ ' + plural(l.ideias.length, "ideia", "ideias") + "</span>" +
        "</a>";
    }).join("");
    prepararImagens(el.estante);
    livros.forEach(procurarCapa);
  }

  function estrelasHtml(n) {
    if (!n) return "";
    var s = "";
    for (var i = 1; i <= 5; i++) s += i <= n ? "★" : '<span class="apagada">★</span>';
    return '<span class="estrelas" aria-label="' + n + ' de 5 estrelas">' + s + "</span>";
  }

  function ideiaHtml(ideia, i, termo, livroLink) {
    var recem = ultimaIdeiaNova === ideia.id;
    if (ideiaEditando === ideia.id) {
      return '<article class="ideia" style="--i:0" data-ideia="' + esc(ideia.id) + '">' +
        '<form class="ideia-edicao" data-form="editar-ideia">' +
        '<label class="sr" for="editar-texto">Texto da ideia</label>' +
        '<textarea id="editar-texto" name="texto" required>' + esc(ideia.texto) + "</textarea>" +
        '<label class="sr" for="editar-pagina">Página ou citação</label>' +
        '<input id="editar-pagina" name="pagina" placeholder="Página ou citação (opcional)" value="' + esc(ideia.pagina || "") + '">' +
        '<div class="janela-botoes">' +
        '<button class="botao botao-sombra" type="button" data-acao="cancelar-ideia">Cancelar</button>' +
        '<button class="botao botao-ouro" type="submit">Guardar</button>' +
        "</div></form></article>";
    }
    return '<article class="ideia' + (recem ? " recem" : "") + '" style="--i:' + Math.min(i, 10) + '" data-ideia="' + esc(ideia.id) + '">' +
      '<p class="ideia-texto">' + destacar(ideia.texto, termo) + "</p>" +
      (ideia.pagina ? '<p class="ideia-cita">' + destacar(ideia.pagina, termo) + "</p>" : "") +
      '<div class="ideia-rodape">' +
      "<span>" + dataLonga(ideia.criada) +
      (livroLink ? ' · <a href="#/livro/' + encodeURIComponent(livroLink.id) + '">' + destacar(livroLink.titulo, termo) + "</a>" : "") +
      "</span>" +
      (livroLink ? "" :
        '<span class="ideia-acoes">' +
        '<button class="botao-texto" type="button" data-acao="editar-ideia">Editar</button>' +
        '<button class="botao-texto perigo" type="button" data-acao="excluir-ideia">Excluir</button>' +
        "</span>") +
      "</div></article>";
  }

  function desenharLivro(livro, termo) {
    var meta = [];
    if (livro.lido) meta.push("Lido em " + dataLonga(livro.lido));
    var estrelas = estrelasHtml(livro.estrelas);
    var ideias = ideiasOrdenadas(livro);
    var rascunho = lerRascunho(livro.id);
    el.livro.dataset.livro = livro.id;
    el.livro.innerHTML =
      '<button class="botao-texto voltar" type="button" data-acao="voltar">← Estante</button>' +
      '<div class="livro-topo">' + capa(livro) +
      "<div>" +
      "<h1>" + esc(livro.titulo) + "</h1>" +
      (livro.autor ? '<p class="livro-autor">' + esc(livro.autor) + "</p>" : "") +
      (meta.length || estrelas ? '<p class="livro-meta">' + meta.join("") + (meta.length && estrelas ? '<span class="separador"> · </span>' : "") + estrelas + "</p>" : "") +
      ((livro.temas || []).length ? '<div class="temas">' + livro.temas.map(function (t) {
        return '<span class="tema">' + esc(t) + "</span>";
      }).join("") + "</div>" : "") +
      '<div class="livro-botoes">' +
      '<button class="botao-texto" type="button" data-acao="editar-livro">Editar livro</button>' +
      '<button class="botao-texto perigo" type="button" data-acao="excluir-livro">Excluir livro</button>' +
      "</div></div></div>" +
      '<h2 class="livro-secao">Ideias · ' + livro.ideias.length + "</h2>" +
      '<div class="ornamento" aria-hidden="true"></div>' +
      '<form class="nova-ideia" data-form="nova-ideia">' +
      '<label class="sr" for="nova-ideia-texto">Nova ideia</label>' +
      '<textarea id="nova-ideia-texto" name="texto" placeholder="O que este livro fez nascer em você?"></textarea>' +
      '<div class="nova-ideia-rodape">' +
      '<label class="sr" for="nova-ideia-pagina">Página ou citação</label>' +
      '<input id="nova-ideia-pagina" name="pagina" placeholder="Página ou citação (opcional)">' +
      '<button class="botao botao-ouro" type="submit">Guardar ideia</button>' +
      "</div></form>" +
      (ideias.length
        ? '<div class="lista-ideias">' + ideias.map(function (idea, i) { return ideiaHtml(idea, i, termo); }).join("") + "</div>"
        : '<p class="ideias-vazio">Ainda sem ideias. A primeira linha é sempre a mais difícil.</p>');
    prepararImagens(el.livro);
    ultimaIdeiaNova = null;
    if (rascunho) restaurarRascunho(rascunho);
    var edicao = el.livro.querySelector("#editar-texto");
    if (edicao && focarEdicao) edicao.focus();
    focarEdicao = false;
  }

  // Redesenhar a página do livro (capa que chegou, busca digitada) não pode
  // apagar o que a pessoa está escrevendo: guarda e devolve campos e cursor.
  function lerRascunho(idLivro) {
    if (el.livro.dataset.livro !== idLivro) return null;
    var campos = {};
    el.livro.querySelectorAll("textarea[id], input[id]").forEach(function (c) { campos[c.id] = c.value; });
    var ativo = document.activeElement;
    var foco = ativo && el.livro.contains(ativo) && ativo.id ? ativo.id : "";
    var edicao = el.livro.querySelector(".ideia-edicao");
    return {
      campos: campos,
      editando: edicao ? edicao.closest("[data-ideia]").dataset.ideia : null,
      foco: foco,
      inicio: foco && "selectionStart" in ativo ? ativo.selectionStart : null,
      fim: foco && "selectionEnd" in ativo ? ativo.selectionEnd : null
    };
  }

  function restaurarRascunho(r) {
    Object.keys(r.campos).forEach(function (id) {
      if (id.indexOf("editar-") === 0 && r.editando !== ideiaEditando) return;
      var c = document.getElementById(id);
      if (c && el.livro.contains(c)) c.value = r.campos[id];
    });
    var f = r.foco && document.getElementById(r.foco);
    if (f && el.livro.contains(f)) {
      f.focus({ preventScroll: true });
      if (r.inicio != null) try { f.setSelectionRange(r.inicio, r.fim); } catch (e) { /* campo sem seleção */ }
    }
  }

  function desenharTodasIdeias(termo) {
    var todas = [];
    dados.livros.forEach(function (l) {
      l.ideias.forEach(function (i) {
        if (!termo || normal(i.texto + " " + (i.pagina || "") + " " + l.titulo + " " + (l.autor || "")).indexOf(termo) !== -1) {
          todas.push({ ideia: i, livro: l });
        }
      });
    });
    todas.sort(function (a, b) { return a.ideia.criada < b.ideia.criada ? 1 : -1; });
    var total = dados.livros.reduce(function (n, l) { return n + l.ideias.length; }, 0);
    var cabeca = '<div class="cabeca"><h2>Todas as ideias</h2><p>' +
      (termo ? plural(todas.length, "ideia encontrada", "ideias encontradas") : plural(total, "ideia guardada", "ideias guardadas")) +
      "</p></div><div class=\"ornamento\" aria-hidden=\"true\"></div>";
    if (!todas.length) {
      el.ideias.innerHTML = cabeca + '<p class="ideias-vazio">' +
        (termo ? "Nenhuma ideia contém “" + esc(busca.trim()) + "”." : "Nenhuma ideia ainda. Abra um livro na estante e escreva a primeira.") +
        "</p>";
      return;
    }
    el.ideias.innerHTML = cabeca + '<div class="lista-ideias">' + todas.map(function (x, i) {
      return ideiaHtml(x.ideia, i, termo, x.livro);
    }).join("") + "</div>";
  }

  /* ---------- Aviso ---------- */

  var avisoTimer;
  function avisar(texto) {
    el.aviso.textContent = texto;
    el.aviso.classList.add("visivel");
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(function () { el.aviso.classList.remove("visivel"); }, 3200);
  }

  /* ---------- Confirmação ---------- */

  function confirmar(texto) {
    return new Promise(function (resolve) {
      el.confirmarTexto.textContent = texto;
      el.confirmar.returnValue = "";
      el.confirmar.addEventListener("close", function fechou() {
        el.confirmar.removeEventListener("close", fechou);
        resolve(el.confirmar.returnValue === "sim");
      });
      el.confirmar.showModal();
    });
  }

  /* ---------- Formulário de livro ---------- */

  function desenharEstrelasForm() {
    var h = "";
    for (var i = 1; i <= 5; i++) {
      h += '<button type="button" data-estrela="' + i + '" aria-label="' + plural(i, "estrela", "estrelas") + '"' +
        ' aria-pressed="' + (i <= estrelasForm) + '"' + (i <= estrelasForm ? ' class="acesa"' : "") + ">★</button>";
    }
    el.estrelas.innerHTML = h;
  }

  function abrirFormLivro(livro) {
    idLivroEditando = livro ? livro.id : null;
    var f = el.formLivro;
    f.reset();
    f.titulo.removeAttribute("aria-invalid");
    el.erroTitulo.hidden = true;
    el.tituloJanela.textContent = livro ? "Editar livro" : "Novo livro";
    f.querySelector('[type="submit"]').textContent = livro ? "Guardar" : "Guardar na estante";
    if (livro) {
      f.titulo.value = livro.titulo;
      f.autor.value = livro.autor || "";
      f.lido.value = livro.lido || "";
      f.temas.value = (livro.temas || []).join(", ");
      f.capa.value = livro.capaBusca === "manual" ? livro.capa : "";
    } else {
      f.lido.value = hojeLocal();
    }
    estrelasForm = livro ? livro.estrelas || 0 : 0;
    desenharEstrelasForm();
    el.janelaLivro.showModal();
    f.titulo.focus();
  }

  function guardarLivro() {
    var f = el.formLivro;
    var titulo = f.titulo.value.trim();
    if (!titulo) {
      f.titulo.setAttribute("aria-invalid", "true");
      el.erroTitulo.hidden = false;
      f.titulo.focus();
      return;
    }
    var autor = f.autor.value.trim();
    var capaManual = f.capa.value.trim();
    var temas = f.temas.value.split(",").map(function (t) { return t.trim(); }).filter(Boolean);
    var editando = idLivroEditando !== null;
    var livro = editando ? acharLivro(idLivroEditando) : null;
    if (editando && !livro) {
      el.janelaLivro.close();
      idLivroEditando = null;
      avisar("Este livro foi excluído em outra aba.");
      irPara("#/");
      return;
    }
    if (!livro) {
      livro = { id: novoId(), criado: agoraLocal(), ideias: [] };
      dados.livros.push(livro);
    }
    var mudouBusca = livro.titulo !== titulo || (livro.autor || "") !== autor;
    livro.titulo = titulo;
    livro.autor = autor;
    livro.lido = f.lido.value || "";
    livro.estrelas = estrelasForm;
    livro.temas = temas;
    if (/^https?:\/\//i.test(capaManual)) {
      livro.capa = capaManual;
      livro.capaBusca = "manual";
    } else if (livro.capaBusca === "manual") {
      livro.capa = "";
      livro.capaBusca = "pendente";
      delete capasTentadas[livro.id];
    } else if (mudouBusca) {
      livro.capaBusca = "pendente";
      delete capasTentadas[livro.id];
    }
    salvar();
    el.janelaLivro.close();
    avisar(editando ? "Livro atualizado." : "Livro guardado na estante.");
    idLivroEditando = null;
    irPara("#/livro/" + encodeURIComponent(livro.id));
    procurarCapa(livro);
  }

  /* ---------- Cópia de segurança ---------- */

  function exportar() {
    var conteudo = JSON.stringify({
      tipo: "biblioteca-virtual",
      versao: 1,
      exportado: new Date().toISOString(),
      livros: dados.livros
    }, null, 2);
    var url = URL.createObjectURL(new Blob([conteudo], { type: "application/json" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "biblioteca-" + hojeLocal() + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    avisar("Cópia exportada: " + plural(dados.livros.length, "livro", "livros") + ".");
  }

  function livroValido(l) {
    return l && typeof l.id === "string" && typeof l.titulo === "string" && l.titulo.trim() && Array.isArray(l.ideias) &&
      l.ideias.every(function (i) { return i && typeof i.id === "string" && typeof i.texto === "string" && typeof i.criada === "string"; });
  }

  // Importar junta a cópia ao que já existe, sem perder nada escrito em nenhum
  // aparelho: livros novos são acrescentados; num livro que já existe, os dados
  // do livro vêm da cópia e as ideias se somam pelo id (a mesma ideia nos dois
  // fica com a versão editada por último). Por isso uma ideia excluída só neste
  // aparelho volta se ainda estiver na cópia.
  function versao(ideia) {
    return ideia.editada || ideia.criada || "";
  }

  function importar(texto) {
    var lido;
    try { lido = JSON.parse(texto); } catch (e) { lido = null; }
    if (!lido || lido.tipo !== "biblioteca-virtual" || !Array.isArray(lido.livros) || !lido.livros.every(livroValido)) {
      avisar("Este arquivo não é uma cópia da biblioteca. Nada foi alterado.");
      return;
    }
    var novos = 0, trocados = 0;
    lido.livros.forEach(function (l) {
      var copia = {
        id: l.id,
        titulo: l.titulo.trim(),
        autor: typeof l.autor === "string" ? l.autor : "",
        lido: typeof l.lido === "string" ? l.lido : "",
        estrelas: Math.max(0, Math.min(5, Number(l.estrelas) || 0)),
        temas: Array.isArray(l.temas) ? l.temas.filter(function (t) { return typeof t === "string"; }) : [],
        capa: typeof l.capa === "string" && /^https?:\/\//i.test(l.capa) ? l.capa : "",
        capaBusca: typeof l.capaBusca === "string" && (l.capaBusca !== "manual" || /^https?:\/\//i.test(l.capa || "")) ? l.capaBusca : "pendente",
        criado: typeof l.criado === "string" ? l.criado : agoraLocal(),
        ideias: l.ideias.map(function (i) {
          var ideia = { id: i.id, texto: i.texto, pagina: typeof i.pagina === "string" ? i.pagina : "", criada: i.criada };
          if (typeof i.editada === "string") ideia.editada = i.editada;
          return ideia;
        })
      };
      var existe = acharLivro(l.id);
      if (existe) {
        existe.ideias.forEach(function (local) {
          var daCopia = null;
          copia.ideias.forEach(function (i, n) { if (i.id === local.id) daCopia = n; });
          if (daCopia === null) copia.ideias.push(local);
          else if (versao(local) > versao(copia.ideias[daCopia])) copia.ideias[daCopia] = local;
        });
        dados.livros[dados.livros.indexOf(existe)] = copia;
        trocados++;
      }
      else { dados.livros.push(copia); novos++; }
    });
    salvar();
    desenhar();
    avisar("Cópia importada: " + plural(novos, "livro novo", "livros novos") + (trocados ? ", " + plural(trocados, "atualizado", "atualizados") : "") + ".");
  }

  /* ---------- Eventos ---------- */

  document.addEventListener("click", function (e) {
    var estrela = e.target.closest("[data-estrela]");
    if (estrela) {
      var n = Number(estrela.dataset.estrela);
      estrelasForm = estrelasForm === n ? 0 : n;
      desenharEstrelasForm();
      return;
    }
    var alvo = e.target.closest("[data-acao]");
    if (!alvo) return;
    var acao = alvo.dataset.acao;
    var r = rota();
    var menu = alvo.closest("details");
    if (menu) menu.open = false;

    if (acao === "novo-livro") abrirFormLivro(null);
    else if (acao === "fechar-janela") el.janelaLivro.close();
    else if (acao === "voltar") irPara("#/");
    else if (acao === "limpar-busca") { el.busca.value = ""; busca = ""; desenhar(); el.busca.focus(); }
    else if (acao === "exportar") exportar();
    else if (acao === "importar") el.arquivo.click();
    else if (acao === "editar-livro" && r.livro) abrirFormLivro(r.livro);
    else if (acao === "excluir-livro" && r.livro) {
      var idLivro = r.livro.id;
      confirmar("Excluir “" + r.livro.titulo + "” e " + plural(r.livro.ideias.length, "ideia", "ideias") + "? Isso não pode ser desfeito.").then(function (sim) {
        if (!sim) return;
        dados.livros = dados.livros.filter(function (l) { return l.id !== idLivro; });
        salvar();
        avisar("Livro excluído.");
        irPara("#/");
      });
    } else if (acao === "editar-ideia" && r.livro) {
      ideiaEditando = alvo.closest("[data-ideia]").dataset.ideia;
      focarEdicao = true;
      desenhar();
    } else if (acao === "cancelar-ideia") {
      ideiaEditando = null;
      desenhar();
    } else if (acao === "excluir-ideia" && r.livro) {
      var idLivroI = r.livro.id;
      var idIdeia = alvo.closest("[data-ideia]").dataset.ideia;
      confirmar("Excluir esta ideia? Isso não pode ser desfeito.").then(function (sim) {
        if (!sim) return;
        var livroI = acharLivro(idLivroI);
        if (!livroI) return;
        livroI.ideias = livroI.ideias.filter(function (i) { return i.id !== idIdeia; });
        salvar();
        avisar("Ideia excluída.");
        desenhar();
      });
    }
  });

  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (form === el.formLivro) {
      e.preventDefault();
      guardarLivro();
      return;
    }
    var r = rota();
    if (!r.livro) return;
    if (form.dataset.form === "nova-ideia") {
      e.preventDefault();
      var texto = form.texto.value.trim();
      if (!texto) { form.texto.focus(); avisar("Escreva a ideia antes de guardar."); return; }
      var ideia = { id: novoId(), texto: texto, pagina: form.pagina.value.trim(), criada: agoraLocal() };
      r.livro.ideias.push(ideia);
      ultimaIdeiaNova = ideia.id;
      form.reset();
      salvar();
      desenhar();
      avisar("Ideia guardada.");
    } else if (form.dataset.form === "editar-ideia") {
      e.preventDefault();
      var novoTexto = form.texto.value.trim();
      if (!novoTexto) { form.texto.focus(); return; }
      var alvo = null;
      r.livro.ideias.forEach(function (i) { if (i.id === ideiaEditando) alvo = i; });
      if (alvo) {
        alvo.texto = novoTexto;
        alvo.pagina = form.pagina.value.trim();
        alvo.editada = agoraLocal();
        salvar();
        avisar("Ideia atualizada.");
      }
      ideiaEditando = null;
      desenhar();
    }
  });

  // Ctrl+Enter (ou Cmd+Enter) guarda a ideia sem tirar as mãos do teclado.
  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target.matches(".nova-ideia textarea, .ideia-edicao textarea")) {
      e.preventDefault();
      e.target.form.requestSubmit();
    }
  });

  el.formLivro.titulo.addEventListener("input", function () {
    if (this.value.trim()) { this.removeAttribute("aria-invalid"); el.erroTitulo.hidden = true; }
  });

  el.busca.addEventListener("input", function () {
    busca = this.value;
    desenhar();
  });

  el.arquivo.addEventListener("change", function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var leitor = new FileReader();
    leitor.onload = function () { importar(String(leitor.result)); };
    leitor.onerror = function () { avisar("Não consegui ler o arquivo."); };
    leitor.readAsText(f);
    this.value = "";
  });

  document.addEventListener("click", function (e) {
    document.querySelectorAll("details.menu[open]").forEach(function (d) {
      if (!d.contains(e.target)) d.open = false;
    });
  });

  // No celular só uma vista aparece por vez: ao abrir algo, começa do topo;
  // ao voltar à estante, reencontra o livro de onde se saiu.
  var ultimoLivroAberto = null;
  window.addEventListener("hashchange", function () {
    ideiaEditando = null;
    desenhar();
    var r = rota();
    if (!window.matchMedia("(max-width: 899.98px)").matches) {
      if (r.vista === "ideias") window.scrollTo(0, 0);
    } else if (r.vista === "estante" && ultimoLivroAberto) {
      var volume = el.estante.querySelector('[href="#/livro/' + encodeURIComponent(ultimoLivroAberto) + '"]');
      if (volume) volume.scrollIntoView({ block: "center" });
      else window.scrollTo(0, 0);
    } else {
      window.scrollTo(0, 0);
    }
    ultimoLivroAberto = r.livro ? r.livro.id : ultimoLivroAberto;
  });

  window.addEventListener("online", function () {
    capasTentadas = {};
    desenhar();
  });

  // Outra aba alterou a biblioteca: recarrega para não sobrescrever o que ela guardou.
  window.addEventListener("storage", function (e) {
    if (e.key === CHAVE) { dados = carregar(); desenhar(); }
  });

  desenhar();
})();
