# Duelo Bíblico

App de quiz bíblico em Expo/React Native, publicado na Google Play
(`com.guiribeiro.bibliaquiz`). Pensado para famílias e grupos de igreja.

## Comandos

```bash
npx expo start                 # dev (Metro); use --tunnel se a rede local isolar dispositivos
npx expo start --tunnel --go   # abrir no app Expo Go (anúncios ficam desligados)
eas build -p android --profile production
```

## Estrutura

| Caminho | Papel |
|---|---|
| `app/index.js` | Tela inicial: botão de batalha, Desafio do Dia, sequência |
| `app/setup.js` | Configuração da partida (Solo é o padrão) + banner de anúncio |
| `app/game.js` | Partida: cronômetro, roubo de vez, feedback, sons |
| `app/result.js` | Resultado, revisão final, versículo do dia, streak |
| `app/questions.js` | 1496 perguntas, agrupadas por dificuldade |
| `constants/progress.js` | Sequência de dias e recordes (AsyncStorage) — lógica pura, testável |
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

**Projeto dentro de `~/Documents`,** que é sincronizado pelo iCloud. Isso deixa
o Metro absurdamente lento (um bundle chegou a levar 64 min). Mover o projeto
para fora do iCloud resolveria.

## Convenções

**Dificuldade das perguntas** — classifique pelo que a pergunta COBRA, não por
quem ela cita ("Quem escreveu o Salmo 90?" é difícil embora a resposta seja
Moisés). Critérios no cabeçalho de `app/questions.js`.

**Nunca escreva versículo de memória.** Copie de fonte confiável; os atuais
vieram da tradução Almeida (domínio público) via `bible-api.com`.

**Evite perguntas de premissa falsa** cuja resposta correta seja a correção da
premissa ("a Bíblia não narra isso") — o jogador não tem como raciocinar.

## Estado atual

- v1.1.0 (versionCode 4) com build pronto; **ainda não enviado para a Play Store**
- Falta validar em aparelho real: sons, vaia, notificações e o intersticial
  corrigido (nada disso roda no Expo Go)
- App tem ~5 instalações — o gargalo do projeto é distribuição, não features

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
