// ============================================================
//  TOM LOUVORES — o Spotify dentro do modal da música
//  Carregue DEPOIS do app.js, lyra.js, revisao.js, spotify-faixas.js
//  e spotify-conta.js.
//
//  No modal de cada música, embaixo dos links:
//    · a faixa no Spotify (o link que está nas observações da
//      música; sem link, a gravação conferida em spotify-faixas.js
//      pelo nome) com o botão "Abrir" e o botão "+ Playlist", que
//      põe a faixa na Louvores INVB. Já está lá? Mostra "Na playlist".
//    · música sem faixa: a equipe pode "Procurar no Spotify" ali
//      mesmo, escolher a gravação certa, e ela é gravada nas
//      observações da música (o mesmo campo "Link do Spotify" da
//      edição) e vai para a playlist.
//  Medley (nomes separados por " / "): uma linha por parte.
//
//  Precisa da conta do Spotify neste aparelho (spotify-conta.js).
//  Sem ela, o botão vira "Entrar no Spotify" e volta para cá
//  depois do login. Gravar nas observações precisa do login da
//  equipe no site (isAdmin), como qualquer edição.
// ============================================================
(() => {
  "use strict";
  if (typeof abrirView !== "function" || typeof tlSpotify === "undefined") return;

  const S = tlSpotify;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

  const ICO_SP = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.5 17.3a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.56-1.16a.75.75 0 1 1-.33-1.46c4.58-1.05 8.5-.6 11.67 1.34.35.22.46.68.25 1.03zm1.47-3.27a.94.94 0 0 1-1.29.31c-3.23-1.98-8.15-2.56-11.97-1.4a.94.94 0 1 1-.55-1.8c4.36-1.32 9.78-.68 13.49 1.6.44.27.58.85.32 1.29zm.13-3.4C15.73 8.45 8.4 8.2 4.62 9.35a1.12 1.12 0 1 1-.65-2.15c4.34-1.32 12.43-1.06 16.5 1.36a1.12 1.12 0 0 1-1.15 1.93z"/></svg>`;
  const ICO_MAIS = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
  const ICO_OK = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

  //  gravação conferida pelo nome (spotify-faixas.js)
  const conferidas = {};
  if (typeof SPOTIFY_FAIXAS !== "undefined") {
    Object.entries(SPOTIFY_FAIXAS).forEach(([nome, f]) => { conferidas[norm(nome)] = { ...f, nome }; });
    if (typeof SPOTIFY_APELIDOS !== "undefined") {
      Object.entries(SPOTIFY_APELIDOS).forEach(([ap, alvo]) => { if (conferidas[norm(alvo)]) conferidas[norm(ap)] = conferidas[norm(alvo)]; });
    }
  }

  //  As faixas de uma música: [{ parte, uri, link, faixa, artista, origem }]
  //  Primeiro os links do Spotify nas observações; sem nenhum, as
  //  gravações conferidas, parte por parte.
  function faixasDe(m) {
    const partes = String(m.nome || "").split(" / ").map(p => p.trim()).filter(Boolean);
    const links = (typeof extrairLinks === "function" ? extrairLinks(m.observacoes || "") : [])
      .filter(S.ehLinkSpotify);
    const saida = [];
    links.forEach((link, i) => {
      const uri = S.uriDeLink(link);
      const parte = partes.length > 1 && links.length === partes.length ? partes[i] : "";
      const c = uri && Object.values(conferidas).find(x => x.uri === uri);
      saida.push({ parte, uri, link, faixa: c ? c.faixa : "", artista: c ? c.artista : "", origem: "obs" });
    });
    if (saida.length) return saida;
    partes.forEach(parte => {
      const c = conferidas[norm(parte)];
      if (c) saida.push({ parte: partes.length > 1 ? parte : "", uri: c.uri, link: S.linkDeUri(c.uri), faixa: c.faixa, artista: c.artista, origem: "conferida" });
    });
    return saida;
  }

  function linhaFaixa(f, i) {
    const rotulo = f.parte ? `<span class="sp-m-parte">${esc(f.parte)}</span>` : "";
    const quem = f.artista ? `<span class="sp-m-quem">${esc(f.artista)}${f.faixa && norm(f.faixa) !== norm(f.parte || "") ? " · " + esc(f.faixa) : ""}</span>` : "";
    return `<div class="sp-m-linha" data-i="${i}">
      ${rotulo || quem ? `<div class="sp-m-info">${rotulo}${quem}</div>` : ""}
      <div class="sp-m-botoes">
        <a class="view-yt-btn view-sp-btn view-mini sp-m-abrir" href="${esc(f.link)}" target="_blank" rel="noopener">${ICO_SP} Spotify</a>
        <button type="button" class="view-yt-btn view-mini sp-m-add" data-uri="${esc(f.uri || "")}"${f.uri ? "" : " disabled"}>${ICO_MAIS} Playlist</button>
      </div>
    </div>`;
  }

  function pintarEstadoPlaylist(bloco) {
    if (!S.logado()) {
      bloco.querySelectorAll(".sp-m-add").forEach(b => { b.innerHTML = `${ICO_SP} Entrar no Spotify`; b.dataset.entrar = "1"; b.disabled = false; });
      return;
    }
    S.urisNaPlaylist().then(tem => {
      bloco.querySelectorAll(".sp-m-add").forEach(b => {
        if (b.dataset.uri && tem.has(b.dataset.uri)) { b.classList.add("ja"); b.innerHTML = `${ICO_OK} Na playlist`; }
      });
    }).catch(e => console.warn("Playlist do Spotify:", e));
  }

  async function adicionar(btn) {
    if (btn.dataset.entrar) { S.entrar(location.href); return; }
    const uri = btn.dataset.uri;
    if (!uri || btn.classList.contains("ja")) return;
    btn.disabled = true; btn.innerHTML = "Adicionando…";
    try {
      const r = await S.adicionarNaPlaylist(uri);
      btn.classList.add("ja"); btn.innerHTML = `${ICO_OK} Na playlist`;
      toast(r === "ja" ? `Já estava na ${S.NOME_PLAYLIST}.` : `Adicionada à ${S.NOME_PLAYLIST} ✓`);
    } catch (e) {
      btn.disabled = false; btn.innerHTML = `${ICO_MAIS} Playlist`;
      toast("Não deu: " + e.message, true);
    }
  }

  // ── procurar e gravar na música ────────────────────────────
  function blocoBusca(m) {
    const artista = typeof tlArtistaDe === "function" ? tlArtistaDe(m.nome) : "";
    return `<div class="sp-m-busca">
      <p class="sp-m-vazio">Sem gravação no Spotify ainda.</p>
      <button type="button" class="view-yt-btn view-mini sp-m-procurar">${ICO_SP} Procurar no Spotify</button>
      <div class="sp-m-resultados" hidden data-artista="${esc(artista)}"></div>
    </div>`;
  }

  async function procurar(m, bloco) {
    if (!S.logado()) { S.entrar(location.href); return; }
    const caixa = bloco.querySelector(".sp-m-resultados");
    const btn = bloco.querySelector(".sp-m-procurar");
    caixa.hidden = false; caixa.innerHTML = `<span class="sp-m-quem">Procurando…</span>`;
    btn.disabled = true;
    //  medley: procura a primeira parte; as outras a pessoa liga depois na edição
    const nome = String(m.nome || "").split(" / ")[0].trim();
    let op = [];
    try { op = await S.procurar(nome, caixa.dataset.artista || ""); }
    catch (e) { caixa.innerHTML = `<span class="sp-m-erro">${esc(e.message)}</span>`; btn.disabled = false; return; }
    if (!op.length) { caixa.innerHTML = `<span class="sp-m-quem">Não achei "${esc(nome)}" no Spotify.</span>`; btn.disabled = false; return; }
    caixa.innerHTML = op.map((o, j) => `
      <div class="sp-m-opcao">
        <div class="sp-m-opcao-txt"><b>${esc(o.faixa)}</b><span class="sp-m-quem">${esc(o.artista)}${o.album ? " · " + esc(o.album) : ""}</span></div>
        <a class="sp-m-ouvir" href="${esc(o.link)}" target="_blank" rel="noopener" title="Ouvir no Spotify">${ICO_SP}</a>
        <button type="button" class="view-yt-btn view-mini sp-m-usar" data-j="${j}">Usar</button>
      </div>`).join("");
    caixa.querySelectorAll(".sp-m-usar").forEach(b => b.addEventListener("click", () => usar(m, op[Number(b.dataset.j)], bloco)));
    btn.disabled = false;
  }

  async function usar(m, o, bloco) {
    if (typeof isAdmin === "function" && !isAdmin()) { toast("Faça login no site para gravar o link na música.", true); return; }
    const botoes = bloco.querySelectorAll(".sp-m-usar");
    botoes.forEach(b => { b.disabled = true; });
    const obs = String(m.observacoes || "").trim();
    const novaObs = [obs, o.link].filter(Boolean).join("\n");
    try {
      await req(`${TABLE}?id=eq.${encodeURIComponent(m.id)}`, { method: "PATCH", body: JSON.stringify({ observacoes: novaObs }) });
      m.observacoes = novaObs;
      const local = (typeof musicas !== "undefined" ? musicas : []).find(x => String(x.id) === String(m.id));
      if (local) local.observacoes = novaObs;
      toast("Link do Spotify gravado na música ✓");
      let r = null;
      try { r = await S.adicionarNaPlaylist(o.uri); } catch (e) { toast("Gravou, mas não entrou na playlist: " + e.message, true); }
      if (r === "adicionada") toast(`Adicionada à ${S.NOME_PLAYLIST} ✓`);
      pintar(m);
    } catch (e) {
      botoes.forEach(b => { b.disabled = false; });
      toast("Não consegui gravar: " + (e && e.message || e), true);
    }
  }

  // ── montar ─────────────────────────────────────────────────
  function pintar(m) {
    const wrap = document.getElementById("viewLinksWrap");
    if (!wrap || !m) return;
    wrap.querySelector(".sp-m")?.remove();
    //  o botão "Spotify" simples que o app.js já põe some: a linha aqui o substitui
    wrap.querySelectorAll("a.view-sp-btn:not(.sp-m-abrir)").forEach(a => {
      const row = a.closest(".view-links-row");
      a.remove();
      if (row && !row.children.length) row.remove();
    });
    const faixas = faixasDe(m);
    const bloco = document.createElement("div");
    bloco.className = "sp-m";
    const podeProcurar = !!m.id && typeof isAdmin === "function" && isAdmin();
    if (faixas.length) {
      bloco.innerHTML = faixas.map(linhaFaixa).join("");
      pintarEstadoPlaylist(bloco);
    } else if (podeProcurar) {
      bloco.innerHTML = blocoBusca(m);
      bloco.querySelector(".sp-m-procurar").addEventListener("click", () => procurar(m, bloco));
    } else {
      return;
    }
    bloco.addEventListener("click", e => { const b = e.target.closest(".sp-m-add"); if (b) adicionar(b); });
    wrap.appendChild(bloco);
  }

  const original = abrirView;
  abrirView = function (m, ...resto) {
    const r = original.call(this, m, ...resto);
    try { pintar(m); } catch (e) { console.warn("Spotify no modal:", e); }
    return r;
  };

  const st = document.createElement("style");
  st.textContent = `
    .sp-m{order:5;display:flex;flex-direction:column;gap:8px;margin-top:4px}
    .sp-m-linha{display:flex;flex-direction:column;gap:6px}
    .sp-m-info{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;padding:0 4px}
    .sp-m-parte{font-family:var(--font-ui);font-size:12.5px;font-weight:700;color:var(--paper)}
    .sp-m-quem{font-family:var(--font-ui);font-size:12px;font-weight:500;color:var(--gray2)}
    .sp-m-botoes{display:flex;gap:8px}
    .sp-m-botoes .view-mini{flex:1;min-width:0}
    #viewModal .sp-m .view-yt-btn.view-mini{padding:10px 14px;font-size:13px;font-weight:600;background:transparent;border-color:var(--fio);color:var(--dim);gap:8px}
    #viewModal .sp-m .view-yt-btn.view-mini:hover{border-color:var(--gray3);color:var(--paper);background:transparent}
    #viewModal .sp-m .sp-m-add.ja{border-color:rgba(var(--gold-rgb),.45);color:var(--gold);cursor:default}
    #viewModal .sp-m .sp-m-add[disabled]{opacity:.6}
    .sp-m-vazio{margin:0 4px 6px;font-family:var(--font-ui);font-size:12.5px;color:var(--gray2)}
    .sp-m-busca{display:flex;flex-direction:column;gap:8px}
    .sp-m-resultados{display:flex;flex-direction:column;gap:6px;padding:2px 0}
    .sp-m-opcao{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--fio);border-radius:12px}
    .sp-m-opcao-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;font-size:13.5px;color:var(--paper)}
    .sp-m-opcao-txt b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .sp-m-ouvir{display:inline-flex;color:var(--gray2);padding:6px}
    .sp-m-ouvir:hover{color:var(--paper)}
    #viewModal .sp-m .sp-m-usar{flex:0 0 auto;padding:8px 14px}
    .sp-m-erro{font-size:12.5px;color:#ff8a7a}
  `;
  document.head.appendChild(st);

  window.tlSpotifyMusica = { faixasDe, pintar };
})();
