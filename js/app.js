// ============================================================
//  TOM LOUVORES — app.js
// ============================================================

const URL_BASE = CONFIG.SUPABASE_URL;
const KEY      = CONFIG.SUPABASE_KEY;
const TABLE    = CONFIG.TABLE_NAME;

// Login exibido ao usuário.
const ADMIN_USER = "admin";

// Identidade interna da conta criada no Supabase.
const ADMIN_EMAIL = "matheusnevessp@gmail.com";

let musicas    = [];
let editandoId = null;
let tomMinList = [];   // [{ tom, mins: [nomes...] }]
let cifraList  = [];   // URLs de cifra do modal de edição

// A lista de ministrantes fica no config.js. Daqui sai a classe de
// cor de cada um ("Pr. Humberto" → chip-Humberto) e as opções dos
// <select> de ministrante das páginas.
const CHIP_CLASS = Object.fromEntries(MINISTRANTES.map(n => [n,
  "chip-" + n.replace(/^Pr\.?\s+/i, "").normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]/g, "")]));

(function preencherMinistrantes() {
  ["filtroMin", "cNovoMin", "fMin"].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    MINISTRANTES.forEach(n => sel.add(new Option(n, n)));
  });
  const total = document.getElementById("totalMins");
  if (total) total.textContent = MINISTRANTES.length;
})();

// ============================================================
//  AUTH — Login / Logout
// ============================================================


const ADMIN_SESSION_KEY = "tl_supabase_admin_session_v1";
let adminSession = null;

function isAdmin() {
  return Boolean(
    adminSession?.access_token &&
    adminSession.expires_at * 1000 > Date.now() + 10000
  );
}

function aplicarEstadoAuth() {
  const admin = isAdmin();

  document.body.classList.toggle("read-only", !admin);

  const login = document.getElementById("btnLoginShow");
  const nova = document.getElementById("btnNovaMusica");
  const sair = document.getElementById("btnLogout");

  if (login) login.style.display = admin ? "none" : "";
  if (nova) nova.style.display = admin ? "" : "none";
  if (sair) sair.style.display = admin ? "" : "none";
}

function abrirLogin() {
  document.getElementById("loginUser").value = "";
  document.getElementById("loginPass").value = "";
  document.getElementById("loginError").textContent = "";
  document.getElementById("loginOverlay").classList.add("open");

  setTimeout(() => {
    document.getElementById("loginUser").focus();
  }, 80);
}

function fecharLogin() {
  document.getElementById("loginOverlay").classList.remove("open");
}

function loginFecharFora(e) {
  if (e.target.id === "loginOverlay") fecharLogin();
}

function limparLoginAdmin() {
  adminSession = null;
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  sessionStorage.removeItem("tl_admin");
}

async function authAdmin(endpoint, body) {
  const r = await fetch(
    `${CONFIG.SUPABASE_URL}/auth/v1/${endpoint}`,
    {
      method: "POST",
      headers: {
        apikey: CONFIG.SUPABASE_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    }
  );

  if (!r.ok) {
    throw new Error("Falha na autenticação");
  }

  return r.json();
}

async function verificarAutorizacaoAdmin(token) {
  const headers = {
    apikey: CONFIG.SUPABASE_KEY,
    Authorization: `Bearer ${token}`
  };

  const r = await fetch(
    `${CONFIG.SUPABASE_URL}/auth/v1/user`,
    { headers }
  );

  if (!r.ok) return false;

  const usuario = await r.json();

  if (!usuario.id) return false;

  const p = await fetch(
    `${CONFIG.SUPABASE_URL}/rest/v1/cifras_admins` +
      `?select=user_id&user_id=eq.${usuario.id}&limit=1`,
    { headers }
  );

  if (!p.ok) return false;

  const registros = await p.json();

  return Array.isArray(registros) && registros.length === 1;
}

function guardarLoginAdmin(s) {
  adminSession = {
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    expires_at: s.expires_at ||
      Math.floor(Date.now() / 1000) + s.expires_in
  };

  sessionStorage.setItem(
    ADMIN_SESSION_KEY,
    JSON.stringify(adminSession)
  );
}

async function renovarLoginAdmin() {
  if (!adminSession?.refresh_token) return false;

  try {
    const sessao = await authAdmin(
      "token?grant_type=refresh_token",
      { refresh_token: adminSession.refresh_token }
    );

    if (!(await verificarAutorizacaoAdmin(sessao.access_token))) {
      limparLoginAdmin();
      return false;
    }

    guardarLoginAdmin(sessao);
    return true;
  } catch (erro) {
    console.warn("Não foi possível renovar o login:", erro);
    limparLoginAdmin();
    return false;
  }
}

async function tentarLogin() {
  const user = document.getElementById("loginUser").value.trim();
  const pass = document.getElementById("loginPass").value;
  const erro = document.getElementById("loginError");

  if (user !== ADMIN_USER || !pass) {
    erro.textContent = "Usuário ou senha incorretos.";
    return;
  }

  try {
    const sessao = await authAdmin(
      "token?grant_type=password",
      { email: ADMIN_EMAIL, password: pass }
    );

    if (!(await verificarAutorizacaoAdmin(sessao.access_token))) {
      throw new Error("Conta não autorizada");
    }

    guardarLoginAdmin(sessao);

    fecharLogin();
    aplicarEstadoAuth();
    render(musicas);
    toast("Bem-vindo, admin ✓");
  } catch (e) {
    console.error("Erro de autenticação:", e.message);
    erro.textContent = "Usuário, senha ou autorização inválidos.";
  } finally {
    document.getElementById("loginPass").value = "";
  }
}

async function logout() {
  const token = adminSession?.access_token;

  limparLoginAdmin();
  aplicarEstadoAuth();
  render(musicas);
  toast("Sessão encerrada.");

  if (token) {
    try {
      await fetch(`${CONFIG.SUPABASE_URL}/auth/v1/logout`, {
        method: "POST",
        headers: {
          apikey: CONFIG.SUPABASE_KEY,
          Authorization: `Bearer ${token}`
        }
      });
    } catch (e) {
      console.warn("Logout remoto indisponível:", e);
    }
  }
}

async function restaurarLoginAdmin() {
  // Ignora o login antigo: ele não autoriza operações no Supabase.
  sessionStorage.removeItem("tl_admin");

  try {
    adminSession = JSON.parse(
      sessionStorage.getItem(ADMIN_SESSION_KEY) || "null"
    );

    if (adminSession) {
      const valido = isAdmin()
        ? await verificarAutorizacaoAdmin(adminSession.access_token)
        : await renovarLoginAdmin();

      if (!valido) limparLoginAdmin();
    }
  } catch {
    limparLoginAdmin();
  }

  aplicarEstadoAuth();
  render(musicas);
}

async function tokenAdmin() {
  if (!adminSession?.refresh_token) throw new Error("Faça login como admin.");
  if (!isAdmin() && !(await renovarLoginAdmin()))
    throw new Error("Sua sessão expirou. Entre novamente.");
  return adminSession.access_token;
}

//  Antes de conferir na rede, a sessão guardada (se ainda não venceu)
//  já vale para a tela: o header e o chat aparecem no estado certo
//  desde o começo. A conferência abaixo desfaz se ela não valer.
try {
  const guardada = JSON.parse(sessionStorage.getItem(ADMIN_SESSION_KEY) || "null");
  if (guardada?.access_token && guardada.expires_at * 1000 > Date.now() + 10000) adminSession = guardada;
} catch { /* sem armazenamento */ }
document.addEventListener("DOMContentLoaded", () => aplicarEstadoAuth());
document.addEventListener("DOMContentLoaded", restaurarLoginAdmin);

setInterval(async () => {
  if (!adminSession) return;

  if (adminSession.expires_at * 1000 < Date.now() + 300000) {
    await renovarLoginAdmin();
    aplicarEstadoAuth();
  }
}, 60000);

// ============================================================
//  Serialização
// ============================================================

function serializarPares(lista) {
  return JSON.stringify(lista);
}

function deserializarPares(str) {
  if (!str) return [];
  if (!str.startsWith("[")) {
    return str.split(",").map(t => ({ tom: t.trim(), min: "" })).filter(x => x.tom);
  }
  try { return JSON.parse(str); } catch { return []; }
}

// ============================================================
//  Ministrantes por par (agora um tom pode ter vários nomes)
// ============================================================

// "Raphaela, Cris" → ["Raphaela","Cris"]
function minsToArray(str) {
  return (str || "").split(",").map(s => s.trim()).filter(Boolean);
}

// ["Raphaela","Cris"] → "Raphaela, Cris"
function minsFromArray(arr) {
  return (arr || []).filter(Boolean).join(", ");
}

// ============================================================
//  Tom único → gravado como "Todos"
// ============================================================
//  Com um único tom, o par é SALVO NO BANCO como min="Todos",
//  e o(s) ministrante(s) real(is) ficam preservados em "min_orig".
//  Assim sistemas externos leem a tag direto da tabela, e ao
//  cadastrar um segundo tom o(s) nome(s) verdadeiro(s) volta(m).

const MIN_TODOS = "Todos";

// true quando a música tem apenas UM tom cadastrado
function tomParaTodos(pares) {
  return pares.length === 1 && !!pares[0].tom;
}

// o par vale para o time inteiro? (tag gravada ou registro antigo de tom único)
function parEhTodos(p, pares) {
  return p.min === MIN_TODOS || tomParaTodos(pares);
}

// ministrantes reais de um par. Retorna null quando o par vale
// para todo mundo (tom único / tag "Todos").
function minsReaisDoPar(p, pares) {
  if (parEhTodos(p, pares)) {
    return null;
  }
  return minsToArray(p.min);
}

// normaliza a lista antes de gravar:
//  1 tom  → min = "Todos", nome(s) real(is) guardado(s) em min_orig
//  2+ tons → volta o(s) nome(s) real(is) e descarta min_orig
function normalizarParesParaSalvar(lista) {
  if (lista.length === 1) {
    const p = lista[0];
    const real = minsFromArray(p.mins);
    const par  = { tom: p.tom, min: MIN_TODOS };
    if (real) par.min_orig = real;
    return [par];
  }
  return lista.map(p => ({
    tom: p.tom,
    min: minsFromArray(p.mins),
  }));
}

// pares como o admin deve vê-los no modal: sempre os ministrantes reais,
// agrupados por tom → { tom, mins:[...] }
function paresParaEdicao(str) {
  return deserializarPares(str).map(p => {
    const real = p.min_orig || (p.min === MIN_TODOS ? "" : p.min) || "";
    return { tom: p.tom, mins: minsToArray(real) };
  });
}

// pares "efetivos": um tom marcado como Todos conta para
// todos os ministrantes do sistema (usado nos filtros e buscas)
function paresEfetivos(m) {
  const pares = deserializarPares(m.tom);
  const out = [];
  pares.forEach(p => {
    const reais = minsReaisDoPar(p, pares);
    if (reais === null) {
      MINISTRANTES.forEach(min => out.push({ tom: p.tom, min, auto: true }));
    } else {
      reais.forEach(min => out.push({ tom: p.tom, min }));
    }
  });
  return out;
}

// HTML das linhas de tom — usado no card e no modal de leitura.
// expandir=false mantém o par exatamente como veio (ex.: tom de um culto).
function tonsParaHTML(m, expandir = true) {
  const pares = deserializarPares(m.tom);

  if (!pares.length) {
    return `<div class="card-ton-row"><span class="card-badge">${tomHTML(m.tom || "—")}</span></div>`;
  }

  return pares.map(p => {
    const reais = expandir ? minsReaisDoPar(p, pares) : minsToArray(p.min);

    const chipsHTML = (reais === null)
      ? `<span class="card-min-label chip-todos">${MIN_TODOS}</span>`
      : reais.map(n => `<span class="card-min-label ${CHIP_CLASS[n] || ""}">${esc(n)}</span>`).join("");

    return `
      <div class="card-ton-row">
        <span class="card-badge">${tomHTML(p.tom)}</span>
        <span class="ton-row-right">${chipsHTML}</span>
      </div>`;
  }).join("");
}

// ============================================================
//  API
// ============================================================

async function req(path, opts = {}) {
  const metodo = (opts.method || "GET").toUpperCase();
  // Toda escrita legado precisa da sessão administrativa real.
  const token = ["GET", "HEAD", "OPTIONS"].includes(metodo)
    ? KEY : await tokenAdmin();
  const r = await fetch(`${URL_BASE}/rest/v1/${path}`, {
    ...opts,
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(opts.headers || {}),
    },
  });
  if (!r.ok) throw new Error(await r.text());
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// ============================================================
//  CÓPIA NO APARELHO — trocar de aba sem esperar o banco
//  Cada aba é uma página nova, e cada uma esperava o banco
//  responder (meio segundo no Wi-Fi, bem mais no 4G da igreja)
//  para mostrar qualquer coisa. Agora a última resposta fica
//  guardada no aparelho: a página desenha com ela na hora e, se o
//  banco trouxer algo diferente, redesenha.
//  Só leituras públicas (repertório, cultos, sugestões) — nada
//  que não apareça para qualquer visitante.
// ============================================================

const COPIA_PREFIXO = "tl_copia:";

function copiaLer(chave) {
  try {
    const s = localStorage.getItem(COPIA_PREFIXO + chave);
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}

function copiaGuardar(chave, dados) {
  try { localStorage.setItem(COPIA_PREFIXO + chave, JSON.stringify(dados)); }
  catch { /* aparelho sem espaço ou modo privado: segue sem cópia */ }
}

let musicasDoBanco = false;   // já chegou o repertório do banco nesta página?
let cultosDoBanco  = false;

// ordena alfabeticamente (A→Z), desempatando pela data mais recente
function ordenarMusicas() {
  const col = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
  musicas.sort((a, b) => {
    const cmp = col.compare(a.nome || "", b.nome || "");
    if (cmp !== 0) return cmp;
    // nomes iguais → mais recente primeiro
    return new Date(b.criado_em || 0) - new Date(a.criado_em || 0);
  });
}

//  Música na lixeira (excluida_em preenchido) some de todo o site,
//  mas continua no banco até alguém apagar de vez — ver lixeira.js.
let musicasLixeira = [];

function mostrarMusicas(lista) {
  musicasLixeira = lista.filter(m => m.excluida_em);
  musicas = lista.filter(m => !m.excluida_em);
  if (typeof lixAtualizar === "function") lixAtualizar();
  ordenarMusicas();
  atualizarStats();
  atualizarFiltroTons();
  render(musicas);
}

async function carregar() {
  const caminho = `${TABLE}?order=criado_em.desc`;

  //  Abertura da página: desenha com a cópia enquanto o banco responde.
  let copia = null;
  if (!musicasDoBanco) {
    const c = copiaLer(caminho);
    if (Array.isArray(c) && c.length) {
      copia = JSON.stringify(c);
      mostrarMusicas(c);
    }
  }

  try {
    const novas = await req(caminho) || [];
    musicasDoBanco = true;
    copiaGuardar(caminho, novas);
    //  Igual à cópia: nada a redesenhar (e a rolagem fica onde está).
    if (copia === null || JSON.stringify(novas) !== copia) mostrarMusicas(novas);
    setStatus(true);
  } catch (e) {
    console.error(e);
    setStatus(false);
    if (copia !== null) {
      toast("Sem conexão: mostrando a última versão guardada.", true);
      return;
    }
    toast("Erro ao conectar com o banco.", true);
    document.getElementById("stLoading").style.display = "none";
    document.getElementById("stEmpty").style.display   = "flex";
  }
}

async function salvar() {
  if (!isAdmin()) { toast("Faça login para editar.", true); return; }

  const nome  = document.getElementById("fNome").value.trim();
  const obsTx = document.getElementById("fObs").value.trim();
  const yt    = document.getElementById("fYoutube").value.trim();
  const spoti = document.getElementById("fSpotify").value.trim();

  // se sobrou algo digitado no campo de cifra sem clicar no "+", aproveita
  const cifraPendente = document.getElementById("fCifra").value.trim();
  if (cifraPendente) {
    let u = cifraPendente;
    if (!/^https?:\/\//i.test(u)) u = "https://" + u;
    if (!cifraList.includes(u)) cifraList.push(u);
    document.getElementById("fCifra").value = "";
    renderCifraList();
  }

  // cada cifra recebe a marcação [cifra] para ser reconhecida em qualquer site
  const cifrasMarc = cifraList.map(u => CIFRA_TAG + u);

  // junta observação textual + youtube + cifras + spotify num único campo (observacoes)
  const obs = [obsTx, yt, ...cifrasMarc, spoti].filter(Boolean).join("\n");

  if (!nome)              { toast("Preencha o nome da música.", true); return; }
  if (!tomMinList.length) { toast("Adicione ao menos um tom e ministrante.", true); return; }

  // bloqueia nome duplicado (ignora acentos, caixa e espaços)
  const jaExiste = musicas.some(m =>
    m.id != editandoId && normTexto(m.nome) === normTexto(nome)
  );
  if (jaExiste) {
    toast(`"${nome}" já está no repertório.`, true);
    return;
  }

  const btn = document.getElementById("btnSalvar");
  btn.disabled = true; btn.textContent = "Salvando...";

  // 1 tom → grava a tag "Todos"; 2+ → nomes reais
  const paresSalvar = normalizarParesParaSalvar(tomMinList);
  const tomStr = serializarPares(paresSalvar);
  const minStr = [...new Set(tomMinList.flatMap(p => p.mins))].join(", ");

  try {
    if (editandoId) {
      await req(`${TABLE}?id=eq.${editandoId}`, {
        method: "PATCH",
        body: JSON.stringify({ nome, tom: tomStr, ministrante: minStr, observacoes: obs }),
      });
      toast("Música atualizada ✓");
    } else {
      await req(TABLE, {
        method: "POST",
        body: JSON.stringify({ nome, tom: tomStr, ministrante: minStr, observacoes: obs }),
      });
      toast("Música adicionada ✓");
    }
    fecharModal();
    await carregar();
  } catch (e) {
    console.error(e);
    toast("Erro ao salvar. Verifique permissões do Supabase.", true);
  } finally {
    btn.disabled = false;
    btn.textContent = editandoId ? "Salvar alterações" : "Salvar";
  }
}

//  Confirmação antes de excluir. O confirm() do navegador some
//  num toque distraído (e no app instalado nem parece parte do
//  site); aqui a pessoa vê QUAL música vai sair e precisa tocar
//  no botão vermelho. O foco começa no "Cancelar".
//  A lixeira usa a mesma caixa para "apagar de vez", com outro texto.
function confirmarExclusao(nome, opcoes = {}) {
  const o = {
    titulo: "Excluir música?",
    texto: "vai para a lixeira. Dá para restaurar depois.",
    botao: "Excluir música",
    ...opcoes,
  };
  return new Promise(resolve => {
    let ov = document.getElementById("excluirOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "excluirOverlay";
      ov.className = "confirma-overlay";
      ov.innerHTML = `
        <div class="login-box confirma-box" role="alertdialog" aria-modal="true"
             aria-labelledby="excluirTitulo" aria-describedby="excluirTexto">
          <div>
            <h2 id="excluirTitulo"></h2>
            <p class="login-sub" id="excluirTexto"></p>
          </div>
          <div class="login-actions">
            <button type="button" class="btn-login-cancel" data-r="nao">Cancelar</button>
            <button type="button" class="btn-excluir" data-r="sim"></button>
          </div>
        </div>`;
      document.body.appendChild(ov);
    }
    const antes = document.activeElement;
    ov.querySelector("#excluirTitulo").textContent = o.titulo;
    ov.querySelector("#excluirTexto").innerHTML = `<b>${esc(nome || "Esta música")}</b> ${esc(o.texto)}`;
    ov.querySelector("[data-r='sim']").textContent = o.botao;

    const fechar = r => {
      ov.classList.remove("open");
      ov.removeEventListener("click", clique);
      document.removeEventListener("keydown", tecla, true);
      if (antes && antes.focus) antes.focus();
      resolve(r);
    };
    const clique = e => {
      const b = e.target.closest("[data-r]");
      if (b) fechar(b.dataset.r === "sim");
      else if (e.target === ov) fechar(false);     // toque fora da caixa
    };
    const tecla = e => {
      if (e.key === "Escape") { e.stopPropagation(); fechar(false); }
    };
    ov.addEventListener("click", clique);
    document.addEventListener("keydown", tecla, true);
    ov.classList.add("open");
    ov.querySelector("[data-r='nao']").focus();
  });
}

async function excluir(id) {
  if (!isAdmin()) { toast("Faça login para excluir.", true); return; }
  const m = musicas.find(x => String(x.id) === String(id));
  if (!(await confirmarExclusao(m && m.nome))) return;
  //  Não apaga: marca a data e a música vai para a lixeira.
  try {
    await req(`${TABLE}?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ excluida_em: new Date().toISOString() }),
    });
    toast("Música foi para a lixeira.");
    await carregar();
  } catch (e) {
    console.error(e);
    //  Sem a coluna no banco (SQL da lixeira não rodado): não exclui
    //  de jeito nenhum, em vez de apagar sem volta como antes.
    if (/excluida_em/.test(String(e && e.message)))
      toast("Falta ativar a lixeira no Supabase (supabase/lixeira.sql).", true);
    else
      toast("Erro ao excluir.", true);
  }
}

// ============================================================
//  Tom + Min no modal
// ============================================================

// adiciona um ministrante a um tom. Se o tom já existe na lista,
// o ministrante entra no MESMO bloco (não cria linha nova).
function adicionarTomMin() {
  const tom = document.getElementById("fTom").value;
  const min = document.getElementById("fMin").value;
  if (!tom || !min) { toast("Selecione tom e ministrante antes de adicionar.", true); return; }

  let entrada = tomMinList.find(p => p.tom === tom);
  if (entrada) {
    if (entrada.mins.includes(min)) {
      toast(`${min} já está no tom ${tom}.`, true);
      return;
    }
    entrada.mins.push(min);
  } else {
    tomMinList.push({ tom, mins: [min] });
  }

  document.getElementById("fTom").value = "";
  document.getElementById("fMin").value = "";
  renderTomList();
}

// remove um ministrante específico de um tom; se era o último, o
// bloco do tom inteiro some sozinho.
function removerMinDoTom(tomIdx, minIdx) {
  const entrada = tomMinList[tomIdx];
  if (!entrada) return;
  entrada.mins.splice(minIdx, 1);
  if (!entrada.mins.length) tomMinList.splice(tomIdx, 1);
  renderTomList();
}

function renderTomList() {
  const container = document.getElementById("tomList");
  container.innerHTML = "";

  tomMinList.forEach((p, ti) => {
    const div = document.createElement("div");
    div.className = "tom-list-item";

    const chipsHTML = p.mins.map((min, mi) => {
      const chip = CHIP_CLASS[min] || "";
      return `<span class="tom-list-min card-min-label ${chip}" style="display:inline-flex;align-items:center;gap:4px;">
                ${esc(min)}
                <button type="button" class="tom-list-remove" style="width:16px;height:16px;min-width:16px;font-size:10px;padding:0;line-height:1;"
                  onclick="removerMinDoTom(${ti},${mi})" title="Remover ${esc(min)}">✕</button>
              </span>`;
    }).join("");

    div.innerHTML = `
      <div class="tom-list-info" style="flex-wrap:wrap;gap:6px;align-items:center;">
        <span class="tom-list-badge">${tomHTML(p.tom)}</span>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">${chipsHTML}</div>
      </div>`;
    container.appendChild(div);
  });

  // aviso: com um único tom, ele é exibido como "Todos"
  if (tomMinList.length === 1) {
    const aviso = document.createElement("div");
    aviso.className = "tom-list-hint";
    aviso.textContent = "Só um tom cadastrado — ele será salvo como \"Todos\". Ao adicionar um segundo tom, o(s) ministrante(s) volta(m).";
    container.appendChild(aviso);
  }
}

// ── Cifras (lista dinâmica no modal) ──────────────────────────
function adicionarCifra() {
  const inp = document.getElementById("fCifra");
  let url = inp.value.trim();
  if (!url) { toast("Cole o link da cifra antes de adicionar.", true); return; }
  // adiciona https:// se o usuário esqueceu
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;
  if (cifraList.includes(url)) { toast("Essa cifra já foi adicionada.", true); return; }
  cifraList.push(url);
  inp.value = "";
  renderCifraList();
}

function removerCifra(idx) {
  cifraList.splice(idx, 1);
  renderCifraList();
}

function renderCifraList() {
  const container = document.getElementById("cifraList");
  if (!container) return;
  container.innerHTML = "";
  cifraList.forEach((url, i) => {
    const div = document.createElement("div");
    div.className = "tom-list-item";
    div.innerHTML = `
      <div class="tom-list-info cifra-list-info">
        <span class="cifra-list-icon">♪</span>
        <span class="cifra-list-url">${esc(url)}</span>
      </div>
      <button class="tom-list-remove" onclick="removerCifra(${i})" title="Remover">✕</button>`;
    container.appendChild(div);
  });
}

// ============================================================
//  Grade do repertório
// ============================================================

// ícones das plataformas. Na grade eles são monocromáticos: dizem
// "existe link", sem disputar atenção com o amarelo do tom. A cor
// da marca aparece só nos botões grandes, dentro do modal.
const ICO_PLATAFORMA = {
  youtube: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>`,

  spotify: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.5 17.3a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.56-1.16a.75.75 0 1 1-.33-1.46c4.58-1.05 8.5-.6 11.67 1.34.35.22.46.68.25 1.03zm1.47-3.27a.94.94 0 0 1-1.29.31c-3.23-1.98-8.15-2.56-11.97-1.4a.94.94 0 1 1-.55-1.8c4.36-1.32 9.78-.68 13.49 1.6.44.27.58.85.32 1.29zm.13-3.4C15.73 8.45 8.4 8.2 4.62 9.35a1.12 1.12 0 1 1-.65-2.15c4.34-1.32 12.43-1.06 16.5 1.36a1.12 1.12 0 0 1-1.15 1.93z"/></svg>`,

  cifra: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"/></svg>`,
};

function render(lista) {
  const grid  = document.getElementById("grid");
  const empty = document.getElementById("stEmpty");
  document.getElementById("stLoading").style.display = "none";

  grid.querySelectorAll(".card").forEach(c => c.remove());

  if (!lista.length) { empty.style.display = "flex"; return; }
  empty.style.display = "none";

  const admin = isAdmin();

  lista.forEach(m => {
    const data = m.criado_em ? new Date(m.criado_em).toLocaleDateString("pt-BR") : "";

    // um único tom → mostra "Todos" no lugar do ministrante
    const tonsHTML = tonsParaHTML(m);

    const obsLimpa = obsSemLinks(m.observacoes || "");
    const temYt    = obsTemYoutube(m.observacoes || "");
    const temSp    = obsTemSpotify(m.observacoes || "");
    const temCf    = obsTemCifra(m.observacoes || "");

    const div = document.createElement("div");
    div.className = "card card-editable";
    div.onclick = () => abrirView(m);

    const delBtn = admin
      ? `<button class="act-btn del" title="Excluir" onclick="event.stopPropagation();excluir('${m.id}')">✕</button>`
      : "";

    const tagsHTML = (temYt || temSp || temCf) ? `<div class="card-tags">
        ${temYt ? `<span class="card-ico" title="Tem vídeo no YouTube">${ICO_PLATAFORMA.youtube}</span>` : ""}
        ${temSp ? `<span class="card-ico" title="Tem áudio no Spotify">${ICO_PLATAFORMA.spotify}</span>` : ""}
        ${temCf ? `<span class="card-ico" title="Tem cifra">${ICO_PLATAFORMA.cifra}</span>` : ""}
      </div>` : "";

    div.innerHTML = `
      <div class="card-head">
        <p class="card-nome">${esc(m.nome)}</p>
        ${delBtn}
      </div>
      <div class="card-tons">${tonsHTML}</div>
      ${obsLimpa ? `<p class="card-obs">${esc(obsLimpa)}</p>` : ""}
      ${(data || tagsHTML) ? `<div class="card-foot">
        ${tagsHTML}
        ${data ? `<span class="card-date">${data}</span>` : ""}
      </div>` : ""}`;
    grid.appendChild(div);
  });
}

// ============================================================
//  Filtros
// ============================================================

// Texto comparável: sem acento, sem caixa, sem espaço sobrando.
// "coracao" acha "Coração" e "Coração" acha "coracao" — quem está
// no palco com o celular na mão não quer caçar o til no teclado.
//
// Estava definida duas vezes aqui dentro (no salvar e no
// confirmarLouvorCulto), só para barrar nome duplicado, e a busca
// não usava. Agora é uma só.
function normTexto(s) {
  return (s || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .trim().toLowerCase().replace(/\s+/g, " ");
}

function filtrar() {
  const b = normTexto(document.getElementById("busca").value);
  const m = document.getElementById("filtroMin").value;
  const t = document.getElementById("filtroTom").value;
  render(musicas.filter(x => {
    // pares efetivos: tom único vale para todos os ministrantes
    const pares = paresEfetivos(x);
    const tons  = pares.map(p => p.tom);
    const mins  = pares.map(p => p.min);
    return (
      (!b || normTexto(x.nome).includes(b)) &&
      (!m || mins.includes(m) || x.ministrante === m) &&
      (!t || tons.includes(t))
    );
  }));
}

function atualizarStats() {
  document.getElementById("totalMusicas").textContent = musicas.length;
  const todosOsTons = musicas.flatMap(m => deserializarPares(m.tom).map(p => p.tom));
  document.getElementById("totalTons").textContent = [...new Set(todosOsTons)].length;
}

function atualizarFiltroTons() {
  const sel  = document.getElementById("filtroTom");
  const cur  = sel.value;
  const tons = [...new Set(
    musicas.flatMap(m => deserializarPares(m.tom).map(p => p.tom))
  )].sort();
  sel.innerHTML = `<option value="">Tons</option>` +
    tons.map(t => `<option${t === cur ? " selected" : ""}>${t}</option>`).join("");
}

// ============================================================
//  Modal LEITURA (visualizar música)
// ============================================================

let viewMusicaId = null;

// marcação usada para identificar um link como cifra (independe do site)
const CIFRA_TAG = "[cifra]";

// extrai todas as URLs de cifra (marcadas com [cifra])
function extrairCifras(texto = "") {
  const re = /\[cifra\](https?:\/\/[^\s]+)/gi;
  const out = [];
  let m;
  while ((m = re.exec(texto)) !== null) out.push(m[1]);
  return out;
}

// extrai URLs comuns (YouTube, Spotify, etc.), ignorando as marcadas como cifra
function extrairLinks(texto = "") {
  // remove as ocorrências de [cifra]URL antes de varrer os demais links
  const semCifra = texto.replace(/\[cifra\]https?:\/\/[^\s]+/gi, "");
  const re = /(https?:\/\/[^\s]+)/gi;
  return semCifra.match(re) || [];
}

function ehYoutube(url) {
  return /(?:youtube\.com|youtu\.be)/i.test(url);
}

function ehSpotify(url) {
  return /(?:open\.spotify\.com|spotify\.link|spoti\.fi)/i.test(url);
}

// remove todos os links (comuns + cifras marcadas) do texto, deixando só o escrito
function obsSemLinks(texto = "") {
  let t = texto.replace(/\[cifra\]https?:\/\/[^\s]+/gi, "");
  extrairLinks(texto).forEach(url => { t = t.replace(url, ""); });
  return t.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

// true se a observação contém algum link do YouTube
function obsTemYoutube(texto = "") {
  return extrairLinks(texto).some(ehYoutube);
}

function obsTemSpotify(texto = "") {
  return extrairLinks(texto).some(ehSpotify);
}

function obsTemCifra(texto = "") {
  return extrairCifras(texto).length > 0;
}

// expandirTom=false mantém o par como veio (usado quando o tom vem de um culto)
function abrirView(m, expandirTom = true) {
  viewMusicaId = m.id;
  ajustarBotaoEdicaoView(!!m.id);

  document.getElementById("viewTitulo").textContent = m.nome || "Música";

  // tons + ministrantes
  document.getElementById("viewTons").innerHTML = tonsParaHTML(m, expandirTom);

  // observações
  const obs = (m.observacoes || "").trim();
  const obsEl = document.getElementById("viewObs");
  // separa links do texto: o texto exibido não mostra as URLs (só os botões abaixo)
  const links  = extrairLinks(obs);
  const cifras = extrairCifras(obs);
  const obsTexto = obsSemLinks(obs);

  if (obsTexto) {
    obsEl.textContent = obsTexto;
    obsEl.classList.remove("empty");
    document.getElementById("viewObsWrap").style.display = "";
  } else if (links.length || cifras.length) {
    // só tinha link na observação → esconde a seção de texto inteira
    document.getElementById("viewObsWrap").style.display = "none";
  } else {
    obsEl.textContent = "Sem observações.";
    obsEl.classList.add("empty");
    document.getElementById("viewObsWrap").style.display = "";
  }

  // botões formatados: cifras (fileira própria) + youtube/spotify (lado a lado) + outros
  const linksWrap = document.getElementById("viewLinksWrap");

  const cifraBtns = cifras.map((url, i) =>
    `<a class="view-yt-btn view-cf-btn" href="${esc(url)}" target="_blank" rel="noopener">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"/></svg>
        Abrir Cifra${cifras.length > 1 ? " " + (i + 1) : ""}
      </a>`
  ).join("");

  const ytUrl = links.find(ehYoutube);
  const spUrl = links.find(ehSpotify);

  const ytBtn = ytUrl
    ? `<a class="view-yt-btn view-mini" href="${esc(ytUrl)}" target="_blank" rel="noopener">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>
        YouTube
      </a>`
    : "";

  const spBtn = spUrl
    ? `<a class="view-yt-btn view-sp-btn view-mini" href="${esc(spUrl)}" target="_blank" rel="noopener">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.5 17.3a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.56-1.16a.75.75 0 1 1-.33-1.46c4.58-1.05 8.5-.6 11.67 1.34.35.22.46.68.25 1.03zm1.47-3.27a.94.94 0 0 1-1.29.31c-3.23-1.98-8.15-2.56-11.97-1.4a.94.94 0 1 1-.55-1.8c4.36-1.32 9.78-.68 13.49 1.6.44.27.58.85.32 1.29zm.13-3.4C15.73 8.45 8.4 8.2 4.62 9.35a1.12 1.12 0 1 1-.65-2.15c4.34-1.32 12.43-1.06 16.5 1.36a1.12 1.12 0 0 1-1.15 1.93z"/></svg>
        Spotify
      </a>`
    : "";

  // YouTube + Spotify juntos numa linha (se ao menos um existir)
  const linhaMidia = (ytBtn || spBtn)
    ? `<div class="view-links-row">${ytBtn}${spBtn}</div>`
    : "";

  // demais links (que não são youtube, spotify nem cifra) ficam full-width abaixo
  const outrosBtns = links
    .filter(url => !ehYoutube(url) && !ehSpotify(url))
    .map(url =>
      `<a class="view-yt-btn" href="${esc(url)}" target="_blank" rel="noopener">🔗 Abrir link</a>`
    ).join("");

  linksWrap.innerHTML = cifraBtns + linhaMidia + outrosBtns;

  document.getElementById("viewOverlay").classList.add("open");
}

// esconde/mostra o lápis conforme a música existir no repertório
function ajustarBotaoEdicaoView(temId) {
  const btn = document.getElementById("viewEditBtn");
  if (btn) btn.style.display = temId ? "" : "none";
}

function fecharView() {
  document.getElementById("viewOverlay").classList.remove("open");
  viewMusicaId = null;
}

function viewFecharFora(e) {
  if (e.target.id === "viewOverlay") fecharView();
}

// botão lápis dentro da leitura → abre edição
function editarDaLeitura() {
  const m = musicas.find(x => x.id == viewMusicaId);
  fecharView();
  if (m) abrirModal(m);
}

// abrir leitura a partir de um louvor do culto
function abrirViewCulto(chave, idx) {
  const l = cultos[chave]?.louvores?.[idx];
  if (!l) return;

  // tenta achar a música original pra puxar observações completas
  //  Pelo id e, se ele não existir mais (a música foi apagada e
  //  cadastrada de novo, por exemplo), pelo nome. Sem isso o culto
  //  abria uma cópia solta: sem lápis de editar e sem revisão.
  const original =
    (l.musica_id ? musicas.find(m => m.id == l.musica_id) : null) ||
    musicas.find(m => normTexto(m.nome) === normTexto(l.nome)) || null;

  if (original) {
    // mostra a música, mas destaca o tom/ministrante específico deste culto no topo
    const m = {
      ...original,
      tom: serializarPares([{ tom: l.tom, min: l.min }]),
    };
    // false: o tom aqui é o definido para este culto, não vira "Todos"
    abrirView(m, false);
  } else {
    // música não está mais no repertório: mostra só o que o louvor guarda
    abrirView({
      id: null,
      nome: l.nome,
      tom: serializarPares([{ tom: l.tom, min: l.min }]),
      observacoes: "",
    }, false);
  }
}

// ============================================================
//  Modal música
// ============================================================

function abrirModal(m = null) {
  if (!isAdmin()) {
    abrirLogin();
    return;
  }

  const pares = m ? paresParaEdicao(m.tom) : [];

  sessionStorage.setItem("tl_editor_vinculo", JSON.stringify({
    repertorioId: m?.id || null,
    titulo: m?.nome || "",
    tonsMinistrantes: pares,
    modo: m ? "editar" : "criar"
  }));

  const modo = m ? "editar" : "criar";
  window.location.href =
    "cifras-editor.html?origem=repertorio&modo=" + modo;
}

function editar(id) {
  const m = musicas.find(x => x.id == id);
  if (m) abrirModal(m);
}

function fecharModal() {
  document.getElementById("overlay").classList.remove("open");
  editandoId = null;
  tomMinList = [];
  cifraList  = [];
}

function fecharFora(e) {
  if (e.target.id === "overlay") fecharModal();
}

// ============================================================
//  Utils
// ============================================================

function setStatus(ok) {
  const p = document.getElementById("statusPill");
  p.className = "status-pill " + (ok ? "ok" : "err");
  document.getElementById("statusTxt").textContent = ok ? "Conectado" : "Offline";
}

function toast(msg, err = false) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className   = "toast show" + (err ? " err" : "");
  clearTimeout(t._t);
  t._t = setTimeout(() => { t.className = "toast"; }, 3200);
}

// aviso com um botão (ex.: "Desfazer"), que fica um pouco mais na tela
function toastAcao(msg, rotulo, acao, ms = 7000) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "toast-acao";
  b.textContent = rotulo;
  b.addEventListener("click", () => {
    clearTimeout(t._t);
    t.className = "toast";
    acao();
  }, { once: true });
  t.appendChild(b);
  t.className = "toast show com-acao";
  clearTimeout(t._t);
  t._t = setTimeout(() => { t.className = "toast"; }, ms);
}

// as aspas também: o esc() vai parar dentro de href="" e title=""
function esc(s = "") {
  return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
          .replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}

// Tom para mostrar na tela. O "m" do menor vai num <span> próprio:
// nasceu quando a fonte dos tons (Bebas Neue) não tinha minúscula.
// Com a Montserrat ele herda a fonte, mas o gancho fica para o CSS.
function tomHTML(t = "") {
  return esc(t).replace(/m$/, '<span class="tom-m">m</span>');
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    fecharModal();
    fecharLogin();
    fecharCultoModal();
    fecharView();
  }
});

// ============================================================
//  CULTOS
// ============================================================

const CULTOS_TABLE = "cultos";

// a lista mora em config.js agora: ela existia aqui e no
// culto-seletor.js, e adicionar um culto pedia editar as duas.
const CULTO_DEFS = CULTOS_FIX;

// estado indexado por OCORRÊNCIA, não por tipo:
//   { "domingo_noite@2026-09-20": { id, tipo, data, louvores:[], ... } }
// Antes era uma entrada por tipo, o que dava um slot único para
// "o próximo domingo à noite" — e obrigava a apagar a escala da
// semana passada para caber a nova.
let cultos = {};
let cultoChaveAtual = null;    // chave da ocorrência aberta no modal
let cultoMusicaSel = null;     // música escolhida da lista (aba "do repertório")
let cultoSecaoAtual = "principal"; // seção do item sendo adicionado

// seções de cada culto: lista principal, ofertório e pós-palavra
const SECAO_LABEL = {
  principal: "Louvores",
  ofertorio: "Ofertório",
  pos:       "Pós-palavra",
  ceia:      "Ceia",
};

// blocos de sempre, oferecidos como atalho ao abrir um bloco
const SECOES_PRONTAS = ["pos", "ceia", "ofertorio"];

// lê a lista de blocos guardada no banco: [{ id, nome }]
// (formato anterior: só os ids, ["pos", "ofertorio"])
function secoesValidas(lista) {
  if (!Array.isArray(lista)) return [];
  const out = [];
  lista.forEach(x => {
    const id = typeof x === "string" ? x : (x && x.id);
    if (!id || typeof id !== "string" || id === "principal" || out.some(o => o.id === id)) return;
    const nome = (x && typeof x === "object" && String(x.nome || "").trim()) || SECAO_LABEL[id] || id;
    out.push({ id, nome });
  });
  return out;
}

// blocos do culto, na ordem da tela: os abertos à mão (na ordem em
// que foram abertos) e depois os que só existem porque têm louvor
function secoesDoCulto(dados) {
  const out = secoesValidas(dados.secoes);
  (dados.louvores || []).forEach(l => {
    const id = secaoDoLouvor(l);
    if (id !== "principal" && !out.some(o => o.id === id)) out.push({ id, nome: SECAO_LABEL[id] || id });
  });
  return out;
}

function nomeDaSecao(dados, id) {
  if (id === "principal") return SECAO_LABEL.principal;
  const b = secoesDoCulto(dados).find(o => o.id === id);
  return b ? b.nome : (SECAO_LABEL[id] || id);
}

// posição do bloco na tela (o principal vem antes de todos)
function ordemDaSecao(dados, id) {
  if (id === "principal") return -1;
  const i = secoesDoCulto(dados).findIndex(o => o.id === id);
  return i < 0 ? 999 : i;
}

// em qual bloco um louvor salvo está (compatível com o formato antigo,
// em que o bloco era uma marca pos/ceia/ofertorio no louvor)
function secaoDoLouvor(l) {
  if (l.bloco)     return String(l.bloco);
  if (l.ofertorio) return "ofertorio";
  if (l.pos)       return "pos";
  if (l.ceia)      return "ceia";
  return "principal";
}

// marca o louvor como sendo de um bloco (ou do principal)
function porNoBloco(l, id) {
  delete l.bloco; delete l.ofertorio; delete l.pos; delete l.ceia;
  if (!id || id === "principal") return l;
  l.bloco = id;
  if (id === "ofertorio") l.ofertorio = true;  // marcas de antes, para
  if (id === "pos")       l.pos = true;        // quem ainda as lê
  if (id === "ceia")      l.ceia = true;
  return l;
}

// A Ceia é no primeiro domingo do mês: dia da semana domingo e
// data até o dia 7 (só o primeiro domingo cai nessa faixa).
function ehPrimeiroDomingo(d) {
  return d.getDay() === 0 && d.getDate() <= 7;
}

// próxima data (>= base) que cai no dia da semana indicado (base padrão = hoje)
function proximaData(diaSemana, base = new Date()) {
  const d = new Date(base);
  d.setHours(0, 0, 0, 0);
  const diff = (diaSemana - d.getDay() + 7) % 7; // 0 = no próprio dia
  d.setDate(d.getDate() + diff);
  return d;
}

function formatarDataCulto(d) {
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

// data (YYYY-MM-DD em horário local) — ordenável como string e comparável por dia
function isoDia(d) {
  const y  = d.getFullYear();
  const m  = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

// a data agora vem da própria chave da ocorrência. Antes era
// sempre "a próxima vez que cai nesse dia da semana", o que
// gravava a data errada ao escalar dois domingos à frente.
function dataDaChave(chave) {
  return String(chave).split("@")[1] || isoDia(new Date());
}

// devolve (criando se preciso) o registro local de uma ocorrência.
// Culto fixo só ganha linha no banco quando alguém escala algo nele.
function cultoGarantir(chave) {
  if (cultos[chave]) return cultos[chave];
  const [tipo, data] = String(chave).split("@");
  const fixo = CULTO_DEFS.find(d => d.tipo === tipo);
  cultos[chave] = {
    id: null,
    tipo,
    data: data || isoDia(new Date()),
    nome: fixo ? null : "Culto",
    hora: fixo ? null : "19:00",
    cancelado: false,
    louvores: [],
    secoes: [],
    ministrante: "",
    ministrante_data: null,
    atualizado_em: null,
  };
  return cultos[chave];
}

// "há X" legível a partir de um timestamp ISO (atualizado_em)
function tempoRelativo(iso) {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (isNaN(t)) return "";
  const seg = Math.floor((Date.now() - t) / 1000);
  if (seg < 45)  return "agora mesmo";
  const min = Math.round(seg / 60);
  if (min < 60)  return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24)    return h === 1 ? "há 1 hora" : `há ${h} horas`;
  const dias = Math.floor(h / 24);
  if (dias === 1) return "ontem";
  if (dias < 7)  return `há ${dias} dias`;
  return "em " + new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

// monta o texto da lista de um culto, pronto pra mandar no WhatsApp
function textoCultoParaCopiar(oc, dados) {
  const louvores   = dados.louvores || [];
  const principais = louvores.filter(l => secaoDoLouvor(l) === "principal");
  const dataStr    = formatarDataCulto(calData(oc.data));

  const linhaMusica = l => `${l.nome} — ${l.tom || "—"}`;

  const linhas = [`*${oc.dia} — ${dataStr}*`];
  if (dados.ministrante) linhas.push(`Ministrante: ${dados.ministrante}`);
  linhas.push("");
  // a numeração segue pelo culto inteiro: o bloco só diz o momento
  let n = 0;
  principais.forEach(l => linhas.push(`${++n}. ${linhaMusica(l)}`));
  secoesDoCulto(dados).forEach(b => {
    const doBloco = louvores.filter(l => secaoDoLouvor(l) === b.id);
    if (!doBloco.length) return;
    linhas.push("", `${b.nome}:`);
    doBloco.forEach(l => linhas.push(`${++n}. ${linhaMusica(l)}`));
  });
  linhas.push("", "Cifras e tons: https://louvores.invbotafogo.com.br");
  return linhas.join("\n");
}

// copia texto pra área de transferência.
// tenta o método síncrono primeiro: mantém o "gesto" do clique e funciona em file:// e http.
// se falhar, tenta a Clipboard API moderna (precisa de contexto seguro / https).
function copiarTexto(texto) {
  try {
    const ta = document.createElement("textarea");
    ta.value = texto;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, texto.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    if (ok) return Promise.resolve(true);
  } catch (e) { /* tenta a API moderna abaixo */ }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(texto).then(() => true).catch(() => false);
  }
  return Promise.resolve(false);
}

// clique no botão "Compartilhar" de um culto.
// no celular abre a janela de compartilhar do sistema (WhatsApp,
// Telegram…); onde ela não existe, copia a lista.
async function copiarCulto(chave) {
  const oc    = calOcorrenciaPorChave(chave);
  const dados = cultos[chave];
  if (!oc || !dados || !(dados.louvores || []).length) {
    toast("Nada para compartilhar ainda.", true);
    return;
  }
  const texto = textoCultoParaCopiar(oc, dados);
  const celular = matchMedia("(pointer: coarse)").matches;
  if (celular && navigator.share) {
    try {
      await navigator.share({ text: texto });
      return;
    } catch (e) {
      // fechou a janela sem escolher: nada a fazer
      if (e.name === "AbortError") return;
    }
  }
  const ok = await copiarTexto(texto);
  toast(ok ? "Lista copiada ✓" : "Não consegui copiar — copie manualmente.", !ok);
}


function montarCultos(rows) {
  cultos = {};
  rows.forEach(r => {
    const raw = typeof r.louvores === "string"
      ? (() => { try { return JSON.parse(r.louvores); } catch { return []; } })()
      : (r.louvores || []);
    // formato antigo: array de louvores. formato novo: { ministrante, ministrante_data, itens: [...] }
    let lista = [], ministrante = "", ministranteData = null, secoes = [];
    if (Array.isArray(raw)) {
      lista = raw;
    } else if (raw && typeof raw === "object") {
      lista = Array.isArray(raw.itens) ? raw.itens : [];
      ministrante = raw.ministrante || "";
      ministranteData = raw.ministrante_data || null;
      secoes = secoesValidas(raw.secoes);
    }
    // linha sem data é de antes da migração: adota a data do
    // último louvor que ela guarda
    const data = r.data
      || lista.map(l => l.data).filter(Boolean).sort().pop()
      || isoDia(new Date());

    cultos[`${r.tipo}@${data}`] = {
      id: r.id,
      tipo: r.tipo,
      data,
      nome: r.nome || null,
      hora: r.hora || null,
      cancelado: !!r.cancelado,
      louvores: lista,
      secoes,
      ministrante,
      ministrante_data: ministranteData,
      atualizado_em: r.atualizado_em || null,
    };
  });
}

async function carregarCultos() {
  //  Abertura da página: desenha com a cópia enquanto o banco responde.
  let copia = null;
  if (!cultosDoBanco) {
    const c = copiaLer(CULTOS_TABLE);
    if (Array.isArray(c)) {
      copia = JSON.stringify(c);
      montarCultos(c);
      renderCultos();
    }
  }

  try {
    const rows = await req(`${CULTOS_TABLE}`) || [];
    cultosDoBanco = true;
    copiaGuardar(CULTOS_TABLE, rows);
    if (copia !== null && JSON.stringify(rows) === copia) return;
    montarCultos(rows);
  } catch (e) {
    // tabela sem as colunas novas ou fora do ar: a tela abre vazia
    // em vez de travar (ou fica a cópia, se havia uma)
    console.error("Cultos:", e);
    if (copia !== null) return;
    cultos = {};
  }
  renderCultos();
}

// formato salvo no banco: { ministrante, ministrante_data, itens }
// guarda o escalado e a data do culto dele junto da lista, sem coluna nova
function serializarLouvores(dados) {
  return {
    ministrante: dados.ministrante || "",
    ministrante_data: dados.ministrante_data || "",
    itens: dados.louvores || [],
    // blocos abertos à mão; um bloco que tem louvor também fica
    // guardado, para não sumir quando o último louvor sair dele
    secoes: secoesDoCulto(dados),
  };
}

// A limpeza automática saiu daqui. Ela existia porque cada tipo de
// culto tinha uma linha só: para caber a escala deste domingo era
// preciso apagar a do domingo passado. Agora cada ocorrência tem a
// sua linha, e o que passou fica guardado — é o que responde
// "quando foi a última vez que cantamos essa?".

// markup de uma linha de louvor (reutilizado nas duas seções: principal e ofertório)
// recebe o índice ORIGINAL dentro de cultos[chave].louvores para remover/abrir corretamente
function louvorRowHTML(chave, l, i) {
  // vizinhos da MESMA seção: as setas só trocam de lugar dentro dela
  const lista = (cultos[chave] && cultos[chave].louvores) || [];
  const mesma = lista.map((x, j) => j).filter(j => secaoDoLouvor(lista[j]) === secaoDoLouvor(l));
  const pos = mesma.indexOf(i);
  const ordem = mesma.length > 1 ? `
      <div class="culto-louvor-ordem">
        <button title="Subir" aria-label="Subir ${esc(l.nome)}" ${pos <= 0 ? "disabled" : ""}
          onclick="event.stopPropagation();moverLouvorCulto('${chave}',${i},-1)">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg></button>
        <button title="Descer" aria-label="Descer ${esc(l.nome)}" ${pos >= mesma.length - 1 ? "disabled" : ""}
          onclick="event.stopPropagation();moverLouvorCulto('${chave}',${i},1)">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>
      </div>` : "";
  return `
    <div class="culto-louvor">
      <div class="culto-louvor-info culto-louvor-click"
           onclick="abrirViewCulto('${chave}',${i})" title="Ver detalhes">
        <span class="culto-louvor-badge">${tomHTML(l.tom || "—")}</span>
        <div class="culto-louvor-txt">
          <div class="culto-louvor-nome">${esc(l.nome)}</div>
        </div>
      </div>${ordem}
      <button class="culto-louvor-rm" title="Remover" aria-label="Remover ${esc(l.nome)}"
        onclick="event.stopPropagation();removerLouvorCulto('${chave}',${i})">✕</button>
    </div>`;
}

function renderCultos() {
  const grid = document.getElementById("cultosGrid");
  if (!grid) return;
  grid.innerHTML = "";

  // as colunas são os cultos do dia escolhido no calendário
  const ocs = (typeof calOcorrenciasVisiveis === "function") ? calOcorrenciasVisiveis() : [];
  grid.classList.toggle("solo", ocs.length === 1);

  if (!ocs.length) {
    grid.innerHTML = `<div class="culto-empty">Nenhum culto neste dia.</div>`;
    return;
  }

  ocs.forEach(def => {
    const chave    = def.key;
    const dados    = cultos[chave] || { louvores: [] };
    const louvores = dados.louvores || [];
    const dataStr  = formatarDataCulto(calData(def.data));

    // separa por bloco, preservando o índice original de cada louvor
    const principais = [];
    const porBloco = {};
    louvores.forEach((l, i) => {
      const id = secaoDoLouvor(l);
      if (id === "principal") principais.push({ l, i });
      else (porBloco[id] = porBloco[id] || []).push({ l, i });
    });

    // os blocos só existem quando a equipe abre cada um neste culto
    // (ou quando já há louvor neles); cada um tem o nome que a
    // equipe deu
    const blocos = secoesDoCulto(dados);
    const seta = d => d < 0
      ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>`
      : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`;
    const blocosHTML = blocos.map((b, k) => {
      const itens = porBloco[b.id] || [];
      const corpo = itens.length
        ? itens.map(x => louvorRowHTML(chave, x.l, x.i)).join("")
        : `<div class="culto-empty">Nenhum louvor em ${esc(b.nome)}.</div>`;
      // setas trocam o bloco de lugar: a ordem da tela é a ordem do
      // culto, e é a que vai no texto de compartilhar
      const ordem = blocos.length > 1 ? `
          <span class="culto-secao-ordem">
            <button title="Subir" aria-label="Subir o bloco ${esc(b.nome)}" ${k === 0 ? "disabled" : ""}
              onclick="moverBloco('${chave}','${b.id}',-1)">${seta(-1)}</button>
            <button title="Descer" aria-label="Descer o bloco ${esc(b.nome)}" ${k === blocos.length - 1 ? "disabled" : ""}
              onclick="moverBloco('${chave}','${b.id}',1)">${seta(1)}</button>
          </span>` : "";
      const podeFechar = itens.length ? "" : `
          <button class="culto-secao-rm" onclick="fecharBloco('${chave}','${b.id}')"
            title="Tirar o bloco ${esc(b.nome)}" aria-label="Tirar o bloco ${esc(b.nome)}">×</button>`;
      return `
      <div class="culto-secao culto-secao-${b.id}" data-secao="${b.id}">
        <div class="culto-secao-label"><span class="culto-secao-nome">${esc(b.nome)}</span>${ordem}${podeFechar}</div>
        <div class="culto-secao-bd">${corpo}</div>
        <button class="culto-add-btn culto-add-secao" onclick="abrirCultoModal('${chave}','${b.id}')">+ Adicionar em ${esc(b.nome)}</button>
      </div>`;
    }).join("");

    const prontas = SECOES_PRONTAS.filter(id => !blocos.some(b => b.id === id));
    const addBlocoHTML = `
      <div class="culto-blocos">
        <button class="culto-add-btn culto-add-bloco" onclick="alternarBlocos(this)">+ Adicionar bloco</button>
        <div class="culto-blocos-opcoes">
          ${prontas.map(id => `<button class="culto-bloco-opcao" onclick="abrirBloco('${chave}','${id}')">${SECAO_LABEL[id]}</button>`).join("")}
          <form class="culto-bloco-form" onsubmit="event.preventDefault();abrirBloco('${chave}',null,this.nome.value)">
            <input name="nome" type="text" maxlength="40" autocomplete="off"
              placeholder="${prontas.length ? "Ou escreva o nome do bloco" : "Nome do bloco"}" aria-label="Nome do bloco">
            <button type="submit">Abrir</button>
          </form>
        </div>
      </div>`;

    const itensHTML = principais.length
      ? principais.map(x => louvorRowHTML(chave, x.l, x.i)).join("")
      : `<div class="culto-empty">Nenhum louvor adicionado.</div>`;

    const col = document.createElement("div");
    col.className = "culto-col";
    // a coluna carrega sua ocorrência: antes o culto era descoberto
    // pela POSIÇÃO da coluna, o que passaria a mostrar a escala errada
    col.dataset.cultoKey = chave;

    const atualizadoStr = tempoRelativo(dados.atualizado_em);
    const metaHTML = louvores.length
      ? `<div class="culto-col-meta">
           <span class="culto-atualizado">${atualizadoStr ? "Atualizado " + atualizadoStr : ""}</span>
           <button class="culto-copy-btn" onclick="copiarCulto('${chave}')" title="Compartilhar a lista do culto">
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
             Compartilhar
           </button>
         </div>`
      : "";

    // ministrante escalado do culto: select pra admin, texto pra quem só visualiza
    const escalado = dados.ministrante || "";
    const chipEscalado = CHIP_CLASS[escalado] || "";
    const optsEscalado = MINISTRANTES.map(m =>
      `<option${m === escalado ? " selected" : ""}>${m}</option>`).join("");
    const escalaHTML = `
      <div class="culto-escala">
        <span class="culto-escala-label">Ministrante</span>
        <select class="culto-escala-sel" onchange="definirEscalado('${chave}', this.value)">
          <option value="">— escalar —</option>
          ${optsEscalado}
        </select>
        <span class="culto-escala-nome ${escalado ? chipEscalado : "culto-escala-vazio"}">${escalado || "A definir"}</span>
      </div>`;

    col.innerHTML = `
      <div class="culto-col-hd">
        <div class="culto-col-hd-left">
          <div class="culto-col-titulo-row">
            <span class="culto-col-titulo">${def.titulo}</span>
            <span class="culto-col-data">${dataStr}</span>
          </div>
          <div class="culto-col-dia">${def.dia}</div>
        </div>
        <span class="culto-col-count">${louvores.length} ${louvores.length === 1 ? "louvor" : "louvores"}</span>
      </div>
      ${escalaHTML}
      <div class="culto-col-bd">${itensHTML}</div>
      <button class="culto-add-btn" onclick="abrirCultoModal('${chave}')">+ Adicionar louvor</button>
      ${blocosHTML}
      ${addBlocoHTML}
      ${metaHTML}`;
    grid.appendChild(col);
  });
}

// ── persistência ──────────────────────────────────────────────
async function salvarCulto(chave) {
  const dados = cultoGarantir(chave);
  const agora = new Date().toISOString();
  const louvoresSerial = serializarLouvores(dados);

  const campos = {
    louvores: louvoresSerial,
    atualizado_em: agora,
    cancelado: !!dados.cancelado,
  };
  // nome e hora só existem em culto eventual
  if (dados.nome != null) campos.nome = dados.nome;
  if (dados.hora != null) campos.hora = dados.hora;

  try {
    if (dados.id) {
      await req(`${CULTOS_TABLE}?id=eq.${dados.id}`, {
        method: "PATCH",
        body: JSON.stringify(campos),
      });
    } else {
      const novo = await req(CULTOS_TABLE, {
        method: "POST",
        body: JSON.stringify({ tipo: dados.tipo, data: dados.data, ...campos }),
      });
      if (novo && novo[0]) dados.id = novo[0].id;
    }
    dados.atualizado_em = agora;
    return true;
  } catch (e) {
    console.error(e);
    toast("Erro ao salvar o culto. Verifique a tabela no Supabase.", true);
    return false;
  }
}

// define/troca o ministrante escalado de um culto
async function definirEscalado(chave, valor) {
  if (!isAdmin()) { toast("Faça login para editar.", true); return; }
  const dados = cultoGarantir(chave);
  const anterior = dados.ministrante || "";
  const anteriorData = dados.ministrante_data || null;
  if (valor === anterior) return;
  dados.ministrante = valor;
  // a escala pertence a esta ocorrência, e só a ela
  dados.ministrante_data = valor ? dataDaChave(chave) : null;
  renderCultos();
  const ok = await salvarCulto(chave);
  if (ok) {
    toast(valor ? `Escalado: ${valor} ✓` : "Ministrante removido ✓");
  } else {
    dados.ministrante = anterior; // desfaz em caso de erro
    dados.ministrante_data = anteriorData;
    renderCultos();
  }
}

// mostra/esconde a escolha de bloco e põe o cursor no nome
function alternarBlocos(btn) {
  const caixa = btn.parentNode;
  caixa.classList.toggle("aberto");
  const inp = caixa.querySelector("input");
  if (caixa.classList.contains("aberto") && inp) inp.focus();
}

// abre um bloco neste culto (só nele) e já oferece o primeiro louvor.
// `id` é um dos prontos (pos/ceia/ofertorio); sem id, `nome` é o
// que a equipe escreveu
async function abrirBloco(chave, id, nome) {
  if (!isAdmin()) { abrirLogin(); return; }
  const dados = cultoGarantir(chave);
  const lista = secoesDoCulto(dados);
  nome = String(nome || "").trim().replace(/\s+/g, " ").slice(0, 40);
  const igual = (a, b) => a.localeCompare(b, "pt", { sensitivity: "base" }) === 0;
  if (!id) {
    if (!nome) { toast("Escreva o nome do bloco.", true); return; }
    // "ofertório" escrito à mão é o bloco pronto, não um novo
    const pronto = SECOES_PRONTAS.find(p => igual(SECAO_LABEL[p], nome));
    if (pronto) id = pronto;
    else if (lista.some(b => igual(b.nome, nome))) {
      toast(`Já existe o bloco "${nome}" neste culto.`, true); return;
    } else id = "b" + Date.now().toString(36);
  }
  if (!SECOES_PRONTAS.includes(id) && !/^b[a-z0-9]+$/.test(id)) return;
  if (lista.some(b => b.id === id)) { abrirCultoModal(chave, id); return; }

  const antes = dados.secoes;
  dados.secoes = [...lista, { id, nome: SECAO_LABEL[id] || nome }];
  renderCultos();
  abrirCultoModal(chave, id);
  const ok = await salvarCulto(chave);
  if (!ok) { dados.secoes = antes; renderCultos(); }
}

// troca o bloco de lugar com o vizinho (dir = -1 sobe, 1 desce)
async function moverBloco(chave, id, dir) {
  if (!isAdmin()) { toast("Faça login para editar.", true); return; }
  const dados = cultoGarantir(chave);
  const lista = secoesDoCulto(dados);
  const i = lista.findIndex(b => b.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= lista.length) return;
  const antes = dados.secoes;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  dados.secoes = lista;
  renderCultos();
  const ok = await salvarCulto(chave);
  if (!ok) { dados.secoes = antes; renderCultos(); }
}

// tira um bloco vazio do cartão
async function fecharBloco(chave, id) {
  if (!isAdmin()) { toast("Faça login para editar.", true); return; }
  const dados = cultoGarantir(chave);
  if ((dados.louvores || []).some(l => secaoDoLouvor(l) === id)) return;
  const antes = dados.secoes;
  dados.secoes = secoesDoCulto(dados).filter(b => b.id !== id);
  renderCultos();
  const ok = await salvarCulto(chave);
  if (!ok) { dados.secoes = antes; renderCultos(); }
}

async function removerLouvorCulto(chave, idx) {
  if (!isAdmin()) { toast("Faça login para editar.", true); return; }
  if (!cultos[chave]) return;
  const [tirado] = cultos[chave].louvores.splice(idx, 1);
  renderCultos();
  const ok = await salvarCulto(chave);
  if (!ok || !tirado) return;

  // um toque torto no ✕ não custa o louvor: dá para voltar atrás
  toastAcao(`"${tirado.nome}" removido`, "Desfazer", async () => {
    const lista = cultos[chave].louvores;
    lista.splice(Math.min(idx, lista.length), 0, tirado);
    renderCultos();
    if (await salvarCulto(chave)) toast("Louvor de volta ✓");
  });
}

// troca o louvor de lugar com o vizinho da mesma seção
async function moverLouvorCulto(chave, idx, dir) {
  if (!isAdmin()) { toast("Faça login para editar.", true); return; }
  const lista = cultos[chave] && cultos[chave].louvores;
  if (!lista || !lista[idx]) return;
  const secao = secaoDoLouvor(lista[idx]);
  let j = idx + dir;
  while (j >= 0 && j < lista.length && secaoDoLouvor(lista[j]) !== secao) j += dir;
  if (j < 0 || j >= lista.length) return;

  [lista[idx], lista[j]] = [lista[j], lista[idx]];
  renderCultos();
  if (!(await salvarCulto(chave))) {
    [lista[idx], lista[j]] = [lista[j], lista[idx]];   // volta se não gravou
    renderCultos();
  }
}

// ── modal de adicionar louvor ─────────────────────────────────
function abrirCultoModal(chave, secao = "principal") {
  if (!isAdmin()) { abrirLogin(); return; }
  cultoChaveAtual = chave;
  cultoMusicaSel = null;
  const dadosCulto = cultoGarantir(chave);
  cultoSecaoAtual = secoesDoCulto(dadosCulto).some(b => b.id === secao) ? secao : "principal";

  const oc = calOcorrenciaPorChave(chave);
  const tituloSecao = cultoSecaoAtual === "principal" ? "Adicionar" : nomeDaSecao(dadosCulto, cultoSecaoAtual);
  document.getElementById("cultoModalTitulo").textContent =
    `${tituloSecao} · ${oc ? oc.titulo : "Culto"}`;

  // reset campos
  document.getElementById("cBuscaMusica").value = "";
  document.getElementById("cNovoNome").value = "";
  document.getElementById("cNovoTom").value = "";
  document.getElementById("cNovoMin").value = "";
  document.getElementById("cTomEscolhido").value = "";
  document.getElementById("cultoTomWrap").style.display = "none";

  cultoTab("escolher");
  filtrarMusicasCulto();

  document.getElementById("cultoOverlay").classList.add("open");
}

function fecharCultoModal() {
  document.getElementById("cultoOverlay").classList.remove("open");
  cultoChaveAtual = null;
  cultoMusicaSel = null;
  cultoSecaoAtual = "principal";
}

function cultoFecharFora(e) {
  if (e.target.id === "cultoOverlay") fecharCultoModal();
}

function cultoTab(qual) {
  const escolher = qual === "escolher";
  document.getElementById("tabEscolher").classList.toggle("active", escolher);
  document.getElementById("tabCriar").classList.toggle("active", !escolher);
  document.getElementById("cultoPaneEscolher").style.display = escolher ? "" : "none";
  document.getElementById("cultoPaneCriar").style.display    = escolher ? "none" : "";
}

// lista de músicas do repertório (aba "do repertório")
function filtrarMusicasCulto() {
  const termo = normTexto(document.getElementById("cBuscaMusica").value);
  const list  = document.getElementById("cultoMusicaList");

  // sem busca, lista vazia (não despeja o repertório inteiro)
  if (!termo) {
    list.innerHTML = `<div class="culto-empty">Digite para buscar uma música.</div>`;
    return;
  }

  const filtradas = musicas
    .filter(m => normTexto(m.nome).includes(termo))
    .slice(0, 40);

  list.innerHTML = filtradas.length
    ? filtradas.map(m =>
        `<div class="culto-musica-opt" data-id="${m.id}" onclick="selecionarMusicaCulto('${m.id}')">${esc(m.nome)}</div>`
      ).join("")
    : `<div class="culto-empty">Nenhuma música encontrada.</div>`;
}

// ao escolher uma música do repertório, o tom já entra sozinho de acordo
// com o ministrante ESCALADO neste culto (se houver um tom pra ele).
function selecionarMusicaCulto(id) {
  const m = musicas.find(x => x.id == id);
  if (!m) return;
  cultoMusicaSel = m;

  document.querySelectorAll("#cultoMusicaList .culto-musica-opt").forEach(el => {
    el.classList.toggle("sel", el.dataset.id == id);
  });

  const pares = deserializarPares(m.tom);
  const tonsUnicos = [...new Set(pares.map(p => p.tom).filter(Boolean))];
  const sel = document.getElementById("cTomEscolhido");
  sel.innerHTML = `<option value="">Tom</option>` +
    tonsUnicos.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
  sel.onchange = null;

  // ministrante escalado para este culto (definido no topo da coluna)
  const escalado = cultos[cultoChaveAtual]?.ministrante || "";
  let tomAuto = "";

  if (escalado) {
    // acha o par cujo tom vale pra esse ministrante (real ou "Todos")
    const par = pares.find(p => {
      const reais = minsReaisDoPar(p, pares);
      return reais === null || reais.includes(escalado);
    });
    if (par) tomAuto = par.tom;
  }

  // fallback: só há um tom cadastrado
  if (!tomAuto && tonsUnicos.length === 1) tomAuto = tonsUnicos[0];

  sel.value = tomAuto;
  document.getElementById("cultoTomWrap").style.display = "";
}

// confirmar adição (das duas abas)
async function confirmarLouvorCulto() {
  if (!isAdmin()) { toast("Faça login para editar.", true); return; }
  const criando = document.getElementById("tabCriar").classList.contains("active");

  let nome, tom, min = "", musicaId = null;

  if (criando) {
    nome = document.getElementById("cNovoNome").value.trim();
    tom  = document.getElementById("cNovoTom").value;
    min  = document.getElementById("cNovoMin").value; // usado só pro cadastro no repertório
    if (!nome) { toast("Preencha o nome da música.", true); return; }
    if (!tom || !min) { toast("Selecione tom e ministrante.", true); return; }
  } else {
    if (!cultoMusicaSel) { toast("Escolha uma música.", true); return; }
    nome = cultoMusicaSel.nome;
    tom  = document.getElementById("cTomEscolhido").value;
    musicaId = cultoMusicaSel.id;
    if (!tom) { toast("Selecione o tom.", true); return; }
  }

  const btn = document.getElementById("btnAddLouvor");
  btn.disabled = true; btn.textContent = "Salvando...";

  try {
    // se criou nova, salva também no repertório geral — mas evita duplicar
    if (criando) {
      const existente = musicas.find(m => normTexto(m.nome) === normTexto(nome));

      if (existente) {
        // já existe no repertório → reaproveita, não cria duplicata
        musicaId = existente.id;
        nome = existente.nome; // usa o nome já cadastrado
        toast(`"${nome}" já existia — usando o do repertório.`);
      } else {
        // nasce com um tom só → já grava a tag "Todos", guardando o nome real
        const tomStr = serializarPares(normalizarParesParaSalvar([{ tom, mins: [min] }]));
        const nova = await req(TABLE, {
          method: "POST",
          body: JSON.stringify({ nome, tom: tomStr, ministrante: min, observacoes: "" }),
        });
        if (nova && nova[0]) musicaId = nova[0].id;
      }
    }

    // adiciona ao culto na seção em que o modal foi aberto
    // "data" = dia desta ocorrência, lido da chave
    // obs.: o ministrante agora é por culto (escalado no topo), não por louvor
    const item = porNoBloco({ musica_id: musicaId, nome, tom, data: dataDaChave(cultoChaveAtual) }, cultoSecaoAtual);
    cultoGarantir(cultoChaveAtual).louvores.push(item);
    const ok = await salvarCulto(cultoChaveAtual);

    if (ok) {
      renderCultos();
      if (criando) await carregar(); // atualiza repertório/stats
      toast(cultoSecaoAtual === "principal"
        ? "Louvor adicionado ✓"
        : `Adicionado em ${nomeDaSecao(cultoGarantir(cultoChaveAtual), cultoSecaoAtual)} ✓`);
      fecharCultoModal();
    } else {
      // desfaz se falhou
      cultos[cultoChaveAtual].louvores.pop();
    }
  } catch (e) {
    console.error(e);
    toast("Erro ao adicionar louvor.", true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Adicionar";
  }
}

// ============================================================
//  Busca fixa (sombra ao grudar)
// ============================================================

// detecta quando a busca grudou no topo, para aplicar sombra
function onScrollBusca() {
  const mobile = window.innerWidth <= 768;
  const alvo   = document.querySelector(mobile ? ".search-row" : ".toolbar");
  const outro  = document.querySelector(mobile ? ".toolbar" : ".search-row");
  if (outro) outro.classList.remove("stuck");
  if (!alvo) return;
  const limite = window.innerWidth <= 480 ? 57 : 65;
  const grudou = alvo.getBoundingClientRect().top <= limite;
  alvo.classList.toggle("stuck", grudou);
}

window.addEventListener("scroll", onScrollBusca, { passive: true });
window.addEventListener("resize", onScrollBusca);

// ── Init ──────────────────────────────────────────────────────
aplicarEstadoAuth();
onScrollBusca();

//  Em paralelo, não em fila: os cultos respondem em ~100ms e o
//  repertório em ~800ms, e esperar um pelo outro deixava a página
//  em branco à toa.
//
//  Só que o disparo espera o DOMContentLoaded de propósito: os
//  arquivos carregados depois deste (paginas.js) trocam o que
//  cada página faz — sem a espera, a busca sairia antes da troca
//  e a página do repertório voltaria a buscar cultos.
function iniciar() {
  return Promise.all([
    carregar(),        // repertório
    carregarCultos(),  // cultos
  ]);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciar);
} else {
  iniciar();
}
// Sem zoom de pinça nem de toque duplo no iPhone (o Safari ignora o
// user-scalable=no do viewport; estes dois eventos são o que resta).
document.addEventListener("gesturestart", e => e.preventDefault(), { passive: false });
let ultimoToque = 0;
document.addEventListener("touchend", e => {
  const agora = Date.now();
  if (agora - ultimoToque < 300 && !e.target.closest("input, textarea, select, button, a")) e.preventDefault();
  ultimoToque = agora;
}, { passive: false });
