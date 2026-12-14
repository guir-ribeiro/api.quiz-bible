# Duelo Bíblico

App de quiz bíblico em Expo/React Native, publicado na Google Play e na App
Store (`com.guiribeiro.bibliaquiz`). Pensado para famílias e grupos de igreja.
Código em `github.com/guir-ribeiro/api.quiz-bible` (público, branch `main`).

## Comandos

```bash
npx expo start                 # dev (Metro); use --tunnel se a rede local isolar dispositivos
npx expo start --tunnel --go   # abrir no app Expo Go (anúncios ficam desligados)
eas build -p all --profile production
for t in scripts/test-*.cjs; do node "$t"; done   # testes de lógica pura
```

## Estrutura

| Caminho | Papel |
|---|---|
| `app/index.js` | Tela inicial: botão de batalha, Desafio do Dia, sequência |
| `app/setup.js` | Configuração da partida (Solo é o padrão), filtro de tema recolhido + banner |
| `app/game.js` | Partida: cronômetro, roubo de vez, feedback, sons |
| `app/result.js` | Resultado, revisão final, versículo do dia, streak, compartilhar/desafiar |
| `app/desafio.js` | Convite de desafio por link (abre no app ou no navegador) |
| `app/baixar.js` | Landing page de download (web) |
| `app/questions.js` | 1.257 perguntas com `id`, `difficulty`, `topic` e `ref` opcional; 160 delas nos formatos novos (`type`) |
| `constants/questionTypes.js` | Formatos: verdadeiro ou falso, quem disse, complete o versículo, coloque em ordem |
| `constants/topics.js` | Os 8 temas e `filterQuestions` |
| `constants/challenge.js` | Codifica/decodifica o link de desafio (token `?d=` em base64url; ainda lê o formato antigo `?q=…&s=…`), textos do desafio |
| `constants/reviewPrompt.js` | Regras do pedido de avaliação na loja (`hooks/useReviewPrompt.js`) |
| `constants/site.js` | URL do site (`SITE_URL`) |
| `constants/progress.js` | Sequência de dias (qualquer partida com 5+ perguntas), meta diária de pontos e recordes do Desafio do Dia (AsyncStorage) — lógica pura, testável |
| `constants/freshQuestions.js` | Histórico de perguntas vistas: a partida prefere as inéditas |
| `constants/dailyChallenge.js` | Sorteio determinístico do Desafio do Dia |
| `constants/verses.js` | 118 versículos (Almeida, domínio público) |
| `constants/env.js` | Detecta Expo Go |
| `hooks/useSounds.js` | Efeitos sonoros (`assets/sounds/`) |
| `hooks/useInterstitialAd.js` | Anúncio intersticial |
| `hooks/useDailyVerseNotification.js` | Notificações 8h (versículo) e 20h (sequência) |

## Armadilhas importantes

**Anúncios no Expo Go.** `react-native-google-mobile-ads` é módulo nativo e não
existe no Expo Go — carregá-lo lá quebra o bundle. Por isso `constants/env.js`
desliga anúncios quando `isExpoGo`. Não é bug: em produção eles funcionam.

**IDs de anúncio são por formato.** Banner e intersticial usam blocos
diferentes no AdMob; usar o ID errado faz o anúncio nunca carregar, em silêncio.
Banner = `…/1172852187`, Intersticial = `…/4509461961`.

**Notificações locais não funcionam no Expo Go (iOS)** desde o SDK 53. Só dá
para validar em dev build ou produção.

**Versionamento.** `eas.json` usa `appVersionSource: "remote"` com
`autoIncrement`, então o `versionCode` sobe sozinho a cada build de produção.
Só o campo `version` do `app.json` é manual.

**Pastas nativas desatualizadas.** `android/` e `ios/` estão no `.gitignore` e
guardam um prebuild antigo com o pacote errado (`com.anonymous.bibliaquiz`).
O EAS regenera do `app.json`, mas `expo run:android` local usa o valor errado —
rode `npx expo prebuild --clean` se precisar.

**`locales/pt-BR.json` é lido pelas duas plataformas.** Chaves só de iOS
(como `CFBundleDisplayName`) precisam ficar dentro de `"ios": { … }`; soltas,
viram string Android e o lint do Gradle derruba a build de release
(`ExtraTranslation`). Foi o que quebrou a primeira build Android da 1.3.0.

**IDs das perguntas são permanentes.** Os links de desafio guardam ids, então
nunca renumere nem reaproveite um id removido; pergunta nova recebe o próximo
número livre. Mudar o banco também muda o sorteio do Desafio do Dia — regenere
`scripts/fixtures/daily-baseline.json` (o `test-random` acusa) e lembre que,
durante a transição, versões antiga e nova do app mostram desafios diferentes.

**Notas de versão da App Store recusam alguns emojis** ("caracteres
inválidos"). Na Play Store eles passam.

**O `.aab` (~84 MB) não sobe pela automação do navegador** (limite de 10 MB):
o envio para a Play Console é arrastando o arquivo à mão.

**Projeto dentro de `~/Documents`,** que é sincronizado pelo iCloud. Isso deixa
o Metro absurdamente lento (um bundle chegou a levar 64 min). Mover o projeto
para fora do iCloud resolveria.

## Convenções

**Dificuldade das perguntas** — classifique pelo que a pergunta COBRA, não por
quem ela cita ("Quem escreveu o Salmo 90?" é difícil embora a resposta seja
Moisés). Critérios no cabeçalho de `app/questions.js`.

**Nunca escreva versículo de memória.** Copie de fonte confiável; os atuais
vieram da tradução Almeida (domínio público) via `bible-api.com`, que hoje
responde 404; use `https://api.getbible.net/v2/almeida/{livro}/{capítulo}.json`.

**Evite perguntas de premissa falsa** cuja resposta correta seja a correção da
premissa ("a Bíblia não narra isso") — o jogador não tem como raciocinar.
Também não use tradição como se fosse texto bíblico (Pedro crucificado de
cabeça para baixo, Monte Tabor etc.).

**Formatos de pergunta.** Além da múltipla escolha, há `tf`, `quote`,
`complete` e `order` (detalhes em `constants/questionTypes.js`). A partida
livre reserva ~30% para eles (`pickMixed`). O Desafio do Dia usa só a
múltipla escolha clássica, para não mudar o sorteio entre versões do app.
Falas e versículos são copiados da Almeida (grafia atualizada, sem trocar
palavras); evite lacunas em palavras que mudam entre Almeida, ARA e NVI.

**Toda pergunta tem tema.** Cada tema precisa de pelo menos 5 perguntas em cada
dificuldade; `scripts/test-questions.cjs` confere isso, ids únicos, 4 opções
distintas e textos duplicados.

## Estado atual

- **v1.3.0 no ar nas duas lojas** (Android antes; iOS em 14/12/2026): desafio
  entre amigos por link, filtro de tema, banco revisado e pedido de avaliação
  (`expo-store-review`, módulo nativo — só funciona da 1.3.0 em diante).
  `version.json` está com 1.3.0 nas duas plataformas.
- **v1.3.1 em revisão nas duas lojas** (enviada em 14/12/2026): iOS build 6
  (lança sozinha ao aprovar), Android versionCode 9 (publicação gerenciada:
  clicar em Publicar depois). A versionCode 8 (1.3.1 da madrugada, sem a
  remoção dos serviços de áudio nem o link curto) foi aprovada mas ficou
  "Superseded" pela 9 e não vai ao ar. Na Play Console, uma versão aprovada só
  sai da fila com "Remove changes", que tira junto tudo o que está em revisão.
  Ao lançar: `version.json` → 1.3.1 e publicar o site.
- **Na `main`, esperando a próxima build (sem pressa, juntar com mais coisa):**
  o tique do cronômetro para ao responder, sons a 80% do volume, e o aviso de
  erro mostra a resposta certa (no solo direto; em grupo só quando ninguém
  mais pode roubar). Ideia pendente: meta do dia hoje é fixa em 50 pontos e
  confunde — medir em perguntas ou deixar a pessoa escolher.
- **Formato novo do link de desafio** (`/desafio?d=<token>`) só sai a partir
  da próxima build; a 1.3.0 gera o formato antigo, que o site continua
  aceitando. Nunca remova a leitura do formato antigo.
- **Domínio próprio para os links:** discutido; a opção barata é registrar um
  `.com.br` e redirecionar (Cloudflare) para o expo.app. O expo.app precisa
  continuar no ar para sempre (links antigos, `version.json` dos apps
  instalados, páginas das lojas). Domínio próprio no EAS Hosting exige plano
  pago (Starter, US$ 19/mês).
- Android ainda não tem chave de conta de serviço no EAS (envio é manual).
- iOS 1.0/1.1.0 usavam IDs de anúncio do Android — por isso não exibiam anúncio.
- App tem ~5 instalações — o gargalo do projeto é distribuição, não features.
- Modo telão (placar em tela grande, via espelhamento ou site no notebook da
  igreja) foi discutido e adiado.

## Aviso de atualização

`hooks/useUpdatePrompt.js` lê `public/version.json`, publicado em
`guiribeiro118-biblia-quiz.expo.app` (mesmo site das páginas /privacy e
/support exigidas pelas lojas). Ao lançar versão nova: espere a loja aprovar,
mude `latest` no JSON, rode `npx expo export -p web && eas deploy --prod`.
O CDN guarda o arquivo por até 1h.

## Próximo projeto (decidido, ainda não iniciado)

**App separado** de estudo bíblico no formato Duolingo, com trilhas curtas:
cada lição mostra uma passagem (Almeida, domínio público) e depois testa com
perguntas sobre ela. A passagem é a aula — isso resolve o problema de o quiz
testar sem ensinar. Reaproveita banco de perguntas, streak, notificações e
mecânica de quiz deste app.

⚠️ Hinários (Harpa Cristã, Cantor Cristão) foram descartados: a CPAD reivindica
exclusividade e há condenação judicial de R$ 100 mil por uso comercial de
arranjos (TJ-RJ, caso Igreja Universal). Traduções e arranjos têm proteção
própria mesmo quando o hino original é antigo.
