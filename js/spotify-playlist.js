// ============================================================
//  TOM LOUVORES — a playlist "Louvores INVB" no Spotify
//  Só na spotify.html. Carregue DEPOIS do config.js, do
//  spotify-faixas.js e do spotify-conta.js.
//
//  O que faz:
//    1. entra na conta do Spotify de quem está usando (spotify-conta.js:
//       login oficial com PKCE, sem senha aqui, sem segredo no site);
//    2. junta os louvores de todos os cultos cadastrados (Supabase),
//       medley separado música por música, sem repetir;
//    3. para cada um usa, nesta ordem: o link do Spotify gravado nas
//       observações da música (o campo "Link do Spotify" da edição),
//       a gravação já conferida (spotify-faixas.js), a escolha feita
//       nesta página. Louvor sem nada disso é procurado na hora pelo
//       nome e cantor e fica numa lista para a pessoa aprovar;
//    4. "Gravar os links nas músicas": põe o link da gravação
//       conferida nas observações de cada música do repertório que
//       ainda não tem (precisa do login da equipe no site). Assim o
//       modal da música mostra a faixa e o botão "+ Playlist";
//    5. cria ou atualiza a playlist "Louvores INVB" na conta com
//       exatamente essas faixas, as mais tocadas primeiro.
//
//  API do Spotify de fevereiro de 2026 (POST /me/playlists,
//  /playlists/{id}/items). As escolhas feitas aqui ficam no aparelho.
// ============================================================
(() => {
  "use strict";
  if (typeof tlSpotify === "undefined") return;
  const S = tlSpotify;

  const NOME_PLAYLIST = S.NOME_PLAYLIST;
  const CHAVE_EXTRAS = "tl_spotify_extras_v1";     // { nomeNormalizado: {uri,faixa,artista} | {uri:null} }
  const ADMIN_SESSION_KEY = "tl_supabase_admin_session_v1";   // o mesmo do app.js (sessionStorage)

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };
  const partesDe = nome => String(nome || "").split(" / ").map(p => p.trim()).filter(Boolean);
  const linksSpotifyDe = obs => (String(obs || "").replace(/\[cifra\]https?:\/\/[^\s]+/gi, "").match(/https?:\/\/[^\s]+/gi) || []).filter(S.ehLinkSpotify);

  // ── o login da equipe no site (para gravar nas músicas) ─────
  async function tokenAdmin() {
    let s = null;
    try { s = JSON.parse(sessionStorage.getItem(ADMIN_SESSION_KEY) || "null"); } catch { /* ok */ }
    if (!s || !s.access_token) return null;
    if (s.expires_at * 1000 > Date.now() + 10000) return s.access_token;
    if (!s.refresh_token) return null;
    try {
      const r = await fetch(`${CONFIG.SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST", headers: { apikey: CONFIG.SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: s.refresh_token }),
      });
      if (!r.ok) return null;
      const n = await r.json();
      const novo = { access_token: n.access_token, refresh_token: n.refresh_token, expires_at: n.expires_at || Math.floor(Date.now() / 1000) + n.expires_in };
      sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(novo));
      return novo.access_token;
    } catch { return null; }
  }
  async function gravarObsNaMusica(id, obs) {
    const tk = await tokenAdmin();
    if (!tk) throw new Error("Entre no site (Cultos → Entrar) e volte aqui para gravar nas músicas.");
    const r = await fetch(`${CONFIG.SUPABASE_URL}/rest/v1/${CONFIG.TABLE_NAME}?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { apikey: CONFIG.SUPABASE_KEY, Authorization: "Bearer " + tk, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ observacoes: obs }),
    });
    if (!r.ok) throw new Error(await r.text());
  }

  // ── gravações conferidas (spotify-faixas.js) ────────────────
  const mapa = {};        // nome normalizado → { uri, faixa, artista, nome }
  Object.entries(SPOTIFY_FAIXAS).forEach(([nome, f]) => { mapa[norm(nome)] = { ...f, nome }; });
  Object.entries(SPOTIFY_APELIDOS).forEach(([ap, alvo]) => { if (mapa[norm(alvo)]) mapa[norm(ap)] = mapa[norm(alvo)]; });
  const fora = {};
  Object.entries(SPOTIFY_FORA).forEach(([nome, motivo]) => { fora[norm(nome)] = motivo; });
  const conferidaPorUri = {};
  Object.values(mapa).forEach(f => { conferidaPorUri[f.uri] = f; });

  // ── os louvores dos cultos e as músicas do repertório ──────
  let musicas = [];       // [{ id, nome, observacoes }]
  let louvores = [];      // [{ nome, vezes, ultimo, artista, musicaId, uriObs }]
  let classificados = { prontos: [], novos: [], fora: [] };

  async function carregarTudo() {
    const cab = { apikey: CONFIG.SUPABASE_KEY, Authorization: "Bearer " + CONFIG.SUPABASE_KEY };
    const [cultos, cifras, mus] = await Promise.all([
      fetch(`${CONFIG.SUPABASE_URL}/rest/v1/cultos?select=data,louvores&cancelado=is.false`, { headers: cab }).then(r => r.json()),
      fetch(`${CONFIG.SUPABASE_URL}/rest/v1/cifras?select=title,artist`, { headers: cab }).then(r => r.json()).catch(() => []),
      fetch(`${CONFIG.SUPABASE_URL}/rest/v1/${CONFIG.TABLE_NAME}?select=id,nome,observacoes&excluida_em=is.null&order=nome`, { headers: cab }).then(r => r.json()),
    ]);
    musicas = Array.isArray(mus) ? mus : [];
    const musicaPorId = {};
    musicas.forEach(m => { musicaPorId[String(m.id)] = m; });
    const artista = {};
    (Array.isArray(cifras) ? cifras : []).forEach(c => { if (c.title) artista[norm(c.title)] = c.artist || ""; });

    const contagem = new Map();   // chave → { nome, vezes, ultimo, musicaId, uriObs }
    (Array.isArray(cultos) ? cultos : []).forEach(c => {
      const lv = c.louvores && typeof c.louvores === "object" ? c.louvores : {};
      const itens = Array.isArray(lv.itens) ? lv.itens : (Array.isArray(lv) ? lv : []);
      itens.forEach(l => {
        const nome = String((l && l.nome) || "").trim();
        if (!nome) return;
        const partes = partesDe(nome);
        const m = l.musica_id ? musicaPorId[String(l.musica_id)] : null;
        //  os links do Spotify da música, parte a parte (quando a conta bate)
        const uris = m ? linksSpotifyDe(m.observacoes).map(S.uriDeLink).filter(Boolean) : [];
        partes.forEach((parte, i) => {
          const k = norm(parte);
          const atual = contagem.get(k) || { nome: parte, vezes: 0, ultimo: "", musicaId: null, uriObs: null };
          atual.vezes++;
          if ((c.data || "") > atual.ultimo) atual.ultimo = c.data || "";
          if (m && !atual.musicaId) atual.musicaId = m.id;
          const uriParte = uris.length === partes.length ? uris[i] : (partes.length === 1 ? uris[0] : null);
          if (uriParte && !atual.uriObs) atual.uriObs = uriParte;
          contagem.set(k, atual);
        });
      });
    });
    louvores = [...contagem.values()]
      .map(x => ({ ...x, artista: artista[norm(x.nome)] || "" }))
      .sort((a, b) => b.vezes - a.vezes || b.ultimo.localeCompare(a.ultimo));
  }

  // ── de louvor para faixa ────────────────────────────────────
  function classificar() {
    const extras = ler(CHAVE_EXTRAS, {}) || {};
    const prontos = [], novos = [], foraLista = [];
    const vistos = new Set();
    const pronto = (l, uri, dados, origem) => {
      if (vistos.has(uri)) return;
      vistos.add(uri);
      prontos.push({ ...l, uri, faixa: dados.faixa || "", artista: dados.artista || l.artista || "", origem });
    };
    louvores.forEach(l => {
      const k = norm(l.nome);
      if (l.uriObs) { pronto(l, l.uriObs, conferidaPorUri[l.uriObs] || {}, "música"); return; }
      const f = mapa[k];
      if (f) { pronto(l, f.uri, f, "conferida"); return; }
      if (fora[k]) { foraLista.push({ ...l, motivo: fora[k] }); return; }
      const ex = extras[k];
      if (ex && ex.uri) { pronto(l, ex.uri, ex, "escolhida"); return; }
      if (ex && ex.uri === null) { foraLista.push({ ...l, motivo: "você deixou de fora" }); return; }
      novos.push(l);
    });
    classificados = { prontos, novos, fora: foraLista };
  }

  // ── gravar os links nas músicas do repertório ──────────────
  //  Músicas cujas partes têm gravação conferida e cujas observações
  //  ainda não trazem link nenhum do Spotify: [{ m, novaObs, quantos }]
  function musicasSemLink() {
    const lista = [];
    musicas.forEach(m => {
      if (linksSpotifyDe(m.observacoes).length) return;    // já tem link: a equipe decidiu, não mexe
      const partes = partesDe(m.nome);
      const links = partes.map(p => mapa[norm(p)]).filter(Boolean).map(f => S.linkDeUri(f.uri));
      if (!links.length) return;
      //  medley: só grava se todas as partes tiverem gravação, para a
      //  conta bater parte a parte no modal
      if (partes.length > 1 && links.length !== partes.length) return;
      const obs = String(m.observacoes || "").trim();
      lista.push({ m, novaObs: [obs, ...links].filter(Boolean).join("\n"), quantos: links.length });
    });
    return lista;
  }

  async function pintarGravar() {
    const cx = $("spGravar");
    if (!cx) return;
    const pend = musicasSemLink();
    const comLink = musicas.filter(m => linksSpotifyDe(m.observacoes).length).length;
    if (!pend.length) {
      cx.innerHTML = `<p class="sp-txt">Todas as músicas com gravação conferida já têm o link do Spotify (<b>${comLink}</b> música${comLink === 1 ? "" : "s"} com link).</p>`;
      return;
    }
    const admin = !!(await tokenAdmin());
    cx.innerHTML = `<p class="sp-txt"><b>${pend.length}</b> música${pend.length === 1 ? "" : "s"} do repertório ${pend.length === 1 ? "tem" : "têm"} gravação conferida mas ainda não ${pend.length === 1 ? "traz" : "trazem"} o link do Spotify nas observações. Com o link, o modal da música mostra a faixa e o botão "+ Playlist".</p>
      ${admin
        ? `<button type="button" class="btn-add sp-btn" id="spGravarBtn">Gravar os links em ${pend.length} música${pend.length === 1 ? "" : "s"}</button>`
        : `<p class="sp-txt sp-dim">Para gravar, entre no site com o login da equipe (Cultos → Entrar) e abra esta página de novo pelo menu.</p>`}
      <details class="sp-det"><summary>Ver quais</summary><ul class="sp-lista">${pend.map(p => `<li><b>${esc(p.m.nome)}</b></li>`).join("")}</ul></details>
      <div id="spGravarRes"></div>`;
    $("spGravarBtn")?.addEventListener("click", async () => {
      const b = $("spGravarBtn"); b.disabled = true;
      let ok = 0, erro = "";
      for (const p of pend) {
        b.textContent = `Gravando ${ok + 1} de ${pend.length}…`;
        try { await gravarObsNaMusica(p.m.id, p.novaObs); p.m.observacoes = p.novaObs; ok++; }
        catch (e) { erro = e.message; break; }
      }
      $("spGravarRes").innerHTML = `<p class="sp-txt">${ok} música${ok === 1 ? "" : "s"} com o link gravado${erro ? `. Parou em um erro: <span class="sp-erro">${esc(erro)}</span>` : " ✓"}</p>`;
      if (!erro) { await carregarTudo(); classificar(); pintarListas(); pintarGravar(); }
      else b.disabled = false;
    });
  }

  // ── a playlist ──────────────────────────────────────────────
  async function minhaPlaylist() {
    //  a Louvores INVB já criada; se sumiu, procura pelo nome ou cria outra
    try { const p = await S.api(`/playlists/${S.PLAYLIST_ID}?fields=id,name,external_urls`); if (p && p.id) return p; } catch { /* sumiu */ }
    const me = await S.api("/me");
    let url = "/me/playlists?limit=50";
    while (url) {
      const d = await S.api(url);
      const achada = (d.items || []).find(p => p && p.name === NOME_PLAYLIST && p.owner && p.owner.id === me.id);
      if (achada) return achada;
      url = d.next ? d.next.replace("https://api.spotify.com/v1", "") : null;
    }
    return S.api("/me/playlists", {
      method: "POST",
      body: JSON.stringify({ name: NOME_PLAYLIST, public: true, description: "Louvores cantados nos cultos da Igreja Nova Vida Botafogo · montada pelo Tom Louvores" }),
    });
  }
  async function gravarPlaylist(uris) {
    const p = await minhaPlaylist();
    const blocos = [];
    for (let i = 0; i < uris.length; i += 100) blocos.push(uris.slice(i, i + 100));
    //  o primeiro bloco substitui tudo; os outros entram no fim
    await S.api(`/playlists/${p.id}/items`, { method: "PUT", body: JSON.stringify({ uris: blocos[0] || [] }) });
    for (const b of blocos.slice(1)) await S.api(`/playlists/${p.id}/items`, { method: "POST", body: JSON.stringify({ uris: b }) });
    const data = new Date().toLocaleDateString("pt-BR");
    try {
      await S.api(`/playlists/${p.id}`, { method: "PUT", body: JSON.stringify({ description: `Louvores cantados nos cultos da Igreja Nova Vida Botafogo · ${uris.length} faixas · atualizada em ${data} pelo Tom Louvores` }) });
    } catch { /* a descrição é detalhe */ }
    try { await S.urisNaPlaylist(true); } catch { /* só cache */ }
    return { id: p.id, url: (p.external_urls && p.external_urls.spotify) || `https://open.spotify.com/playlist/${p.id}`, total: uris.length };
  }

  // ── tela ────────────────────────────────────────────────────
  function aviso(texto, tipo) {
    const el = $("spAviso");
    el.textContent = texto || "";
    el.className = "sp-aviso" + (tipo ? " " + tipo : "");
    el.hidden = !texto;
  }

  async function pintarConta() {
    const cx = $("spConta");
    const entrarHtml = txt => `<p class="sp-txt">${txt}</p><button type="button" class="btn-add sp-btn" id="spEntrar">Entrar no Spotify</button>`;
    const tk = await S.token();
    if (!tk) {
      cx.innerHTML = entrarHtml("Para criar a playlist na sua conta, entre no Spotify. O login é na página do próprio Spotify; este site não vê a sua senha.");
      $("spEntrar").addEventListener("click", () => S.entrar());
      return false;
    }
    try {
      const me = await S.api("/me");
      cx.innerHTML = `<p class="sp-txt">Conectado como <b>${esc(me.display_name || me.id)}</b>.</p>
        <button type="button" class="btn-logout sp-btn-sec" id="spSair">Sair da conta</button>`;
      $("spSair").addEventListener("click", () => { S.sair(); location.replace(location.pathname); });
      return true;
    } catch (e) {
      S.sair();
      cx.innerHTML = entrarHtml("A sessão do Spotify venceu. Entre de novo.");
      $("spEntrar").addEventListener("click", () => S.entrar());
      return false;
    }
  }

  function pintarListas() {
    const { prontos, novos, fora: f } = classificados;
    $("spResumo").innerHTML =
      `<span class="sp-num">${prontos.length}</span> faixas prontas` +
      (novos.length ? ` · <span class="sp-num sp-novo">${novos.length}</span> louvor${novos.length > 1 ? "es" : ""} novo${novos.length > 1 ? "s" : ""} para aprovar` : "") +
      (f.length ? ` · ${f.length} fora` : "");

    $("spNovos").innerHTML = novos.length ? novos.map((l, i) => `
      <div class="sp-novo-item" data-i="${i}">
        <div class="sp-novo-nome"><b>${esc(l.nome)}</b>${l.artista ? ` <span class="sp-dim">· ${esc(l.artista)}</span>` : ""}
          <span class="sp-dim">· ${l.vezes}× nos cultos</span></div>
        <div class="sp-novo-opcoes" id="spOpc${i}"><button type="button" class="sp-link" data-buscar="${i}">Procurar no Spotify</button></div>
      </div>`).join("") : "";
    $("spNovosBox").hidden = !novos.length;

    $("spProntos").innerHTML = prontos.map((l, i) => `
      <li><span class="sp-ordem">${i + 1}</span><span class="sp-pronto-nome">${esc(l.nome)}</span>
        <span class="sp-dim">${esc(l.artista || "")}${l.faixa && norm(l.faixa) !== norm(l.nome) ? ` · ${esc(l.faixa)}` : ""}</span></li>`).join("");
    $("spFora").innerHTML = f.map(l => `<li><b>${esc(l.nome)}</b> <span class="sp-dim">· ${esc(l.motivo)}</span></li>`).join("");
    $("spForaBox").hidden = !f.length;

    $("spNovos").querySelectorAll("[data-buscar]").forEach(b => b.addEventListener("click", () => buscarNovo(Number(b.dataset.buscar))));
  }

  async function buscarNovo(i) {
    const l = classificados.novos[i];
    const caixa = $("spOpc" + i);
    caixa.innerHTML = `<span class="sp-dim">Procurando…</span>`;
    let opcoes = [];
    try { opcoes = await S.procurar(l.nome, l.artista); } catch (e) { caixa.innerHTML = `<span class="sp-erro">${esc(e.message)}</span>`; return; }
    if (!opcoes.length) {
      caixa.innerHTML = `<span class="sp-dim">Não achei no Spotify.</span> <button type="button" class="sp-link" data-fora="${i}">Deixar de fora</button>`;
    } else {
      caixa.innerHTML = opcoes.map((o, j) => `
        <label class="sp-opcao"><input type="radio" name="sp${i}" value="${j}"${j === 0 ? " checked" : ""}>
          <span><b>${esc(o.faixa)}</b> <span class="sp-dim">· ${esc(o.artista)}${o.album ? " · " + esc(o.album) : ""}</span>
          <a class="sp-link" href="${esc(o.link)}" target="_blank" rel="noopener">ouvir</a></span></label>`).join("") +
        `<div class="sp-novo-acoes"><button type="button" class="btn-add sp-btn-mini" data-usar="${i}">Usar esta</button>
         <button type="button" class="sp-link" data-fora="${i}">Deixar de fora</button></div>`;
      caixa.querySelector("[data-usar]").addEventListener("click", async () => {
        const j = Number(caixa.querySelector(`input[name="sp${i}"]:checked`)?.value || 0);
        const o = opcoes[j];
        //  com login da equipe e música no repertório (só se não for
        //  medley: o link de uma parte só não casa com as outras),
        //  grava o link na própria música; senão fica no aparelho
        const m = l.musicaId ? musicas.find(x => String(x.id) === String(l.musicaId)) : null;
        if (m && partesDe(m.nome).length === 1 && await tokenAdmin()) {
          try {
            const novaObs = [String(m.observacoes || "").trim(), o.link].filter(Boolean).join("\n");
            await gravarObsNaMusica(m.id, novaObs);
            m.observacoes = novaObs;
            await carregarTudo(); classificar(); pintarListas(); pintarGravar();
            return;
          } catch (e) { aviso("Não gravou na música (" + e.message + "); a escolha ficou só neste aparelho.", "erro"); }
        }
        const extras = ler(CHAVE_EXTRAS, {}) || {};
        extras[norm(l.nome)] = { uri: o.uri, faixa: o.faixa, artista: o.artista };
        gravar(CHAVE_EXTRAS, extras);
        classificar(); pintarListas();
      });
    }
    caixa.querySelector("[data-fora]")?.addEventListener("click", () => {
      const extras = ler(CHAVE_EXTRAS, {}) || {};
      extras[norm(l.nome)] = { uri: null };
      gravar(CHAVE_EXTRAS, extras);
      classificar(); pintarListas();
    });
  }

  async function criar() {
    const b = $("spCriar");
    b.disabled = true; b.textContent = "Gravando na sua conta…";
    aviso("");
    try {
      const uris = classificados.prontos.map(p => p.uri);
      const r = await gravarPlaylist(uris);
      $("spResultado").innerHTML = `<p class="sp-txt">Pronto: <b>${NOME_PLAYLIST}</b> está na sua conta com <b>${r.total}</b> faixas.</p>
        <a class="btn-add sp-btn" href="${esc(r.url)}" target="_blank" rel="noopener">Abrir no Spotify</a>`;
      $("spResultado").hidden = false;
    } catch (e) {
      aviso("Não deu: " + e.message, "erro");
    } finally {
      b.disabled = false; b.textContent = "Criar / atualizar a playlist";
    }
  }

  async function iniciar() {
    const q = new URLSearchParams(location.search);
    if (q.get("error")) aviso("O Spotify não autorizou: " + q.get("error"), "erro");
    if (q.get("code")) {
      let voltar = null;
      try { await S.trocarCodigo(q.get("code"), q.get("state")); voltar = S.paraOndeVoltar(); }
      catch (e) { aviso(e.message, "erro"); }
      if (voltar) { location.replace(voltar); return; }
      history.replaceState(null, "", location.pathname);
    }
    const logado = await pintarConta();
    $("spPasso2").hidden = !logado;
    if (!logado) return;
    try {
      await carregarTudo();
    } catch (e) {
      aviso("Não consegui ler os cultos: " + e.message, "erro");
      return;
    }
    classificar();
    pintarListas();
    pintarGravar();
    $("spCriar").addEventListener("click", criar);
    $("spResultado").innerHTML = `<p class="sp-txt">A playlist já existe. Criar de novo só troca as faixas pela lista de agora.</p>
      <a class="sp-link" href="${esc(S.linkPlaylist)}" target="_blank" rel="noopener">Abrir a Louvores INVB no Spotify</a>`;
    $("spResultado").hidden = false;
  }

  //  para os testes automáticos
  window.tlSpotifyPagina = { norm, classificar: () => { classificar(); return classificados; }, carregarTudo, musicasSemLink, louvores: () => louvores };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
