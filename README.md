# 🎵 Tom Louvores — INVB

Repertório do louvor da Igreja Nova Vida de Botafogo: músicas, tons, ministrantes, cifras e a escala dos cultos, num lugar só.

No ar em **https://louvores.invbotafogo.com.br**

---

## Como o site funciona

- **Site estático**: HTML, CSS e JavaScript puro, sem build e sem servidor próprio. O que está na `main` é o que vai para o ar.
- **Hospedagem**: GitHub Pages. O arquivo `CNAME` aponta o domínio. Depois de um `git push`, o site atualiza sozinho em um ou dois minutos.
- **Dados**: Supabase (tabelas `musicas`, `cultos` e `sugestoes`). O site fala com ele pela chave pública (anon), que fica no `js/config.js` — essa chave pode ficar no código. **A chave secreta (service_role) nunca entra aqui.**
- **Escala mensal dos ministrantes**: lida do Firebase (projeto `escala-lideres`), também configurado no `js/config.js`.
- **Login**: Supabase Auth. Só entra quem tem senha **e** está na tabela `cifras_admins`; o login vale o dia inteiro no aparelho (`js/login-dia.js`).
- **Funciona offline**: o `sw.js` guarda os arquivos no celular. Toda vez que mudar algum arquivo do site, aumente o número em `const CACHE = "tom-louvores-vNN"` no `sw.js`, senão quem já abriu o site continua vendo a versão antiga. O número que está rodando de fato em cada aparelho aparece no pé do **menu** (☰), como `v161`; tocar nele procura atualização.

---

## 🎸 Leitor de cifras

- **Mapa da música**: as partes entre colchetes (`[Intro]`, `[Refrão]`), os riffs (`Riff 2` numa linha de acordes) e rótulos como `Solo:` viram botões no topo do leitor. Um toque leva até ali e o botão fica marcado.
- **Comentários**: linha que começa com `//` é comentário de quem escreveu a cifra. Aparece apagada e nunca vira botão. Ex.: `// no final sobe meio tom`.
- **1 ou 2 colunas** (tablet e computador): em 2 colunas a cifra vira páginas do tamanho da tela. Vira com toque nas laterais, arrasto, pedal Bluetooth ou teclado (PageDown / espaço / ↓).

---

## 📤 Compartilhar

- **Lista do culto**: o botão **Compartilhar** de cada culto abre a janela de compartilhar do celular (WhatsApp, Telegram…). No computador, ele copia a lista. A mensagem sai assim:

  ```
  *Domingo · Manhã — 26/10*
  Ministrante: Daniela

  1. Nome da música — G
  2. Outra música — D

  Ofertório:
  - Música do ofertório — A

  Cifras e tons: https://louvores.invbotafogo.com.br
  ```

- **Prévia do link**: quem manda o endereço do site no WhatsApp ou no Instagram vê o V dourado no fundo preto, com o nome e a descrição da página (`img/compartilhar.png`, 1200×630, e as tags `og:` no `<head>` de cada página). O WhatsApp guarda a prévia antiga por um tempo; se não mudar, mande o link com `?v=2` no final.

---

## 📱 Ícone do app

O ícone do app instalado tem fundo preto e fica em arquivos próprios (não use o `logo2.png`, que é transparente: o Android põe fundo branco nele):

| Arquivo | Onde aparece |
|---|---|
| `img/icone-192.png`, `img/icone-512.png` | app instalado e avisos do chat |
| `img/icone-maskable-512.png` | Android (logo menor, para caber no círculo/gota do sistema) |
| `img/apple-touch-icon.png` | iPhone (180×180) |
| `img/favicon-48.png` | aba do navegador |

Quem já tinha instalado o app pode continuar vendo o ícone antigo: no Android, remova o app da tela inicial e instale de novo pelo Chrome (⋮ → Instalar app).

---

## 🎨 Identidade visual

O site segue a identidade da INVB (a mesma do site principal):

| Token (`css/style.css`) | Valor | Uso |
|---|---|---|
| `--gold` | `#E6B23E` | o dourado do V: tom, data, ação principal |
| `--gold-hi` | `#F6D27A` | hover |
| `--black` | `#0B0B0C` | fundo |
| `--font-display` | Fraunces | títulos |
| `--font-ui` | Montserrat | todo o resto |
| `--font-tom` | Montserrat 800 | os tons (G, Bm, F#) |

Para trocar a cor de destaque do site inteiro, mude só `--gold`, `--gold-hi` e `--gold-rgb` (o mesmo dourado em números, para as transparências). Os arquivos em `js/` usam esses mesmos tokens no CSS que injetam.

---

## Páginas

| Página | O que tem |
|---|---|
| `index.html` | Cultos da semana: o que vai ser tocado, em que tom e quem ministra |
| `repertorio.html` | Todas as músicas, em lista ou em cards, com busca e filtros |
| `sugestoes.html` | Qualquer pessoa sugere um louvor; a equipe aprova ou recusa |
| `escala.html` | Escala do louvor: ministrante e back de cada culto |
| `cifras-editor.html` | Editor de cifras (com login) |

---

## Arquivos

```
├── index.html, repertorio.html, sugestoes.html, escala.html → as páginas
├── cifras-editor.html     → editor de cifras
├── css/style.css          → estilo geral
├── js/
│   ├── config.js          → ⚙️ Supabase, Firebase, cultos fixos e MINISTRANTES
│   ├── app.js             → base: login, repertório, cultos, modais
│   ├── paginas.js         → o que muda de uma página para outra e o menu de abas
│   ├── vista-lista.js     → repertório em lista (A–Z, por tom, recentes)
│   ├── lyra.js            → leitor de cifras
│   ├── sugestoes.js       → aba de sugestões
│   ├── escala.js          → aba da escala (ministrante e back, do Firebase)
│   ├── culto-equipe.js    → back e chegada no cartão do culto (aba Cultos)
│   ├── login-dia.js       → mantém o login o dia todo no aparelho
│   └── …                  → um arquivo por recurso (afinador, metrônomo, chat…)
├── img/                   → logo do topo, ícones do app e imagem de compartilhar
├── supabase/sugestoes.sql → tabela das sugestões (rodar uma vez)
├── supabase/lixeira.sql   → ativa a lixeira (rodar uma vez)
├── supabase/revisao.sql   → marcar músicas para revisão (rodar uma vez)
├── supabase/functions/lyra → ponte para a API do Lyra (guarda a chave em segredo)
├── dev/checar.sh          → conferência pelo terminal
├── sw.js, manifest.json   → app instalável e offline
└── CNAME                  → domínio do GitHub Pages
```

---

## Tarefas comuns

### Entrou ou saiu um ministrante

Edite **só** a lista `MINISTRANTES` no `js/config.js`:

```js
const MINISTRANTES = ["Raphaela", "Daniela", "Cris", "Mirian", "Pr. Humberto"];
```

Os filtros, os formulários e a escala saem dessa lista. Escreva o nome igual ao que está na escala. Depois aumente o `CACHE` no `sw.js`.

### Novo culto fixo na semana

Acrescente uma linha em `CULTOS_FIX`, no `js/config.js` (tem um exemplo comentado lá).

### Publicar uma mudança

```bash
bash dev/checar.sh      # confere sintaxe, arquivos faltando e se o CACHE foi trocado
git add -A && git commit -m "o que mudou" && git push
```

---

## 🗑 Lixeira e backup

Com login, o repertório mostra dois botões logo abaixo dos filtros:

- **Lixeira**: o ✕ de uma música não apaga mais, ele manda para a lixeira. Lá dá para **restaurar** ou **apagar de vez** (só esse apaga do banco, com confirmação).
  **Para ativar:** rode uma vez o `supabase/lixeira.sql` no SQL Editor do Supabase. Ele só acrescenta uma coluna vazia (`excluida_em`) e não mexe em nenhuma música. Antes de rodar, o ✕ avisa que falta ativar e não exclui nada.
- **Baixar backup**: baixa um `.json` com o repertório (inclusive a lixeira), os cultos, as sugestões e o texto das cifras. Guarde no Drive de tempos em tempos.

## 📊 Agrupar por uso e busca na letra

- **Agrupar → Uso**: separa o repertório em mais tocadas, tocadas uma vez, sem tocar há 3 meses e ainda não tocadas, contando os cultos montados no site.
- **Busca**: a partir de 3 letras, procura também dentro das letras das músicas que têm cifra, e mostra o verso que bateu.

## 💬 Chat

- O chat (INVB Chat, `chat.invbotafogo.com.br`) abre num painel dentro do site, só para quem está logado. O **chat rápido** (raio, no leitor) manda "de onde vamos cantar" com o **mesmo nome e id do chat**: o chat avisa o site por `postMessage` quem está logado (ponte no repositório `church-chat`, `src/App.jsx`, origens em `PARENT_ORIGINS`).
- **Deslogar todo mundo do chat**: aumente `CHAT_SESSAO_GERACAO` no `js/chat.js` e publique. Cada aparelho apaga o perfil do chat rápido ao abrir o site e, assim que o chat abrir dentro do site, recebe a ordem de sair (`invb-chat-sair`). Sem a ponte publicada no chat, só o chat rápido é limpo.
- Enquanto a ponte não falar num aparelho, o chat rápido pede o nome num campo próprio ("o mesmo do chat"); quando o chat passar a avisar, o perfil dele assume e o campo some.
- Nome "em uso por outra pessoa" que não solta: é uma reserva presa em `nameLocks` no Firebase do chat (`church-chat-dd8ea`), que deveria sumir ao desconectar. Apagar o nó `nameLocks` (e `presence`) resolve; quem está conectado reserva de novo sozinho.

## 📋 Escala

A aba **Escala** (`escala.html`) é aberta para todo mundo, com ou sem login. No computador ela fica no topo, junto das outras; no celular, fica no **menu** (☰), porque quatro abas não cabem ao lado da logo. Ela mostra, de hoje até o fim do mês seguinte, quem **ministra** e quem faz o **back** em cada culto, com o horário de chegada.

- Os dados vêm da mesma escala do Firebase (projeto `escala-lideres`, coleção `escalas`, equipe `louvor`) de onde sai o ministrante dos cultos. Ministrante é a função `MINISTRANTE`; o back são `BVOCAL 1` a `BVOCAL 4`. Músicos e mesa de som ficam de fora.
- Lugar marcado como "disponível" na escala aparece como **Vaga**.
- A última escala vista fica guardada no aparelho: sem internet, a aba continua mostrando quem canta.
- Mudou a escala no Firebase? A aba atualiza sozinha ao voltar para ela (não precisa do `escalaForcar()`, que é só para o ministrante dos cultos).
- A mesma escala aparece **dentro do cartão de cada culto**, na aba Cultos (`js/culto-equipe.js`): abaixo do ministrante, a linha **Back** com os nomes na ordem BVOCAL 1 a 4 (vaga aberta vira "Vaga" tracejada) e a hora de **chegada** no fim da linha do ministrante. A chegada é fixa por culto, combinada com a equipe (quarta 18:30, domingo de manhã 8:00, domingo à noite 18:00, função `escChegada` no `js/escala.js`); o `horaInicio` do Firebase só vale para outros cultos. Usa a mesma consulta e a mesma cópia no aparelho da aba Escala; cópia com menos de uma hora dispensa a consulta. Culto passado só mostra o back se ainda estiver na cópia.

## 🎧 Playlist no Spotify

`spotify.html` (linha "Playlist no Spotify" do menu ☰, só para a equipe) cria a playlist **Louvores INVB** na conta do Spotify de quem está usando, com os louvores cantados nos cultos.

- O login é o oficial do Spotify (OAuth com PKCE): o site não vê senha e não guarda segredo nenhum; só o Client ID público do app, em `js/spotify-playlist.js`. O token fica no `localStorage` do aparelho e é renovado sozinho.
- Os louvores vêm dos cultos do Supabase (medley separado por " / ", sem repetir), em ordem de mais tocado.
- `js/spotify-faixas.js` tem a gravação conferida de cada louvor (nome no culto → faixa, cantor e URI), os apelidos (variações de nome) e os que ficam de fora com o motivo (Escudo e Pai Nosso restritos pela gravadora, Sai da Tua Tenda não existe no Spotify). Louvor novo, sem gravação conferida, é procurado na hora pelo nome e pelo cantor do índice de cifras, e só entra depois de aprovado na página; a aprovação fica no aparelho (`tl_spotify_extras_v1`).
- "Criar / atualizar": acha a "Louvores INVB" da conta (ou cria, pública, para o link da bio no site da igreja) e substitui todas as faixas pela lista de agora (PUT nas 100 primeiras, POST no resto, nos endpoints novos de fevereiro de 2026: `POST /me/playlists` e `/playlists/{id}/items`; os antigos `/users/{id}/playlists` e `/tracks` foram removidos e devolvem 403). O app do Spotify está no modo Development: só a conta dona (com Premium) e até 5 contas cadastradas em User Management no painel conseguem usar; outra conta recebe 403. Nada de gerador automático do Spotify: só entra o que está conferido.
- **No modal da música** (`js/spotify-musica.js`, em todas as páginas com o modal): embaixo dos links, a faixa no Spotify com "Spotify" (abrir) e "+ Playlist" (põe na Louvores INVB; "Na playlist" se já estiver). A faixa vem do link do Spotify nas observações da música (o campo "Link do Spotify" da edição; medley = um link por parte, na ordem) ou, sem link, da gravação conferida pelo nome. Música sem nada: a equipe vê "Procurar no Spotify", escolhe a gravação, e o link é gravado nas observações e a faixa entra na playlist. A conta do Spotify é a mesma da página (`js/spotify-conta.js`, token no `localStorage`); sem ela o botão vira "Entrar no Spotify" e volta para a mesma página depois do login.
- **Gravar os links nas músicas** (card 3 da `spotify.html`, com o login da equipe no site): põe o link da gravação conferida nas observações de cada música do repertório que ainda não tem nenhum (medley só quando todas as partes têm gravação). Música que já tem link não é mexida.
- A playlist tem id fixo (`PLAYLIST_ID` no `spotify-conta.js`, https://open.spotify.com/playlist/1wcUW45dKHJZ7kT1uWKe3l); se for apagada, "Criar / atualizar" procura pelo nome e cria outra. O site da igreja (invbotafogo.com.br/links) tem o botão "Louvores no Spotify" apontando para ela.
- Para liberar outro aparelho/conta basta entrar no Spotify naquele aparelho. A URL de retorno registrada no app do Spotify é `https://louvores.invbotafogo.com.br/spotify.html`.

## 🧩 Blocos do culto com o nome que a equipe der

Os blocos extras do cartão do culto não aparecem sozinhos, nem a Ceia do
primeiro domingo. A equipe toca em **+ Adicionar bloco** e escolhe um dos
prontos (Pós-palavra, Ceia, Ofertório) ou escreve o nome que quiser
("Oração", "Batismo", "Apresentação de crianças"…). O bloco abre só
naquele culto, já com o modal de adicionar louvor nele. Um bloco vazio tem
um **×** no rótulo para tirá-lo; com louvor dentro, o × some.

- Os blocos ficam em `cultos.louvores.secoes` como `[{ id, nome }]`, na
  ordem em que foram abertos. Os prontos têm id `pos`, `ceia` e
  `ofertorio`; os escritos à mão têm id `b` + carimbo de tempo. A lista
  antiga só com os ids ainda carrega.
- O louvor guarda o bloco em `bloco: <id>`; nos prontos, as marcas
  antigas (`pos`, `ceia`, `ofertorio`) continuam sendo gravadas junto.
  Um bloco que tem louvor entra na lista ao salvar, para não sumir quando
  o último louvor sair.
- Nome repetido no mesmo culto não abre outro bloco; "ofertório" escrito
  à mão vira o bloco pronto. Arrastar um louvor para o bloco de outro culto
  abre o bloco lá com o mesmo nome. O texto de compartilhar e a fila do
  Lyra seguem a ordem dos blocos.
- As setas ▲▼ no rótulo trocam o bloco de lugar; a ordem da tela é a
  ordem do culto e é a que vai no texto de compartilhar (Pré-palavra
  antes de Pós-palavra, por exemplo). No texto, a numeração segue pelo
  culto inteiro: o bloco só marca o momento.
- Para quem só visualiza, bloco vazio continua escondido.

## 📅 A tela abre no próximo culto, mesmo que ele chegue depois

A página se desenha primeiro com a cópia local e só depois com o banco.
Se o banco traz um culto eventual antes do próximo fixo (Culto da Virada
em 31/12 com a tela já em 03/01), ou se a equipe acaba de criar um, a
tela vai para ele. Isso só acontece enquanto a pessoa não escolheu um
dia no calendário ou nas setas, e nunca sai de um culto em andamento.

## 📐 Louvores do culto em uma coluna só

Dentro do cartão do culto, os louvores ficam sempre um embaixo do outro, em qualquer tela (celular, iPad, computador ou TV), como na página Escala. Até a v173 acima de 820px eles se distribuíam em colunas (`css/header.css`), e a ordem se perdia: o segundo louvor aparecia ao lado do primeiro, não embaixo. A regra foi removida.

## 💡 Sugestões de louvores

A aba **Sugestões** (`sugestoes.html`) deixa qualquer pessoa sugerir um louvor: nome, quem sugeriu e o link (YouTube, Spotify, Deezer…). A sugestão entra **em análise**; com login, a equipe **aprova** ou **recusa**. Quem não está logado vê as aprovadas e quantas estão esperando; com login, a aba mostra o número de sugestões esperando em qualquer página.

**Para ativar:** no Supabase do site, abra **SQL Editor → New query**, cole o arquivo `supabase/sugestoes.sql` e clique em **Run** (uma vez só).

**Se um dia aparecer spam** (sugestões em massa de um robô), apague no mesmo SQL Editor o que não foi aprovado nas últimas 24 horas:

```sql
delete from public.sugestoes where status <> 'aprovada' and criado_em > now() - interval '1 day';
```

---

## 🛠 Como usar

- **Entrar**: "🔒 Entrar", no topo. Sem login, o site é só leitura.
- **Adicionar música**: "+ Nova música", com nome, tom e ministrante.
- **Editar**: abra a música e use o lápis. **Excluir**: o ✕ na linha da lista (com login).
- **Filtrar**: busca, ministrante, tom e **cantor**; no repertório, agrupe por letra, tom, mais recentes, uso ou **cantor** (cada cantor com as músicas dele). O cantor vem da cifra (`js/artista.js`): música sem cifra cadastrada fica em "Sem cantor".
- **Campos de tom e ministrante**: são todos o mesmo campo, com o mesmo painel de escolha (`js/tons-mobile.js`). Campo novo de tom ou ministrante? Acrescente o `id` dele em `CAMPOS`, no começo desse arquivo.
- **Montar o culto**: na página inicial, escolha as músicas de cada culto e o tom.
- **Ver cultos passados**: na página inicial, as setas ‹ › ao lado do **Calendário** vão de culto em culto. Para trás, a seta passa só pelos cultos que tiveram louvores, até o mais antigo; **Próximo culto** volta para o de agora. Enquanto você olha outro dia, a página não volta sozinha para o próximo culto.

### Sobre o login

O login é do Supabase Auth: a senha é conferida pelo Supabase, e o site só libera a edição se o usuário estiver na tabela `cifras_admins`. As gravações vão com o token de quem entrou.

O que protege o banco de verdade são as **regras (RLS) de cada tabela** no Supabase, e não os botões escondidos. Ao criar uma tabela ou regra nova, deixe a gravação só para quem está em `cifras_admins`:

```sql
using (exists (select 1 from public.cifras_admins a where a.user_id = auth.uid()))
```

**Pendente:** em `supabase/sugestoes.sql`, aprovar/recusar (`update`) ainda está liberado para qualquer visitante pela API. Vale trocar a regra `sugestoes: analisar` para usar a condição acima, com `to authenticated`.
