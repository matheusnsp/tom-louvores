// ============================================================
//  TOM LOUVORES — a playlist "Louvores INVB" no Spotify
//  Só na spotify.html. Carregue DEPOIS do config.js e do
//  spotify-faixas.js.
//
//  O que faz:
//    1. entra na conta do Spotify de quem está usando, pelo login
//       oficial (PKCE: sem senha aqui, sem segredo no site);
//    2. junta os louvores de todos os cultos cadastrados (Supabase),
//       medley separado música por música, sem repetir;
//    3. para cada um usa a gravação já conferida (spotify-faixas.js);
//       louvor novo é procurado na hora pelo nome e cantor, e fica
//       numa lista para a pessoa aprovar antes de entrar;
//    4. cria a playlist "Louvores INVB" na conta (endpoints da API
//       de fevereiro de 2026: POST /me/playlists e /playlists/{id}/items) (ou atualiza a que
//       já existe), com exatamente essas faixas, as mais tocadas
//       primeiro. Nada de gerador do Spotify inventando música.
//
//  O token fica só neste aparelho (localStorage) e é renovado
//  sozinho. As aprovações de louvor novo também ficam no aparelho.
// ============================================================
(() => {
  "use strict";

  const CLIENT_ID = "0d7d8077d3a249a096b88e8d8d15146b";
  const REDIRECT = "https://louvores.invbotafogo.com.br/spotify.html";
  const ESCOPOS = "playlist-modify-private playlist-modify-public playlist-read-private";
  const NOME_PLAYLIST = "Louvores INVB";
  const CHAVE_TOKEN = "tl_spotify_token_v1";
  const CHAVE_PKCE = "tl_spotify_pkce";
  const CHAVE_EXTRAS = "tl_spotify_extras_v1";   // { nomeNormalizado: uri | null }
  const CHAVE_PLAYLIST = "tl_spotify_playlist_v1";

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };

  // ── login no Spotify (PKCE) ─────────────────────────────────
  const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  async function pkce() {
    const bytes = crypto.getRandomValues(new Uint8Array(48));
    const verifier = b64url(bytes);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    return { verifier, challenge: b64url(digest) };
  }
  async function entrar() {
    const { verifier, challenge } = await pkce();
    const state = b64url(crypto.getRandomValues(new Uint8Array(12)));
    try { localStorage.setItem(CHAVE_PKCE, JSON.stringify({ verifier, state })); } catch { /* ok */ }
    const u = new URL("https://accounts.spotify.com/authorize");
    u.search = new URLSearchParams({
      client_id: CLIENT_ID, response_type: "code", redirect_uri: REDIRECT,
      scope: ESCOPOS, code_challenge_method: "S256", code_challenge: challenge, state,
    }).toString();
    location.href = u.toString();
  }
  async function trocarCodigo(code, state) {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(CHAVE_PKCE) || "null"); } catch { /* ok */ }
    try { localStorage.removeItem(CHAVE_PKCE); } catch { /* ok */ }
    if (!p || p.state !== state) throw new Error("A volta do Spotify não bateu com o pedido. Tente entrar de novo.");
    const r = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: CLIENT_ID, grant_type: "authorization_code", code, redirect_uri: REDIRECT, code_verifier: p.verifier }),
    });
    if (!r.ok) throw new Error("O Spotify não aceitou o login (" + r.status + ").");
    guardarToken(await r.json());
  }
  function guardarToken(t) {
    const atual = ler(CHAVE_TOKEN, {}) || {};
    gravar(CHAVE_TOKEN, {
      access_token: t.access_token,
      refresh_token: t.refresh_token || atual.refresh_token,
      expira_em: Date.now() + (Number(t.expires_in) || 3600) * 1000,
    });
  }
  async function token() {
    const t = ler(CHAVE_TOKEN, null);
    if (!t || !t.access_token) return null;
    if (Date.now() < t.expira_em - 60000) return t.access_token;
    if (!t.refresh_token) return null;
    const r = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: CLIENT_ID, grant_type: "refresh_token", refresh_token: t.refresh_token }),
    });
    if (!r.ok) { sair(); return null; }
    guardarToken(await r.json());
    return ler(CHAVE_TOKEN, {}).access_token;
  }
  function sair() { try { localStorage.removeItem(CHAVE_TOKEN); } catch { /* ok */ } }

  async function api(caminho, opcoes = {}) {
    const tk = await token();
    if (!tk) throw new Error("Entre no Spotify primeiro.");
    const r = await fetch("https://api.spotify.com/v1" + caminho, {
      ...opcoes,
      headers: { Authorization: "Bearer " + tk, "Content-Type": "application/json", ...(opcoes.headers || {}) },
    });
    if (r.status === 429) {
      const espera = Number(r.headers.get("Retry-After") || 2);
      await new Promise(ok => setTimeout(ok, espera * 1000));
      return api(caminho, opcoes);
    }
    if (!r.ok) {
      let msg = "";
      try { msg = (await r.json()).error?.message || ""; } catch { /* sem corpo */ }
      const onde = `${(opcoes.method || "GET")} ${caminho.split("?")[0]}`;
      if (r.status === 403) {
        throw new Error(`o Spotify recusou (403) em ${onde}${msg ? ": " + msg : ""}. ` +
          "Em app no modo Development, a conta que entrou precisa estar na lista de usuários do app (painel do Spotify → User Management) e o dono do app precisa ter Premium.");
      }
      throw new Error(`Spotify respondeu ${r.status} em ${onde}${msg ? ": " + msg : ""}`);
    }
    return r.status === 204 ? null : r.json();
  }

  // ── os louvores dos cultos ──────────────────────────────────
  async function louvoresDosCultos() {
    const cab = { apikey: CONFIG.SUPABASE_KEY, Authorization: "Bearer " + CONFIG.SUPABASE_KEY };
    const [cultos, cifras] = await Promise.all([
      fetch(`${CONFIG.SUPABASE_URL}/rest/v1/cultos?select=data,louvores&cancelado=is.false`, { headers: cab }).then(r => r.json()),
      fetch(`${CONFIG.SUPABASE_URL}/rest/v1/cifras?select=title,artist`, { headers: cab }).then(r => r.json()).catch(() => []),
    ]);
    const artista = {};
    (Array.isArray(cifras) ? cifras : []).forEach(c => { if (c.title) artista[norm(c.title)] = c.artist || ""; });
    const contagem = new Map();   // chave → { nome, vezes, ultimo }
    (Array.isArray(cultos) ? cultos : []).forEach(c => {
      const lv = c.louvores && typeof c.louvores === "object" ? c.louvores : {};
      const itens = Array.isArray(lv.itens) ? lv.itens : (Array.isArray(lv) ? lv : []);
      itens.forEach(l => {
        const nome = String((l && l.nome) || "").trim();
        if (!nome) return;
        nome.split(" / ").map(p => p.trim()).filter(Boolean).forEach(parte => {
          const k = norm(parte);
          const atual = contagem.get(k) || { nome: parte, vezes: 0, ultimo: "" };
          atual.vezes++;
          if ((c.data || "") > atual.ultimo) atual.ultimo = c.data || "";
          contagem.set(k, atual);
        });
      });
    });
    return [...contagem.values()]
      .map(x => ({ ...x, artista: artista[norm(x.nome)] || "" }))
      .sort((a, b) => b.vezes - a.vezes || b.ultimo.localeCompare(a.ultimo));
  }

  // ── de louvor para faixa ────────────────────────────────────
  const mapa = {};        // nome normalizado → { uri, faixa, artista, nome }
  Object.entries(SPOTIFY_FAIXAS).forEach(([nome, f]) => { mapa[norm(nome)] = { ...f, nome }; });
  Object.entries(SPOTIFY_APELIDOS).forEach(([ap, alvo]) => { if (mapa[norm(alvo)]) mapa[norm(ap)] = mapa[norm(alvo)]; });
  const fora = {};
  Object.entries(SPOTIFY_FORA).forEach(([nome, motivo]) => { fora[norm(nome)] = motivo; });

  let louvores = [];      // da função acima
  let classificados = { prontos: [], novos: [], fora: [] };

  function classificar() {
    const extras = ler(CHAVE_EXTRAS, {}) || {};
    const prontos = [], novos = [], foraLista = [];
    const vistos = new Set();
    louvores.forEach(l => {
      const k = norm(l.nome);
      const f = mapa[k];
      if (f) {
        if (!vistos.has(f.uri)) { vistos.add(f.uri); prontos.push({ ...l, ...f, nome: l.nome }); }
        return;
      }
      if (fora[k]) { foraLista.push({ ...l, motivo: fora[k] }); return; }
      const ex = extras[k];
      if (ex && ex.uri) {
        if (!vistos.has(ex.uri)) { vistos.add(ex.uri); prontos.push({ ...l, uri: ex.uri, faixa: ex.faixa, artista: ex.artista, aprovado: true }); }
        return;
      }
      if (ex && ex.uri === null) { foraLista.push({ ...l, motivo: "você deixou de fora" }); return; }
      novos.push(l);
    });
    classificados = { prontos, novos, fora: foraLista };
  }

  // ── procurar louvor novo ────────────────────────────────────
  async function procurar(l) {
    const q = l.artista ? `track:"${l.nome}" artist:"${l.artista}"` : `track:"${l.nome}"`;
    //  sem "market": com token de usuário o país da conta vale; limite máximo agora é 10
    let d = await api(`/search?type=track&limit=5&q=${encodeURIComponent(q)}`);
    let itens = d?.tracks?.items || [];
    if (!itens.length && l.artista) {
      d = await api(`/search?type=track&limit=5&q=${encodeURIComponent(l.nome + " " + l.artista)}`);
      itens = d?.tracks?.items || [];
    }
    return itens.map(t => ({ uri: t.uri, faixa: t.name, artista: t.artists.map(a => a.name).join(", "), album: t.album?.name || "" }));
  }

  // ── a playlist ──────────────────────────────────────────────
  async function minhaPlaylist(me) {
    const lembrada = ler(CHAVE_PLAYLIST, null);
    if (lembrada && lembrada.id) {
      try { const p = await api(`/playlists/${lembrada.id}?fields=id,name,external_urls`); if (p && p.id) return p; } catch { /* sumiu */ }
    }
    let url = "/me/playlists?limit=50";
    while (url) {
      const d = await api(url);
      const achada = (d.items || []).find(p => p && p.name === NOME_PLAYLIST && p.owner && p.owner.id === me.id);
      if (achada) return achada;
      url = d.next ? d.next.replace("https://api.spotify.com/v1", "") : null;
    }
    //  desde fevereiro de 2026 a criação é em /me/playlists
    //  (POST /users/{id}/playlists foi removido)
    return api("/me/playlists", {
      method: "POST",
      body: JSON.stringify({ name: NOME_PLAYLIST, public: true, description: "Louvores cantados nos cultos da Igreja Nova Vida Botafogo · montada pelo Tom Louvores" }),
    });
  }
  async function gravarPlaylist(uris) {
    const me = await api("/me");
    const p = await minhaPlaylist(me);
    gravar(CHAVE_PLAYLIST, { id: p.id, url: p.external_urls && p.external_urls.spotify });
    const blocos = [];
    for (let i = 0; i < uris.length; i += 100) blocos.push(uris.slice(i, i + 100));
    //  o primeiro bloco substitui tudo; os outros entram no fim
    //  (/items é o nome desde fevereiro de 2026; /tracks foi removido)
    await api(`/playlists/${p.id}/items`, { method: "PUT", body: JSON.stringify({ uris: blocos[0] || [] }) });
    for (const b of blocos.slice(1)) await api(`/playlists/${p.id}/items`, { method: "POST", body: JSON.stringify({ uris: b }) });
    const data = new Date().toLocaleDateString("pt-BR");
    try {
      await api(`/playlists/${p.id}`, { method: "PUT", body: JSON.stringify({ description: `Louvores cantados nos cultos da Igreja Nova Vida Botafogo · ${uris.length} faixas · atualizada em ${data} pelo Tom Louvores` }) });
    } catch { /* a descrição é detalhe */ }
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
    const tk = await token();
    const cx = $("spConta");
    if (!tk) {
      cx.innerHTML = `<p class="sp-txt">Para criar a playlist na sua conta, entre no Spotify. O login é na página do próprio Spotify; este site não vê a sua senha.</p>
        <button type="button" class="btn-add sp-btn" id="spEntrar">Entrar no Spotify</button>`;
      $("spEntrar").addEventListener("click", entrar);
      return false;
    }
    try {
      const me = await api("/me");
      cx.innerHTML = `<p class="sp-txt">Conectado como <b>${esc(me.display_name || me.id)}</b>.</p>
        <button type="button" class="btn-logout sp-btn-sec" id="spSair">Sair da conta</button>`;
      $("spSair").addEventListener("click", () => { sair(); location.replace(location.pathname); });
      return true;
    } catch (e) {
      sair();
      cx.innerHTML = `<p class="sp-txt">A sessão do Spotify venceu. Entre de novo.</p>
        <button type="button" class="btn-add sp-btn" id="spEntrar">Entrar no Spotify</button>`;
      $("spEntrar").addEventListener("click", entrar);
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
    try { opcoes = await procurar(l); } catch (e) { caixa.innerHTML = `<span class="sp-erro">${esc(e.message)}</span>`; return; }
    if (!opcoes.length) {
      caixa.innerHTML = `<span class="sp-dim">Não achei no Spotify.</span> <button type="button" class="sp-link" data-fora="${i}">Deixar de fora</button>`;
    } else {
      caixa.innerHTML = opcoes.map((o, j) => `
        <label class="sp-opcao"><input type="radio" name="sp${i}" value="${j}"${j === 0 ? " checked" : ""}>
          <span><b>${esc(o.faixa)}</b> <span class="sp-dim">· ${esc(o.artista)}${o.album ? " · " + esc(o.album) : ""}</span></span></label>`).join("") +
        `<div class="sp-novo-acoes"><button type="button" class="btn-add sp-btn-mini" data-usar="${i}">Usar esta</button>
         <button type="button" class="sp-link" data-fora="${i}">Deixar de fora</button></div>`;
      caixa.querySelector("[data-usar]").addEventListener("click", () => {
        const j = Number(caixa.querySelector(`input[name="sp${i}"]:checked`)?.value || 0);
        const o = opcoes[j];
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
      try { await trocarCodigo(q.get("code"), q.get("state")); }
      catch (e) { aviso(e.message, "erro"); }
      history.replaceState(null, "", location.pathname);
    }
    const logado = await pintarConta();
    $("spPasso2").hidden = !logado;
    if (!logado) return;
    try {
      louvores = await louvoresDosCultos();
    } catch (e) {
      aviso("Não consegui ler os cultos: " + e.message, "erro");
      return;
    }
    classificar();
    pintarListas();
    $("spCriar").addEventListener("click", criar);
    const lembrada = ler(CHAVE_PLAYLIST, null);
    if (lembrada && lembrada.url) {
      $("spResultado").innerHTML = `<p class="sp-txt">A playlist já existe na sua conta. Criar de novo só atualiza as faixas.</p>
        <a class="sp-link" href="${esc(lembrada.url)}" target="_blank" rel="noopener">Abrir no Spotify</a>`;
      $("spResultado").hidden = false;
    }
  }

  //  para os testes automáticos
  window.tlSpotify = { norm, classificar: () => { classificar(); return classificados; }, louvoresDosCultos };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
