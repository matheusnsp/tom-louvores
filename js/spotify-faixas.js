// ============================================================
//  TOM LOUVORES — faixas do Spotify dos louvores dos cultos
//  Conferidas uma a uma (nome e cantor) em dezembro de 2026.
//  Chave: o nome como aparece nos cultos. Em APELIDOS, nomes que
//  apontam para a mesma gravação (medleys, grafias). Em FORA, os
//  que não entram na playlist, com o motivo.
//  Louvor novo que não estiver aqui é procurado na hora pela página
//  spotify.html, e a escolha fica guardada no aparelho.
// ============================================================
const SPOTIFY_FAIXAS = {
 "Deus de Obras Completas": {
  "uri": "spotify:track:2w0ClmhcjbXhTUHwZRWDJ8",
  "faixa": "Deus de Obras Completas - Ao Vivo",
  "artista": "Kemilly Santos"
 },
 "Eu Vou Orar": {
  "uri": "spotify:track:5ZjLSG5HRRhksT5n3NdVzX",
  "faixa": "Eu Vou Orar - Ao Vivo",
  "artista": "Nair Nany"
 },
 "Sublime": {
  "uri": "spotify:track:5gG2RrJhIKePKInNXymJIA",
  "faixa": "Sublime - Ao Vivo",
  "artista": "fhop music / Caio Freitas"
 },
 "Ah Jesus / Coração Igual ao Teu": {
  "uri": "spotify:track:2wwEjucN8zj8MuZ7ZYoxiH",
  "faixa": "AH, JESUS / CORAÇÃO IGUAL AO TEU",
  "artista": "Julliany Souza"
 },
 "Tudo É Perda": {
  "uri": "spotify:track:69reWZKMmkwA7x27jBNK1Z",
  "faixa": "Tudo É Perda - Ao Vivo",
  "artista": "Felipe Rodrigues"
 },
 "A Ele a Glória": {
  "uri": "spotify:track:123uTms4juxYDNfVSrDM4N",
  "faixa": "A Ele A Glória - Ao Vivo",
  "artista": "Diante do Trono"
 },
 "Primeira Essência": {
  "uri": "spotify:track:70xQV1aVgHLZCo8D9iTaSh",
  "faixa": "Primeira Essência - Ao Vivo",
  "artista": "Felipe Rodrigues"
 },
 "Em Espírito, Em Verdade": {
  "uri": "spotify:track:3Q2f4RSMLJnI0xiURrpHcX",
  "faixa": "Em Espírito em Verdade",
  "artista": "Juliano Bitencurt"
 },
 "Na Unção de Deus": {
  "uri": "spotify:track:6olPvAZdjbgawBU3KSWGnh",
  "faixa": "Na Unção de Deus",
  "artista": "Attos 2 Worship"
 },
 "Bondade de Deus": {
  "uri": "spotify:track:5oicyO7tfhicZMwVeFRZRE",
  "faixa": "Bondade de Deus",
  "artista": "Isaias Saad"
 },
 "Consagração": {
  "uri": "spotify:track:4VGuKfgQmUzMcxCZfsFTTz",
  "faixa": "Consagração / Louvor ao Rei - Ao Vivo",
  "artista": "Aline Barros"
 },
 "Quem É Esse?": {
  "uri": "spotify:track:7JtJjh9WfxUOpjFhurxVRW",
  "faixa": "Quem É Esse? - Ao Vivo",
  "artista": "Julliany Souza"
 },
 "Vitorioso És": {
  "uri": "spotify:track:5id2um91k55i5pr6b0MPqm",
  "faixa": "Vitorioso És - Ao Vivo",
  "artista": "Gabriel Guedes de Almeida"
 },
 "Ao Único": {
  "uri": "spotify:track:4ILBvXzE1hHidS46q6i7zO",
  "faixa": "Ao Único",
  "artista": "Aline Barros"
 },
 "Se Eu Não Te Ouvir": {
  "uri": "spotify:track:1zyzcVyPYVc5alVtFBrqsr",
  "faixa": "Se Eu Não Te Ouvir (Ao Vivo)",
  "artista": "Sarah Farias"
 },
 "Oh Quão Lindo Esse Nome É": {
  "uri": "spotify:track:6Kfo6pPepYCh3rVUnl38qV",
  "faixa": "Oh, Quão Lindo Esse Nome É",
  "artista": "Ana Nóbrega"
 },
 "Reacende a Chama": {
  "uri": "spotify:track:0O358QfVCqB6oN2HP7abkg",
  "faixa": "Reacende a Chama - Ao Vivo",
  "artista": "Sued Silva"
 },
 "Eu Vou Fazer": {
  "uri": "spotify:track:4xrPTTStNmUyjpuI5bVRxy",
  "faixa": "Eu Vou Fazer - Ao Vivo",
  "artista": "Kailane Frauches"
 },
 "Lindo Momento": {
  "uri": "spotify:track:396JT3FtF2kk9lxvLQqEaH",
  "faixa": "Lindo Momento - Ao Vivo",
  "artista": "Julliany Souza"
 },
 "Vou Seguir Com Fé": {
  "uri": "spotify:track:05K51VGmcBMeKzCB88aIOV",
  "faixa": "Vou Seguir com Fé",
  "artista": "Kleber Lucas"
 },
 "Pra Te Adorar Eu Vivo": {
  "uri": "spotify:track:1X3G6FTrPngszWGq8alY5l",
  "faixa": "Pra Te Adorar / To Worship You I Live",
  "artista": "REVERE & Ana Nóbrega"
 },
 "O Haja de Deus": {
  "uri": "spotify:track:51qDJg2BwFiiHeMYHu1jPZ",
  "faixa": "O Haja de Deus",
  "artista": "Ministério Sarando a Terra Ferida"
 },
 "Grande é o Senhor": {
  "uri": "spotify:track:7f86esH6fuTya8hUr9bkM2",
  "faixa": "Grande é o Senhor",
  "artista": "Adhemar De Campos"
 },
 "Não Temas": {
  "uri": "spotify:track:09SVkyoZX0Zlnbjv8lEiBV",
  "faixa": "Não Temas - Ao Vivo",
  "artista": "Diante do Trono"
 },
 "Santo Pra Sempre": {
  "uri": "spotify:track:4sS0B1OphNTV8FxVzKfxsm",
  "faixa": "Santo Pra Sempre - Ao Vivo",
  "artista": "Gabriel Guedes de Almeida"
 },
 "O Espírito de Deus Está Aqui": {
  "uri": "spotify:track:2Syo36vrYnVoOibAQPg8QB",
  "faixa": "O Espírito de Deus está Aqui - Ao Vivo",
  "artista": "Arianne"
 },
 "Vencendo Vem Jesus": {
  "uri": "spotify:track:6U9wQ9iCwD2zTbqNa9SYrP",
  "faixa": "Vencendo Vem Jesus",
  "artista": "Carlos José e a Harpa Cristã"
 },
 "Lugar da Adoração": {
  "uri": "spotify:track:4M5SkeMwkiUXK8l7XnMCtT",
  "faixa": "Lugar da Adoração",
  "artista": "Ministério Nova Jerusalém"
 },
 "Me Atraiu": {
  "uri": "spotify:track:1eBtAeZsbg61jOxoQjn6Wq",
  "faixa": "Me Atraiu - Ao Vivo",
  "artista": "Gabriela Rocha"
 },
 "Fidelidade": {
  "uri": "spotify:track:68McOe4uvV9uJlQVu65duX",
  "faixa": "Fidelidade",
  "artista": "Danielle Cristina"
 },
 "Nada Pode Calar Um Adorador": {
  "uri": "spotify:track:1yGsdYR6HBxRTMVJzD5FED",
  "faixa": "Nada Pode Calar um Adorador",
  "artista": "Eyshila"
 },
 "Todavia Me Alegrarei": {
  "uri": "spotify:track:1oYLqvcF0K6MluD4tl4PUv",
  "faixa": "Todavia Me Alegrarei",
  "artista": "Samuel Messias"
 },
 "Lindo És": {
  "uri": "spotify:track:35IN0nKkbuQh4DMxIv4R1E",
  "faixa": "Lindo És + Só Quero Ver Você - Ao Vivo",
  "artista": "Juliano Son"
 },
 "Envolve-me": {
  "uri": "spotify:track:1iSc0YhqdWBc07lYqzTUUl",
  "faixa": "Envolve-Me (Closer)",
  "artista": "Coral Resgate"
 },
 "Óleo de Alegria": {
  "uri": "spotify:track:6QZKJca6OcfBg0N8REwxMS",
  "faixa": "Óleo de Alegria",
  "artista": "Marine Friesen"
 },
 "Louvor e Glória": {
  "uri": "spotify:track:3H0eKRjPQRuahI9KYKJ8sa",
  "faixa": "Louvor e Glória",
  "artista": "Ministério Sarando a Terra Ferida"
 },
 "Sonda-me, Usa-me": {
  "uri": "spotify:track:0ozX4JUZkx1OWMVKRbaWTQ",
  "faixa": "Sonda-me, Usa-me",
  "artista": "Aline Barros"
 },
 "Teu Amor Não Falha": {
  "uri": "spotify:track:1pz77U8fDCqVTaZHZf656X",
  "faixa": "Teu Amor Não Falha - Ao Vivo",
  "artista": "Nívea Soares"
 },
 "Fiel a Mim": {
  "uri": "spotify:track:45BbvslR0kdNkO79pDhAhM",
  "faixa": "Fiel a Mim",
  "artista": "Eyshila"
 },
 "Jeová Jireh": {
  "uri": "spotify:track:0cEUrAqLYJafXksIpIBov4",
  "faixa": "Jeová Jireh",
  "artista": "Aline Barros"
 },
 "Uma Vez": {
  "uri": "spotify:track:7MF3dBWzvDI0fmH9j0Gj9r",
  "faixa": "Uma Vez - Ao Vivo",
  "artista": "fhop music"
 },
 "Não Há Deus Como Tu": {
  "uri": "spotify:track:6a7U9KtOAIfkSvn8MEPrsv",
  "faixa": "Não Há Deus Como Tu",
  "artista": "Elizeu Gomes"
 },
 "Nada Além do Sangue": {
  "uri": "spotify:track:3rd5AusaInQQvLigUH4Y9U",
  "faixa": "Nada Além do Sangue - Ao Vivo",
  "artista": "Fernandinho"
 },
 "Se Eu Me Humilhar": {
  "uri": "spotify:track:04pDI2wLl07D05pvosVoH7",
  "faixa": "Se Eu Me Humilhar",
  "artista": "Discopraise & André Valadão"
 },
 "Pra Sempre": {
  "uri": "spotify:track:4fJA1xvjFB4hLy0LRapmXX",
  "faixa": "Pra Sempre - Ao Vivo",
  "artista": "Fernandinho"
 },
 "Amigo Espírito Santo": {
  "uri": "spotify:track:5wjvv06YEBbkh86PjfXRk0",
  "faixa": "Amigo Espírito Santo",
  "artista": "Cassiane"
 },
 "Eis-me Aqui": {
  "uri": "spotify:track:1W0C210HKx61DqM4I55iVE",
  "faixa": "Eis-me Aqui - Ao Vivo",
  "artista": "Valesca Mayssa"
 },
 "Aquele Que Está Feliz": {
  "uri": "spotify:track:57cFKhiR92cxpNC3raHp2K",
  "faixa": "Aquele Que Está Feliz - Ao Vivo",
  "artista": "Comunidade de Nilópolis"
 },
 "Espírito, Enche a Minha Vida": {
  "uri": "spotify:track:7pXZmnoBboyiGn7RfogKnM",
  "faixa": "Espírito Enche a Minha Vida",
  "artista": "Quatro por Um"
 },
 "Eu Navegarei": {
  "uri": "spotify:track:0sorp0Pmik7rpLFMvTOQgL",
  "faixa": "Eu Navegarei",
  "artista": "Gabriela Rocha"
 },
 "Sinto Fluir": {
  "uri": "spotify:track:4tOilEuPEeD7okQ0ggoG7Q",
  "faixa": "Sinto Fluir - Ao Vivo",
  "artista": "Felipe Rodrigues"
 },
 "Poderoso Deus": {
  "uri": "spotify:track:7kHG9rIF7rGGgpAtoz8XGM",
  "faixa": "Poderoso Deus",
  "artista": "David Quinlan"
 },
 "Em Nome de Jesus": {
  "uri": "spotify:track:57z8bXHqoX2btLM1aPJ4rC",
  "faixa": "Em Nome de Jesus",
  "artista": "Aline Silva"
 },
 "Com Muito Louvor": {
  "uri": "spotify:track:0suvVjf5ZT2Pasu1cDPEVr",
  "faixa": "Com Muito Louvor",
  "artista": "Cassiane"
 },
 "Galileu": {
  "uri": "spotify:track:3BLj3BUTTlNjVkhdR45z9e",
  "faixa": "Galileu - Ao Vivo",
  "artista": "Fernandinho"
 },
 "Não Me Envergonharei": {
  "uri": "spotify:track:6IfKkswJttP4FpvMuOVokV",
  "faixa": "Não me Envergonharei",
  "artista": "Marine Friesen"
 },
 "1000 Graus": {
  "uri": "spotify:track:4CYIf4elwMQK2pTM4HkXa8",
  "faixa": "1000 Graus (Live)",
  "artista": "Renascer Praise"
 },
 "Tua Graça Me Basta": {
  "uri": "spotify:track:22qTwnv9sDRqauI3txYUSf",
  "faixa": "Tua Graça Me Basta",
  "artista": "Davi Sacer & Preto no Branco"
 },
 "Vem Com Teu Fogo": {
  "uri": "spotify:track:0wtMo3WXBEvFYpgcbpn5Un",
  "faixa": "Vem Com Teu Fogo",
  "artista": "Pr. Amaury Bertoqui & Ministério de Louvor Hebrom"
 },
 "Eu Me Rendo": {
  "uri": "spotify:track:3UrnpCBQyiWGCbZvsJsdck",
  "faixa": "Eu Me Rendo",
  "artista": "Renascer Praise"
 },
 "Vim Para Adorar-Te": {
  "uri": "spotify:track:1d4tVj6KirQBW3PcEFjX8p",
  "faixa": "Vim para Adorar-Te",
  "artista": "Ministério Adoração & Adoradores"
 },
 "Escape": {
  "uri": "spotify:track:3hEB1O2VaMmcqqS3UMlFiR",
  "faixa": "Escape",
  "artista": "Renascer Praise"
 },
 "Em Tempos de Guerra": {
  "uri": "spotify:track:3ZaAhSsTvIppFupesEUvi5",
  "faixa": "Nunca Pare de Lutar",
  "artista": "Ludmila Ferber"
 },
 "Eu e Minha Casa": {
  "uri": "spotify:track:0GD31r9na0U0TLJ3xO2Att",
  "faixa": "Eu e Minha Casa",
  "artista": "Julliany Souza & Léo Brandão"
 },
 "Segura na Mão de Deus": {
  "uri": "spotify:track:11lqSDBPXQcC2523Ko3NGl",
  "faixa": "Segura Na Mão de Deus",
  "artista": "Kleber Lucas"
 },
 "Sopra Espírito": {
  "uri": "spotify:track:5922FUTIiDyxgRZoJ9Chlp",
  "faixa": "Sopra Espírito",
  "artista": "Ludmila Ferber"
 },
 "Derrama Tua Glória": {
  "uri": "spotify:track:2EnFcS8utMXcvPHqj4GQ79",
  "faixa": "Derrama Tua Glória",
  "artista": "Ministério Unção Ágape"
 },
 "Único": {
  "uri": "spotify:track:00E2KxBwL0B3idGMJcRoEh",
  "faixa": "Único - Live",
  "artista": "Fernandinho"
 },
 "Última Chance": {
  "uri": "spotify:track:1EjywP3XKEcuNT97o44NIy",
  "faixa": "Última Chance",
  "artista": "Ministerio Ipiranga"
 },
 "Jesus": {
  "uri": "spotify:track:61sd3DTp0fwtnn1PzyGZET",
  "faixa": "Jesus",
  "artista": "Arianne"
 },
 "Foi Deus": {
  "uri": "spotify:track:47zHQVLf1JANzOYVX2bsVB",
  "faixa": "Foi Deus - Ao Vivo",
  "artista": "Davi Sacer"
 },
 "Digno é o Senhor": {
  "uri": "spotify:track:66WaKTCLP5nUwOrwn7Oet0",
  "faixa": "Digno é o Senhor (Worthy Is The Lamb) - Ao Vivo",
  "artista": "Aline Barros"
 },
 "Eu Vejo a Glória": {
  "uri": "spotify:track:6hpoiNQJcl8rVg3xaxBZzI",
  "faixa": "Tua Glória",
  "artista": "Fernanda Brum"
 },
 "Vigia": {
  "uri": "spotify:track:3pluhE8zvzjuFFPxffEJnt",
  "faixa": "Vigia - Ao Vivo",
  "artista": "Jessé Alcantara & Sara Evelyn"
 },
 "Efésios 6": {
  "uri": "spotify:track:4fmfCGfdoCpLISSvIu5xOX",
  "faixa": "Efésios 6",
  "artista": "Anderson Freire"
 },
 "Estamos de Pé": {
  "uri": "spotify:track:5g3tq4BTYSNSPueWgXq2KU",
  "faixa": "Estamos de Pé - Ao Vivo",
  "artista": "Marcus Salles"
 },
 "Atos 2": {
  "uri": "spotify:track:0FZqYPLpilpiXR6BLAZqOy",
  "faixa": "Atos 2 - Ao Vivo",
  "artista": "Gabriela Rocha"
 },
 "João Viu": {
  "uri": "spotify:track:7xhdy5S2XkgAKpORmH0cA9",
  "faixa": "João Viu",
  "artista": "Andrea Fontes"
 },
 "O Rei Está Voltando": {
  "uri": "spotify:track:5nfi54wlLTj2ZtiKV3VOSk",
  "faixa": "Ele Vem - Ao Vivo",
  "artista": "Gabriel Guedes de Almeida & Gabriela Rocha"
 },
 "Olha Pra Mim": {
  "uri": "spotify:track:4jpQEFRSLiAGguOHz3ubGb",
  "faixa": "Olha Pra Mim (feat. Verônica Sacer)",
  "artista": "Davi Sacer"
 },
 "Os Sonhos de Deus": {
  "uri": "spotify:track:683hgDkcfdq0yZXOSamvtJ",
  "faixa": "Os Sonhos de Deus",
  "artista": "Ludmila Ferber"
 },
 "A Casa é Sua": {
  "uri": "spotify:track:28FASEgtymj0GisAVqiBLe",
  "faixa": "A Casa É Sua - Ao Vivo",
  "artista": "Casa Worship & Julliany Souza"
 },
 "Agnus Dei": {
  "uri": "spotify:track:2QVfl2xU1BrElsOsO3IvSx",
  "faixa": "Agnus Dei",
  "artista": "David Quinlan"
 },
 "O Meu Senhor Já Estava": {
  "uri": "spotify:track:33iNYwsv7I03sjiv7ShUNb",
  "faixa": "O Meu Senhor Já Estava",
  "artista": "J Neto"
 },
 "Dia de Pentecostes": {
  "uri": "spotify:track:0eWQ43lGvxsxltruGNbXjZ",
  "faixa": "Dia De Pentecostes - Ao Vivo",
  "artista": "Mattos Nascimento"
 },
 "A Resposta": {
  "uri": "spotify:track:2kTkMxStKuGMY37bsHAbOl",
  "faixa": "A Resposta",
  "artista": "Thalles Roberto"
 },
 "Tu És Bom": {
  "uri": "spotify:track:1p8o5WpuJjexcfoeoqlOwQ",
  "faixa": "Tu És Bom",
  "artista": "Massao Suguihara & Ministério Adoração & Adoradores"
 },
 "Vou Seguir": {
  "uri": "spotify:track:67TQGw4cZzFD33j4KJcOdQ",
  "faixa": "Vou Seguir",
  "artista": "Cassiane"
 },
 "Clamo Jesus": {
  "uri": "spotify:track:3Ns4xzoj5d1r0K5pc9uq64",
  "faixa": "Clamo Jesus - Ao Vivo",
  "artista": "Paulo Cesar Baruk, Marsena & O Canto das Igrejas"
 },
 "Gratidão": {
  "uri": "spotify:track:3uZlrETb6aDnkOfDO2YFwE",
  "faixa": "Gratidão",
  "artista": "Get Worship"
 },
 "Nada Mais": {
  "uri": "spotify:track:2HNfh90DXWmootUfQRwY9e",
  "faixa": "Nada Mais",
  "artista": "Gabriel Guedes de Almeida"
 },
 "Um Novo Dia": {
  "uri": "spotify:track:3kpWSH8AGR9MkGinPA4XDJ",
  "faixa": "Um Novo Dia - Ao Vivo",
  "artista": "Get Worship"
 },
 "É Ele": {
  "uri": "spotify:track:6YBcTKG1Rv9In2pxMfbMaI",
  "faixa": "É Ele",
  "artista": "Drops INA"
 },
 "Lugar Secreto": {
  "uri": "spotify:track:4D9IlElQlDZrIjvHnPDxbZ",
  "faixa": "Lugar Secreto",
  "artista": "Gabriela Rocha"
 },
 "Vou Te Alegrar": {
  "uri": "spotify:track:3Y5ofuQLJolVcXYjCmoeSA",
  "faixa": "Vou Te Alegrar",
  "artista": "Aline Barros"
 },
 "Tu és Deus (A Ele)": {
  "uri": "spotify:track:2qMNkYYfsa5tHAmPur4wQO",
  "faixa": "Tu És Deus (A Ele)",
  "artista": "O Canto das Igrejas"
 },
 "Me Derramar": {
  "uri": "spotify:track:1IFHSmNDoHa9ImBh5huYQV",
  "faixa": "Me Derramar",
  "artista": "Ministério Vineyard"
 },
 "Senhor, Te Quero": {
  "uri": "spotify:track:2wan9LjUqw0jyv0Vlr5iBd",
  "faixa": "Senhor Te Quero",
  "artista": "Vineyard Piratininga"
 },
 "Manancial": {
  "uri": "spotify:track:4dHHkpnrFo4jqiS8ZRjzyO",
  "faixa": "Manancial - Ao Vivo",
  "artista": "Diante do Trono"
 },
 "Só Tu És Santo / Uma Coisa / Deixa Queimar / Quando Ele Vem": {
  "uri": "spotify:track:4IpUrzRqo1tDTmydmijvIA",
  "faixa": "Só Tu És Santo / Uma Coisa / Deixa Queimar/ Quando Ele Vem - Ao Vivo",
  "artista": "MORADA"
 },
 "Alfa E Ômega": {
  "uri": "spotify:track:7LGdDF9ggeAepeijWtZlhX",
  "faixa": "Alfa e Ômega - Ao Vivo",
  "artista": "Aline Barros"
 },
 "A Deus Seja Glória": {
  "uri": "spotify:track:5KTW9XSa2PpIZVpyugk7cB",
  "faixa": "A Deus Seja a Glória",
  "artista": "Vitorino Silva"
 },
 "Sou Casa": {
  "uri": "spotify:track:5EkbrcQSqm3JkK3eSDX7oT",
  "faixa": "Sou Casa",
  "artista": "Elizeu Alves"
 },
 "Leão da Tribo de Judá": {
  "uri": "spotify:track:0TMQwpajWxHUVvzb3pKnZw",
  "faixa": "O Leão Da Tribo De Judá",
  "artista": "Adhemar De Campos"
 },
 "Ouve-se o Júbilo": {
  "uri": "spotify:track:45QnAl6vHvS9UppV133mIJ",
  "faixa": "Ouve-se o Júbilo - Ao Vivo",
  "artista": "Marcos Góes"
 },
 "Vem Com Josué Lutar Em Jericó": {
  "uri": "spotify:track:5Xky7gwgD4lqmoSGWyxJr6",
  "faixa": "Vem Com Josué Lutar em Jericó",
  "artista": "Jotta A"
 },
 "Lugares Altos": {
  "uri": "spotify:track:04D8REwnhr4GbUkXIs2FYm",
  "faixa": "Lugares Altos",
  "artista": "Renascer Praise"
 },
 "Não Pare": {
  "uri": "spotify:track:3VCfmjE0oEMYQUil14wd0J",
  "faixa": "Não Pare",
  "artista": "Midian Lima"
 },
 "Apenas Um Toque": {
  "uri": "spotify:track:0edfc3t992Gzwlpk4AFGKY",
  "faixa": "Apenas um Toque",
  "artista": "Fernanda Brum"
 },
 "Porque Ele Vive": {
  "uri": "spotify:track:42hGFJMwrPOYiQMvvDYcR7",
  "faixa": "A Ele a Glória / Porque Ele vive - Live 2020",
  "artista": "Gabriela Rocha"
 },
 "O Fogo Arderá": {
  "uri": "spotify:track:0w3QnC50bdRNqyf5KFtdrk",
  "faixa": "O Fogo Arderá",
  "artista": "Alexsander Lucio"
 },
 "Amo o Senhor": {
  "uri": "spotify:track:1wGL1n0b3tqhLvzN0A5y1m",
  "faixa": "Amo o Senhor",
  "artista": "Fernanda Brum"
 },
 "Preciso de Ti": {
  "uri": "spotify:track:241Del8IPwtdx9WpJMJQuU",
  "faixa": "Preciso de Ti - Ao Vivo",
  "artista": "Diante do Trono"
 },
 "O Amigo": {
  "uri": "spotify:track:3UCv3XIEk6SLd3XMnd33RT",
  "faixa": "O Amigo - Ao Vivo",
  "artista": "Eli Soares"
 },
 "Terremoto": {
  "uri": "spotify:track:6TY5sU1MtoQ3ghGdIMkF1N",
  "faixa": "Terremoto",
  "artista": "Eyshila"
 }
};

const SPOTIFY_APELIDOS = {
 "Ah Jesus": "Ah Jesus / Coração Igual ao Teu",
 "Coração igual ao Teu": "Ah Jesus / Coração Igual ao Teu",
 "Só Tu És Santo": "Só Tu És Santo / Uma Coisa / Deixa Queimar / Quando Ele Vem",
 "Uma Coisa": "Só Tu És Santo / Uma Coisa / Deixa Queimar / Quando Ele Vem",
 "Deixa Queimar": "Só Tu És Santo / Uma Coisa / Deixa Queimar / Quando Ele Vem",
 "Quando Ele Vem": "Só Tu És Santo / Uma Coisa / Deixa Queimar / Quando Ele Vem",
 "Sopra Espírito (Sobre o Vale dos Ossos Secos)": "Sopra Espírito",
 "Olha Pra Mim - Davi Saber": "Olha Pra Mim",
 "Sublime (FHOP)": "Sublime",
 "Tudo é Perda": "Tudo É Perda",
 "Quem É Esse": "Quem É Esse?",
 "Grande É o Senhor": "Grande é o Senhor"
};

const SPOTIFY_FORA = {
 "Escudo": "catálogo do Eli Soares restrito pela gravadora no Spotify",
 "Pai nosso": "faixa restrita pela gravadora no Spotify",
 "Sai da Tua Tenda": "não existe no Spotify",
 "Tu És": "ainda sem confirmação de qual gravação é"
};
