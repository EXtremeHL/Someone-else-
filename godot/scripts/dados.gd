class_name Dados
extends RefCounted
## Conteúdo do jogo: habitantes, edifícios e frases. É o melhor sítio para começar a mexer.
## Nas frases, "{o}" é trocado por "o" ou "a" conforme o género do habitante.

## Planta dos interiores (sem paredes). A porta fica sempre na parede de baixo, ao centro.
## B cama | c lugar para comer | w posto de trabalho | a carteira de aluno | q convívio
## s sofá/leitura | m compras | M mesa | b balcão | e estante | f forno/fogão | r secretária
## k máquina ou marquesa | . chão
const PLANTA_CASA: Array[String] = [
	"BfeB",
	"c..s",
	"Mc.s",
]

const EDIFICIOS := {
	"casa1": {"nome": "Casa do Forno", "tipo": "casa", "rect": Rect2i(2, 5, 6, 5), "cor": Color("b5533c")},
	"casa2": {"nome": "Casa das Letras", "tipo": "casa", "rect": Rect2i(10, 5, 6, 5), "cor": Color("a8653a")},
	"casa3": {"nome": "Casa dos Pires", "tipo": "casa", "rect": Rect2i(44, 5, 6, 5), "cor": Color("b5533c")},
	"casa4": {"nome": "Casa da Sofia", "tipo": "casa", "rect": Rect2i(52, 5, 6, 5), "cor": Color("8f4a4a")},
	"casa5": {"nome": "Casa Azul", "tipo": "casa", "rect": Rect2i(2, 31, 6, 5), "cor": Color("4f6d8f")},
	"casa6": {"nome": "Casa dos Reis", "tipo": "casa", "rect": Rect2i(10, 31, 6, 5), "cor": Color("a8653a")},
	"casa7": {"nome": "Casa do Américo", "tipo": "casa", "rect": Rect2i(43, 31, 6, 5), "cor": Color("8f4a4a")},
	"escola": {"nome": "Escola", "tipo": "servico", "rect": Rect2i(22, 3, 9, 7), "cor": Color("5b7f95"),
		"planta": ["ee.w.ee", ".......", "r.r.r.r", "a.a.a.a", "......."]},
	"biblioteca": {"nome": "Biblioteca", "tipo": "servico", "rect": Rect2i(33, 4, 6, 6), "cor": Color("6d5a8c"),
		"planta": ["eeee", "w...", "b..s", "Ms.s"]},
	"cafe": {"nome": "Café Central", "tipo": "comida", "rect": Rect2i(2, 18, 7, 6), "cor": Color("7a5230"),
		"abre": 8.0, "fecha": 21.0, "planta": ["fww.e", "bbb..", "q...q", "Mc.cM"]},
	"padaria": {"nome": "Padaria", "tipo": "comida", "rect": Rect2i(10, 18, 6, 6), "cor": Color("c98b45"),
		"abre": 7.0, "fecha": 19.0, "planta": ["fww.", "bbb.", "c...", "Mc.c"]},
	"oficina": {"nome": "Oficina", "tipo": "servico", "rect": Rect2i(44, 18, 7, 6), "cor": Color("5d6470"),
		"planta": ["eeffe", "w...w", "kk...", "kk..."]},
	"mercearia": {"nome": "Mercearia", "tipo": "loja", "rect": Rect2i(53, 18, 6, 6), "cor": Color("5f8a4e"),
		"abre": 9.0, "fecha": 19.0, "planta": ["eeee", "..w.", "e.bb", "em.m"]},
	"clinica": {"nome": "Clínica", "tipo": "servico", "rect": Rect2i(22, 30, 8, 6), "cor": Color("7fa3a8"),
		"planta": ["fe..wk", "......", "bw....", "q....q"]},
	"correios": {"nome": "Correios", "tipo": "servico", "rect": Rect2i(32, 30, 7, 6), "cor": Color("b0413e"),
		"planta": ["eeeee", "ww..e", "bbb..", "....q"]},
}

## Zonas ao ar livre: nome e pontos por tipo.
const ZONAS := {
	"praca": {"nome": "Praça", "rect": Rect2i(30, 15, 9, 10), "pontos": {
		"convivio": [Vector2i(31, 17), Vector2i(32, 17), Vector2i(36, 17), Vector2i(37, 17),
			Vector2i(31, 22), Vector2i(32, 22), Vector2i(36, 22), Vector2i(37, 22)]}},
	"parque": {"nome": "Parque", "rect": Rect2i(21, 15, 9, 10), "pontos": {
		"patos": [Vector2i(25, 16), Vector2i(29, 19), Vector2i(24, 22), Vector2i(21, 19)],
		"jardim": [Vector2i(22, 16), Vector2i(28, 16), Vector2i(22, 23), Vector2i(28, 23), Vector2i(26, 23)],
		"passeio": [Vector2i(27, 16), Vector2i(21, 21), Vector2i(27, 22), Vector2i(29, 21), Vector2i(23, 23)]}},
	"horta": {"nome": "Horta", "rect": Rect2i(51, 30, 7, 6), "pontos": {
		"horta": [Vector2i(52, 31), Vector2i(56, 31), Vector2i(54, 33), Vector2i(52, 35), Vector2i(56, 35)]}},
}

const HABITANTES: Array[Dictionary] = [
	{"id": "beatriz", "nome": "Beatriz Lopes", "idade": 34, "g": "a", "casa": "casa1", "profissao": "padeira",
		"local": "padaria", "posto": "trabalho", "inicio": 6.0, "fim": 14.0, "deitar": 21.5, "acordar": 5.0,
		"camisa": Color("f0e0c0"), "cabelo": Color("6b3a1e"), "pele": Color("e8b894"),
		"frases": ["O segredo do pão está em não ter pressa.", "Se eu abrisse uma segunda padaria... não, que loucura.", "Cheiro a canela até quando não estou a trabalhar."]},
	{"id": "rui", "nome": "Rui Carvalho", "idade": 41, "g": "o", "casa": "casa1", "profissao": "dono do café",
		"local": "cafe", "posto": "trabalho", "inicio": 8.0, "fim": 17.5, "deitar": 23.0, "acordar": 6.75,
		"camisa": Color("3f6f5a"), "cabelo": Color("2b2320"), "pele": Color("d9a67e"),
		"frases": ["Quem serve cafés sabe tudo o que se passa na vila.", "Tenho de mandar arranjar aquela máquina.", "Um dia ainda escrevo um livro com as conversas do balcão."]},
	{"id": "marta", "nome": "Marta Nunes", "idade": 38, "g": "a", "casa": "casa2", "profissao": "professora",
		"local": "escola", "posto": "trabalho", "inicio": 9.0, "fim": 16.5, "deitar": 22.75, "acordar": 7.0,
		"camisa": Color("c0504d"), "cabelo": Color("3a2418"), "pele": Color("f0c8a8"),
		"frases": ["Ainda tenho uma pilha de testes para corrigir.", "Ensinar é repetir a mesma coisa de vinte maneiras.", "E se amanhã déssemos a aula no parque?"]},
	{"id": "clara", "nome": "Clara Vaz", "idade": 29, "g": "a", "casa": "casa2", "profissao": "bibliotecária",
		"local": "biblioteca", "posto": "trabalho", "inicio": 10.0, "fim": 18.0, "deitar": 0.0, "acordar": 8.0,
		"camisa": Color("7d63a8"), "cabelo": Color("b8652e"), "pele": Color("f2cfb0"),
		"frases": ["Alguém devolveu um livro com uma carta lá dentro.", "O silêncio também se arruma, prateleira a prateleira.", "Só mais um capítulo. Digo isto todas as noites."]},
	{"id": "joaquim", "nome": "Joaquim Pires", "idade": 58, "g": "o", "casa": "casa3", "profissao": "agricultor",
		"local": "horta", "posto": "horta", "inicio": 7.0, "fim": 15.0, "deitar": 21.75, "acordar": 5.75, "itinerante": true,
		"camisa": Color("8a6d3b"), "cabelo": Color("9a9a94"), "pele": Color("c98f66"), "chapeu": Color("d8b25a"),
		"frases": ["A terra não gosta de quem tem pressa.", "Cheira-me que vem chuva. Ou então são as costas.", "Os tomates este ano estão uma categoria."]},
	{"id": "teresa", "nome": "Teresa Pires", "idade": 55, "g": "a", "casa": "casa3", "profissao": "merceeira",
		"local": "mercearia", "posto": "trabalho", "inicio": 9.0, "fim": 18.0, "deitar": 22.5, "acordar": 7.0,
		"camisa": Color("5f9a5a"), "cabelo": Color("8c7b75"), "pele": Color("e2b08c"),
		"frases": ["Faltam-me ovos. Faltam sempre ovos.", "O Joaquim esqueceu-se outra vez do almoço, aposto.", "Conheço cada cliente pela lista de compras."]},
	{"id": "sofia", "nome": "Sofia Matos", "idade": 45, "g": "a", "casa": "casa4", "profissao": "médica",
		"local": "clinica", "posto": "trabalho", "inicio": 8.0, "fim": 17.0, "deitar": 23.25, "acordar": 6.5,
		"camisa": Color("eef3f5"), "cabelo": Color("1f1a1a"), "pele": Color("a8714a"),
		"frases": ["Digo a toda a gente para descansar e eu nunca descanso.", "Vim para a vila à procura de sossego. Quase encontrei.", "Metade das consultas são só vontade de conversar."]},
	{"id": "tiago", "nome": "Tiago Ramos", "idade": 31, "g": "o", "casa": "casa5", "profissao": "mecânico",
		"local": "oficina", "posto": "trabalho", "inicio": 9.0, "fim": 18.0, "deitar": 0.5, "acordar": 8.0,
		"camisa": Color("37536e"), "cabelo": Color("4a2f1b"), "pele": Color("dba77f"), "chapeu": Color("b03a2e"),
		"frases": ["Aquele motor canta. Desafinado, mas canta.", "Se ouvires um barulho estranho, aumenta o rádio.", "Ainda hei-de restaurar um clássico só para mim."]},
	{"id": "vera", "nome": "Vera Lima", "idade": 27, "g": "a", "casa": "casa5", "profissao": "jardineira",
		"local": "parque", "posto": "jardim", "inicio": 7.5, "fim": 15.5, "deitar": 22.5, "acordar": 6.25, "itinerante": true,
		"camisa": Color("e0a63c"), "cabelo": Color("1c1512"), "pele": Color("8a5a3a"), "chapeu": Color("6f8f4a"),
		"frases": ["As roseiras estão a portar-se bem.", "Falo com as plantas. Elas não me interrompem.", "Quem é que pisou os meus canteiros?"]},
	{"id": "duarte", "nome": "Duarte Reis", "idade": 49, "g": "o", "casa": "casa6", "profissao": "carteiro",
		"local": "correios", "posto": "carta", "inicio": 8.0, "fim": 16.0, "deitar": 22.25, "acordar": 6.5, "itinerante": true,
		"camisa": Color("c8372d"), "cabelo": Color("55453a"), "pele": Color("e6b690"), "chapeu": Color("27364f"),
		"frases": ["Já ninguém escreve cartas de amor. Só contas.", "Vinte anos a andar e a vila continua do mesmo tamanho.", "Os cães já me conhecem pelo passo."]},
	{"id": "leonor", "nome": "Leonor Reis", "idade": 19, "g": "a", "casa": "casa6", "profissao": "estudante",
		"local": "escola", "posto": "aula", "inicio": 9.5, "fim": 15.5, "deitar": 0.75, "acordar": 8.25,
		"camisa": Color("e07a9a"), "cabelo": Color("d8a24a"), "pele": Color("f4d2b6"),
		"frases": ["Depois do exame vou ver o mar. Prometo.", "E se eu me fosse embora da vila? E se ficasse?", "O meu pai conhece toda a gente. É um bocado embaraçoso."]},
	{"id": "americo", "nome": "Américo Fontes", "idade": 74, "g": "o", "casa": "casa7", "profissao": "reformado",
		"local": "parque", "posto": "patos", "inicio": 9.5, "fim": 12.0, "deitar": 21.5, "acordar": 6.5, "itinerante": true,
		"camisa": Color("6a7f96"), "cabelo": Color("e6e6e2"), "pele": Color("ecc3a2"),
		"frases": ["Aquele pato olha para mim como se me devesse dinheiro.", "No meu tempo esta praça era só terra batida.", "O segredo da idade é ter sempre onde ir."]},
]

## Texto de cada actividade: [a caminho, a fazer, registo no diário]
const ATIVIDADES := {
	"dormir": ["A ir para a cama", "A dormir", "Foi dormir"],
	"comer": ["A ir comer", "A comer", "Foi comer"],
	"trabalhar": ["A ir trabalhar", "A trabalhar", "Foi trabalhar"],
	"conviver": ["À procura de companhia", "A conviver", "Foi conviver"],
	"passear": ["A passear", "A apreciar a vista", "Foi passear"],
	"lazer": ["A ir descansar", "A relaxar com um livro", "Foi descansar"],
	"compras": ["A ir às compras", "A fazer compras", "Foi às compras"],
}

const TRABALHOS := {
	"horta": ["A ir para a horta", "A tratar da horta", "Foi para a horta"],
	"jardim": ["A ir tratar do jardim", "A cuidar do jardim", "Foi tratar do jardim"],
	"carta": ["A distribuir correio", "A entregar correio", "Foi distribuir correio"],
	"patos": ["A ir ver os patos", "A dar de comer aos patos", "Foi ver os patos"],
	"aula": ["A ir para as aulas", "A estudar", "Foi para as aulas"],
}

const PENSAMENTOS := {
	"dormir": ["Zzz... pão... nuvens... zzz...", "Zzz... só mais cinco minutos...", "Zzz... porque é que o pato está a conduzir?... zzz..."],
	"comer": ["Mmm. Era mesmo disto que eu precisava.", "Devia comer mais devagar.", "Barriga cheia, cabeça arrumada."],
	"trabalhar": ["Vamos lá, uma coisa de cada vez.", "O dia rende quando não olho para o relógio.", "Está quase. Quase, quase."],
	"conviver": ["Gosto destes bocadinhos à conversa.", "Será que falei demais?", "Há sempre novidades nesta vila."],
	"passear": ["Que bem que sabe apanhar ar.", "Nunca tinha reparado naquela árvore.", "Sem destino também se chega a algum lado."],
	"lazer": ["Finalmente, um bocadinho só para mim.", "Já li esta página três vezes.", "Hoje não quero pensar em nada."],
	"compras": ["Leite, ovos, e... o que era mesmo?", "Vinha só buscar uma coisa. Já levo cinco.", "Isto está cada vez mais caro."],
	"fome": ["Tenho a barriga a dar horas.", "Comia qualquer coisa agora.", "Só consigo pensar em comida."],
	"sono": ["Estou tão cansad{o}...", "Os olhos fecham-se-me sozinhos.", "Dava tudo por uma cama."],
	"solidao": ["Há quanto tempo não converso com alguém?", "Está tudo tão calado hoje.", "Apetecia-me companhia."],
	"controlado": ["Espera... fui eu que decidi vir para aqui?", "As minhas pernas andam sozinhas. Que sensação.", "Sinto-me observad{o}. Por dentro.", "Engraçado, hoje não me falta iniciativa."],
	"falta": ["Eu não devia estar a trabalhar a esta hora?", "Vão dar pela minha falta no trabalho."],
	"largado": ["Hã? O que é que eu vim fazer para aqui?", "Que branca... Onde é que eu ia?", "Tive a sensação de não ser eu. Adiante."],
}

## Respostas quando alguém mete conversa, conforme o que a pessoa está a fazer.
const FALAS := {
	"dormir": ["Zzz... agora não... zzz..."],
	"comer": ["Queres provar? Está uma delícia.", "Desculpa, estava de boca cheia!"],
	"trabalhar": ["Olá! Agora estou a meio do trabalho, mas diz.", "Hoje não tenho mãos a medir."],
	"conviver": ["Senta-te aqui um bocadinho!", "Já soubeste da última?"],
	"passear": ["Que belo dia para esticar as pernas.", "Também andas a passear?"],
	"lazer": ["Shh, estou na melhor parte do livro.", "Estava mesmo a precisar de uma pausa."],
	"compras": ["Sabes a que preço estão os tomates?", "Esqueci-me da lista em casa..."],
	"caminho": ["Olá! Vou com um bocadinho de pressa.", "Bom ver-te! Acompanhas-me?"],
}

const NOMES_PONTO := {
	"cama": "Dormir", "comer": "Comer", "trabalho": "Trabalhar", "aula": "Estudar", "convivio": "Sentar e conviver",
	"lazer": "Relaxar", "compras": "Fazer compras", "horta": "Tratar da horta", "jardim": "Cuidar do jardim",
	"carta": "Entregar correio", "patos": "Dar de comer aos patos", "passeio": "Apreciar a vista",
}

const ATIVIDADE_DO_PONTO := {
	"cama": "dormir", "comer": "comer", "trabalho": "trabalhar", "aula": "trabalhar", "convivio": "conviver",
	"lazer": "lazer", "compras": "compras", "horta": "trabalhar", "jardim": "trabalhar", "carta": "trabalhar",
	"patos": "trabalhar", "passeio": "passear",
}
