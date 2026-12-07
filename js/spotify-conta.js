// ============================================================
//  TOM LOUVORES — a conta do Spotify, compartilhada
//  Carregue antes do spotify-playlist.js e do spotify-musica.js.
//
//  Guarda o login no Spotify (OAuth com PKCE: só o Client ID
//  público, nenhum segredo no site), renova o token sozinho, chama
//  a API e sabe a playlist "Louvores INVB". O token fica no
//  localStorage deste aparelho, então a página da playlist e o
//  modal da música usam a mesma conta.
//
//  API do Spotify de fevereiro de 2026: criar é POST /me/playlists,
//  faixas ficam em /playlists/{id}/items. Os caminhos antigos
//  (/users/{id}/playlists, /tracks) foram removidos e dão 403.
// ============================================================
(() => {
  "use strict";

  const CLIENT_ID = "0d7d8077d3a249a096b88e8d8d15146b";
  const REDIRECT = "https://louvores.invbotafogo.com.br/spotify.html";
  const ESCOPOS = "playlist-modify-private playlist-modify-public playlist-read-private";
  const PLAYLIST_ID = "1wcUW45dKHJZ7kT1uWKe3l";   // Louvores INVB
  const NOME_PLAYLIST = "Louvores INVB";
  const CHAVE_TOKEN = "tl_spotify_token_v1";
  const CHAVE_PKCE = "tl_spotify_pkce";
  const CHAVE_VOLTAR = "tl_spotify_voltar";

  const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };
  const apagar = k => { try { localStorage.removeItem(k); } catch { /* ok */ } };

  // ── login (PKCE) ───────────────────────────────────────────
  const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  async function pkce() {
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    return { verifier, challenge: b64url(digest) };
  }
  //  "voltar": para onde ir depois do login (a página de onde saiu).
  async function entrar(voltar) {
    const { verifier, challenge } = await pkce();
    const state = b64url(crypto.getRandomValues(new Uint8Array(12)));
    gravar(CHAVE_PKCE, { verifier, state });
    if (voltar) gravar(CHAVE_VOLTAR, String(voltar)); else apagar(CHAVE_VOLTAR);
    const u = new URL("https://accounts.spotify.com/authorize");
    u.search = new URLSearchParams({
      client_id: CLIENT_ID, response_type: "code", redirect_uri: REDIRECT,
      scope: ESCOPOS, code_challenge_method: "S256", code_challenge: challenge, state,
    }).toString();
    location.href = u.toString();
  }
  async function trocarCodigo(code, state) {
    const p = ler(CHAVE_PKCE, null);
    apagar(CHAVE_PKCE);
    if (!p || p.state !== state) throw new Error("A volta do Spotify não bateu com o pedido. Tente entrar de novo.");
    const r = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: CLIENT_ID, grant_type: "authorization_code", code, redirect_uri: REDIRECT, code_verifier: p.verifier }),
    });
    if (!r.ok) throw new Error("O Spotify não aceitou o login (" + r.status + ").");
    guardarToken(await r.json());
  }
  //  Depois do login: a página de onde a pessoa saiu, se houver.
  function paraOndeVoltar() {
    const v = ler(CHAVE_VOLTAR, null);
    apagar(CHAVE_VOLTAR);
    return typeof v === "string" && v.startsWith(location.origin) ? v : null;
  }
  function guardarToken(t) {
    const atual = ler(CHAVE_TOKEN, {}) || {};
    gravar(CHAVE_TOKEN, {
      access_token: t.access_token,
      refresh_token: t.refresh_token || atual.refresh_token,
      expira_em: Date.now() + (Number(t.expires_in) || 3600) * 1000,
    });
  }
  //  Tem login guardado neste aparelho? (sem conferir com o Spotify)
  const logado = () => !!(ler(CHAVE_TOKEN, null) || {}).access_token;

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
  function sair() { apagar(CHAVE_TOKEN); naPlaylistCache = null; }

  // ── a API ──────────────────────────────────────────────────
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

  // ── links e URIs ───────────────────────────────────────────
  //  https://open.spotify.com/track/ID?si=… (ou /intl-pt/track/ID) → spotify:track:ID
  function uriDeLink(url) {
    const m = String(url || "").match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/([A-Za-z0-9]{22})/);
    return m ? "spotify:track:" + m[1] : null;
  }
  const linkDeUri = uri => `https://open.spotify.com/track/${String(uri).split(":").pop()}`;
  const ehLinkSpotify = url => /(?:open\.spotify\.com|spotify\.link|spoti\.fi)/i.test(String(url || ""));

  // ── procurar ───────────────────────────────────────────────
  //  Limite máximo da busca agora é 10; sem "market", vale o país da conta.
  async function procurar(nome, artista) {
    const q = artista ? `track:"${nome}" artist:"${artista}"` : `track:"${nome}"`;
    let d = await api(`/search?type=track&limit=5&q=${encodeURIComponent(q)}`);
    let itens = d?.tracks?.items || [];
    if (!itens.length) {
      d = await api(`/search?type=track&limit=5&q=${encodeURIComponent([nome, artista].filter(Boolean).join(" "))}`);
      itens = d?.tracks?.items || [];
    }
    return itens.map(t => ({ uri: t.uri, faixa: t.name, artista: (t.artists || []).map(a => a.name).join(", "), album: t.album?.name || "", link: t.external_urls?.spotify || linkDeUri(t.uri) }));
  }

  // ── a playlist Louvores INVB ───────────────────────────────
  let naPlaylistCache = null;   // { uris:Set, em }
  async function urisNaPlaylist(forcar) {
    if (!forcar && naPlaylistCache && Date.now() - naPlaylistCache.em < 5 * 60 * 1000) return naPlaylistCache.uris;
    const uris = new Set();
    let url = `/playlists/${PLAYLIST_ID}/items?limit=100&fields=next,items(item(uri))`;
    while (url) {
      const d = await api(url);
      (d.items || []).forEach(i => { const u = i && i.item && i.item.uri; if (u) uris.add(u); });
      url = d.next ? d.next.replace("https://api.spotify.com/v1", "") : null;
    }
    naPlaylistCache = { uris, em: Date.now() };
    return uris;
  }
  //  "adicionada" ou "ja" (já estava).
  async function adicionarNaPlaylist(uri) {
    const tem = await urisNaPlaylist();
    if (tem.has(uri)) return "ja";
    await api(`/playlists/${PLAYLIST_ID}/items`, { method: "POST", body: JSON.stringify({ uris: [uri] }) });
    tem.add(uri);
    return "adicionada";
  }

  window.tlSpotify = {
    CLIENT_ID, REDIRECT, PLAYLIST_ID, NOME_PLAYLIST,
    linkPlaylist: `https://open.spotify.com/playlist/${PLAYLIST_ID}`,
    entrar, trocarCodigo, paraOndeVoltar, logado, token, sair, api,
    uriDeLink, linkDeUri, ehLinkSpotify, procurar, urisNaPlaylist, adicionarNaPlaylist,
  };
})();
