# Sons do Duelo Bíblico

Coloque os arquivos de áudio **nesta pasta**, com **exatamente estes nomes**:

| Arquivo          | Quando toca                          | O que buscar                          |
|------------------|--------------------------------------|---------------------------------------|
| `correct.mp3`    | Acertou a pergunta                   | "correct answer ding", "success chime" |
| `wrong.mp3`      | Errou a pergunta                     | "wrong answer buzz", "error buzzer"    |
| `boo.mp3`        | Vaia — errou ou tempo esgotado       | "crowd boo", "audience boo"            |
| `cheer.mp3`      | Vitória na tela de resultado         | "crowd cheer", "applause"              |
| `tick.mp3`       | Últimos 5 segundos do cronômetro     | "clock tick", "countdown tick"         |

## Links diretos já selecionados (Pixabay)

Todos sob a **Pixabay Content License**, que permite uso comercial sem atribuição
obrigatória. Baixe cada um e **renomeie** para o nome da tabela acima.

| Salvar como   | Link |
|---------------|------|
| `boo.mp3`     | https://pixabay.com/sound-effects/people-crowd-booing-494319/ — *Crowd Booing*, DRAGON-STUDIO (0:03) |
| `cheer.mp3`   | https://pixabay.com/sound-effects/people-short-crowd-cheer-236776/ — *Short crowd cheer* |
| `correct.mp3` | https://pixabay.com/sound-effects/technology-correct-answer-bells-499484/ — *Correct answer bells* |
| `wrong.mp3`   | https://pixabay.com/sound-effects/film-special-effects-wrong-answer-129254/ — *Wrong Answer* |
| `tick.mp3`    | https://pixabay.com/sound-effects/household-clock-tick-101150/ — *Clock Tick* |

O autor do `boo.mp3` declara na própria página: *"All of my sound effects and music
are free for commercial and personal use. There is no need to ask for permission!"*

### Outras fontes

- **Mixkit** — https://mixkit.co/free-sound-effects/ (licença livre)
- **Freesound** — https://freesound.org/ (⚠️ confira a licença; prefira CC0)

## Especificação recomendada

- **Formato:** `.mp3` (menor que `.wav`, suportado nas duas plataformas)
- **Duração:** 0,3 a 1s para `correct`/`wrong`/`tick`; até 2s para `boo`/`cheer`
- **Volume:** normalizado, sem picos estourados — o app ainda reduz o volume
- **Tamanho:** idealmente < 100 KB cada (eles entram no APK/IPA)

## Depois de adicionar

Avise que os arquivos estão aqui — o sistema de áudio (`hooks/useSounds.js`) será
ativado e ligado às telas de jogo e resultado.

> Os arquivos ainda **não** estão referenciados no código. Um `require()` de arquivo
> inexistente quebra o bundle do Metro, então a ligação só é feita depois que eles chegam.
