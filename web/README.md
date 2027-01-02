# Vila Possessão

Um jogo calmo em 3D, visto de cima como o Diablo mas sem combate, que corre no navegador. Crias a tua personagem e
chegas a uma vila portuguesa dos anos 30 sem profissão e sem conhecer ninguém. Fazes a tua vida e
descobres que consegues entrar na cabeça dos outros. À tua volta, 16 habitantes vivem sozinhos:
trabalham, comem, dormem, namoram, cantam e vão às compras.

Abre `index.html`. Não precisa de instalação, de servidor nem de internet.

Parte do protótipo 2D, que continua jogável em `original-2d.html`: vêm de lá a ideia, a gente, o mapa
e a simulação do dia a dia. O motor 3D, o ginásio, as catacumbas e as vidas são novos.

## Como começa

1. **Crias a personagem**: nome, idade, corpo, pele, cabelo, roupa, chapéu e rosto. Dormes no quarto
   alugado da taberna.
2. **Mexes na vila com as tuas mãos**: conversas, levas recados, fazes biscates em qualquer posto de
   trabalho livre, namoras, treinas ou abres uma loja em teu nome.
3. **O poder acorda na primeira conversa.** A partir daí podes entrar na cabeça de quem estiver mesmo
   ao pé de ti, com `P`, com o botão roxo ou no meio de uma conversa. O teu corpo fica em transe até
   voltares. Nas catacumbas o poder não responde.

## O que se pode ser

Tu, ou qualquer pessoa que possuas:

| Vida | O que se faz |
|---|---|
| Lojista | Compra uma loja, encomenda stock, escolhe o preço, atende ao balcão ou contrata um aprendiz. O que trouxeres das catacumbas também se vende. |
| Artista | Canta na Taberna da Lua, num jogo de ritmo. A fama traz mais público e mais dinheiro. |
| Atleta | Levanta pesos no ginásio e joga ao braço de ferro: carrega quando a agulha passa no dourado. São cinco rivais até ao cinto da Helena. |
| Coração | Elogios, flores, sair a dois, namoro e casamento. Quem anda contigo segue-te para todo o lado. |

Debaixo da capela há **catacumbas** que mudam a cada descida. São sossegadas: arcas, moedas e antiguidades de
várias raridades, para vender, pôr na montra ou oferecer. De três em três pisos há uma arca antiga. Cada
escada cansa um pouco, e sem forças não se desce mais.

## Controlos

| | Computador | Telemóvel |
|---|---|---|
| Andar, falar, usar | clicar | tocar, ou o joystick |
| Braço de ferro | `E`, `Espaço` ou clicar | botão «Força!» |
| Usar o que está perto | `E` | botão vermelho |
| Chá, mochila, vida | `Q`, `I`, `C` | barra de baixo |
| Entrar na cabeça de alguém | `P` | botão roxo |
| Voltar ao teu corpo | `Esc` | Voltar a mim |
| Só observar quem possuis | `Tab` | Só observar |
| Velocidade do tempo | `1` a `4` | barra de cima |
| Pausa, telhados, música e som | `Espaço`, `T`, `M` | barra de cima |

O jogo grava sozinho, no próprio navegador.

O jogo baixa a resolução sozinho em aparelhos lentos. Para forçar a qualidade: `index.html?q=media`
ou `index.html?q=alta`.


## Interiores

Ao passar uma porta, a rua desaparece e fica só a sala, com a luz da hora a entrar pelas janelas. Para sair, clica em «Sair», no escuro à frente da porta, ou anda até lá.

## Energia e comida

Não há barras de vida. O painel mostra só a energia e a comida: dorme ou bebe um chá quando te cansares,
e come quando tiveres fome. De barriga vazia cansas-te mais depressa. Quem chega ao fim das forças adormece e acorda na clínica, sem perder dinheiro.

## Música

Temas calmos de viola, piano, flauta e caixinha de música: uns de manhã, outros à tarde e à noite, e
outros no café, na padaria, na taberna e nas catacumbas. O botão do som (`M`) alterna entre tudo, só os
sons e silêncio.

## Ficheiros

Scripts simples, sem compilação, carregados por esta ordem:

- `js/dados.js`: pessoas, edifícios, falas, itens
- `js/mapa.js`, `js/habitante.js`, `js/carros.js`: o mapa, os caminhos e a vida de cada um
- `js/vida.js`: perícias, lojas, romance, concertos, objetivos
- `js/catacumbas.js`: cansaço, antiguidades e catacumbas
- `js/braco.js`: o braço de ferro e os seus rivais, em `RIVAIS`
- `js/som.js`, `js/modelos.js`, `js/cena.js`: som, bonecos e imagem, tudo gerado por código
- `js/musica.js`: os sete temas, em `TEMAS`, e os instrumentos que os tocam. `temasDoSitio` escolhe o que se ouve
- `js/interiores.js`: o interior dos 21 edifícios. Cada um tem a sua entrada em `ESTILO` (chão, paredes, cores, móveis e luzes); as duas lojas mudam conforme o negócio, em `estiloLoja`
- `js/jogo.js`, `js/ui.js`: controlos, gravação, ciclo principal e janelas
- `lib/`, `fontes/`: three.js e duas letras, com as licenças ao lado

## Testes

Precisam do Playwright. Jogam a sério: criam uma personagem, usam o poder, abrem uma loja, dão um concerto, ganham no braço de ferro, casam-se e
descem às catacumbas. Correm-se a partir desta pasta, `web/`.

```
node testes/jogar.js              # todos
node testes/jogar.js loja amor    # só alguns
```
