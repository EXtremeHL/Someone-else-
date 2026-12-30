# Vila Possessão

Um RPG de ação em 3D, visto de cima como o Diablo, que corre no navegador. Entras na cabeça de um
habitante de uma vila portuguesa dos anos 30 e a vida dele passa a ser tua. Quando o largas, ele
continua a viver sozinho: trabalha, come, dorme, namora, canta e vai às compras.

Abre `index.html`. Não precisa de instalação, de servidor nem de internet.

Parte do protótipo 2D, que continua jogável em `original-2d.html`: vêm de lá a ideia, a gente, o mapa
e a simulação do dia a dia. O motor 3D, o combate, as catacumbas e as quatro vidas são novos.

## As quatro vidas

| Vida | Quem | O que se faz |
|---|---|---|
| Abrir uma loja | Beatriz | Compra uma loja, encomenda stock, escolhe o preço, atende ao balcão ou contrata um aprendiz. O que trouxeres das catacumbas também se vende. |
| Subir ao palco | Leonor | Canta na Taberna da Lua, num jogo de ritmo. A fama traz mais público e mais dinheiro. |
| Lutar na arena | Tiago | Treina no saco e sobe a escada de adversários até ao cinto da Helena. |
| Viver um amor | Gil | Elogios, flores, sair a dois, namoro e casamento. Quem anda contigo segue-te e luta ao teu lado. |

Podes começar com qualquer outra pessoa e misturar tudo: ninguém fica preso a um caminho.

Debaixo da capela há **catacumbas** que mudam a cada descida, com monstros, baús, itens de várias
raridades e um chefe de três em três pisos.

## Controlos

| | Computador | Telemóvel |
|---|---|---|
| Andar, atacar, falar | clicar | tocar, ou o joystick |
| Golpes | `1` a `4`, botão direito para o fogo | barra de baixo |
| Usar o que está perto | `E` | botão vermelho |
| Poção, mochila, vida | `Q`, `I`, `C` | barra de baixo |
| Possuir ou largar | `Tab` | Largar |
| Pausa, telhados, som | `Espaço`, `T`, `M` | barra de cima |

O jogo grava sozinho, no próprio navegador.

O jogo baixa a resolução sozinho em aparelhos lentos. Para forçar a qualidade: `index.html?q=media`
ou `index.html?q=alta`.

## Ficheiros

Scripts simples, sem compilação, carregados por esta ordem:

- `js/dados.js`: pessoas, edifícios, falas, itens
- `js/mapa.js`, `js/habitante.js`, `js/carros.js`: o mapa, os caminhos e a vida de cada um
- `js/vida.js`: perícias, lojas, romance, concertos, objetivos
- `js/combate.js`: golpes, monstros, itens, catacumbas, arena
- `js/som.js`, `js/modelos.js`, `js/cena.js`: som, bonecos e imagem, tudo gerado por código
- `js/jogo.js`, `js/ui.js`: controlos, gravação, ciclo principal e janelas
- `lib/`, `fontes/`: three.js e duas letras, com as licenças ao lado

## Testes

Precisam do Playwright. Jogam a sério: abrem uma loja, dão um concerto, ganham um combate, casam-se e
descem às catacumbas. Correm-se a partir desta pasta, `web/`.

```
node testes/jogar.js              # todos
node testes/jogar.js loja amor    # só alguns
```
