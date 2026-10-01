# Duelo Bíblico — jornada de sabedoria

Direção definida com Xquads → Design Squad: preservar o azul e dourado, com uma home de jogo que destaca desafio diário, evolução e conquistas. Tokens compartilhados em `constants/theme.js`; nenhuma dependência nova.

## Implementado

- Home: desafio diário com estado de conclusão, entrada direta em solo/grupo, sequência, recordes, progresso por marcos e quatro conquistas.
- Conquistas derivadas dos dados existentes: primeiro desafio, três dias seguidos, cinco acertos diários e dez desafios. Repetições não duplicam dias; conquistas adquiridas sobrevivem à quebra da sequência.
- Preparação: modo pré-selecionado pela home, atalhos de 5/10/20 perguntas, teclado no iOS, times limitados a 2–8 com nomes preservados ao alterar a quantidade.
- Partida: conteúdo rolável, barra de andamento, dificuldades em português, botão sair de 44 × 44 e feedback próprio para solo.
- Resultado: visual alinhado, revisão acolhedora e volta ao início.
- Acessibilidade: seleções e botões identificados, fontes escaláveis, redução de movimento e cancelamento de animações. Largura máxima para tablets e safe area inferior no resultado.
- Prévia web: módulos de anúncios/notificações substituídos por versões sem operação, sem mudar os módulos nativos.

## Validação realizada

- `npm run lint`: sem erros ou avisos.
- `npx tsc --noEmit`: passou (o projeto usa JavaScript nas telas; o lint e o bundle complementam essa checagem).
- `node scripts/test-progress.cjs`: conclusão, repetição, recordes, quebra de sequência, conquistas permanentes e marcos.
- `npx expo export --platform ios --output-dir /tmp/duelo-biblico-ios-check`: bundle Hermes iOS gerado.
- Navegador: home, configuração de grupo, partida de uma pergunta com resultado; desafio diário de cinco perguntas, 120 pontos, sequência de um dia e duas conquistas exibidas na home.

## Validação nativa pendente

O ambiente não disponibiliza `xcrun simctl`. A prévia web não comprova renderização nativa. Conferir em iPhone pequeno e iPhone com recorte, tamanho de texto ampliado, teclado numérico, VoiceOver, redução de movimento, áudio, notificações e anúncios em development build. Conferir também Android para regressões visuais.

Avisos preexistentes observados na prévia: `app/questions.js` é interpretado como rota sem exportação padrão; propriedades de sombra nativas geram aviso de depreciação no React Native Web. Não impedem os fluxos testados.
