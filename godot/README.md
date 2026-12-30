# Vila Possessão (protótipo)

Uma vila com 12 habitantes que vivem sozinhos: trabalham, comem, dormem, passeiam e convivem.
Podes entrar na cabeça de qualquer um deles e ver a vida a acontecer (**Observar**), ou assumir o
corpo e decidir tudo (**Controlar**). Quando largas, a pessoa volta à rotina conforme a hora e as
necessidades que tiver nesse momento.

## Como abrir

1. Instala o [Godot 4.4](https://godotengine.org/download) ou mais recente (versão normal, não é preciso a .NET).
2. No gestor de projectos, escolhe **Importar** e aponta para o ficheiro `project.godot` desta pasta.
3. Carrega em **F5** para jogar.

## Controlos

| Tecla | O que faz |
|---|---|
| Clique numa pessoa (ou num nome da lista) | Entrar na cabeça dela |
| Tab | Alternar entre observar e controlar |
| Esc | Sair da cabeça |
| WASD ou setas | Andar, conduzir ou mover a câmara na vista da vila |
| Shift | Correr |
| E | Interagir: falar, comer, dormir, trabalhar, sentar, comprar, conduzir |
| N / B | Pessoa seguinte / anterior |
| Espaço | Pausa |
| 1, 2, 3, 4 | Velocidade do tempo: 1x, 3x, 10x, 30x |
| Roda do rato / botão direito | Zoom / arrastar a câmara |
| T | Mostrar ou esconder telhados |
| H | Ajuda |

A 1x, um segundo é um minuto de jogo. Enquanto controlas alguém o tempo corre a 1x; podes acelerá-lo
quando a pessoa está a fazer alguma coisa (a dormir, por exemplo). Os carros estacionados podem ser
conduzidos. As pessoas saltam para o lado e um carro abandonado volta ao lugar passada uma hora de jogo.

## Onde mexer

- `scripts/dados.gd`: habitantes, horários, edifícios, plantas dos interiores e todas as frases. Começa por aqui.
- `scripts/habitante.gd`: necessidades e decisões. A função `avaliar()` dá a pontuação a cada actividade.
- `scripts/jogo.gd`: modos, câmara, relógio e teclas.
- `scripts/mundo.gd`: mapa, caminhos (AStarGrid2D) e desenho da vila.
- `scripts/carro.gd`, `scripts/hud.gd`, `scripts/noite.gd`, `scripts/telhado.gd`: carros, interface, luz e telhados.

## Teste automático

Depois de abrires o projecto uma vez no editor:

```
godot --headless --path . --script res://tests/teste_simulacao.gd
```

Simula vários dias, possessões, interacções, carros e teclado, e termina com o número de falhas.

## Próximos passos possíveis

- Gravar e carregar a vila.
- Consequências do que fazes no corpo dos outros: faltas ao trabalho, memórias, desconfiança.
- Relações com história: amizades, zangas, segredos que só se descobrem dentro da cabeça.
- Pequenos objectivos, som e música.
- Suporte para comando e ecrã táctil.
