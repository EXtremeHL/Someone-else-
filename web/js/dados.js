"use strict";
// Conteúdo da vila: edifícios, zonas, habitantes e frases. Vem de Someone-else-/web/index.html, com o bairro novo a nascente.
const PLANTA_CASA = [
	"BfeB",
	"c..s",
	"Mc.s",
];

const EDIFICIOS = {
	"casa1": {"nome": "Casa do Forno", "tipo": "casa", "rect": [2, 5, 6, 5], "cor": "#b5533c"},
	"casa2": {"nome": "Casa das Letras", "tipo": "casa", "rect": [10, 5, 6, 5], "cor": "#a8653a"},
	"casa3": {"nome": "Casa dos Pires", "tipo": "casa", "rect": [44, 5, 6, 5], "cor": "#b5533c"},
	"casa4": {"nome": "Casa da Sofia", "tipo": "casa", "rect": [52, 5, 6, 5], "cor": "#8f4a4a"},
	"casa5": {"nome": "Casa Azul", "tipo": "casa", "rect": [2, 31, 6, 5], "cor": "#4f6d8f"},
	"casa6": {"nome": "Casa dos Reis", "tipo": "casa", "rect": [10, 31, 6, 5], "cor": "#a8653a"},
	"casa7": {"nome": "Casa do Américo", "tipo": "casa", "rect": [43, 31, 6, 5], "cor": "#8f4a4a"},
	"escola": {"nome": "Escola", "tipo": "servico", "rect": [22, 3, 9, 7], "cor": "#5b7f95",
		"planta": ["ee.w.ee", ".......", "r.r.r.r", "a.a.a.a", "......."]},
	"biblioteca": {"nome": "Biblioteca", "tipo": "servico", "rect": [33, 4, 6, 6], "cor": "#6d5a8c",
		"planta": ["eeee", "w...", "b..s", "Ms.s"]},
	"cafe": {"nome": "Café Central", "tipo": "comida", "rect": [2, 18, 7, 6], "cor": "#7a5230",
		"abre": 8.0, "fecha": 21.0, "planta": ["fww.e", "bbb..", "q...q", "Mc.cM"]},
	"padaria": {"nome": "Padaria", "tipo": "comida", "rect": [10, 18, 6, 6], "cor": "#c98b45",
		"abre": 7.0, "fecha": 19.0, "planta": ["fww.", "bbb.", "c...", "Mc.c"]},
	"oficina": {"nome": "Oficina", "tipo": "servico", "rect": [44, 18, 7, 6], "cor": "#5d6470",
		"planta": ["eeffe", "w...w", "kk...", "kk..."]},
	"mercearia": {"nome": "Mercearia", "tipo": "loja", "rect": [53, 18, 6, 6], "cor": "#5f8a4e",
		"abre": 9.0, "fecha": 19.0, "planta": ["eeee", "..w.", "e.bb", "em.m"]},
	"clinica": {"nome": "Clínica", "tipo": "servico", "rect": [22, 30, 8, 6], "cor": "#7fa3a8",
		"planta": ["fe..wk", "......", "bw....", "q....q"]},
	"correios": {"nome": "Correios", "tipo": "servico", "rect": [32, 30, 7, 6], "cor": "#b0413e",
		"planta": ["eeeee", "ww..e", "bbb..", "....q"]},
	// Bairro novo, a nascente
	"taberna": {"nome": "Taberna da Lua", "tipo": "taberna", "rect": [65, 3, 10, 7], "cor": "#6b2f3a",
		"abre": 17.0, "fecha": 2.5, "planta": ["DpP..wwe", "PPP.bbb.", ".......B", "q.q.Mc.q", "q.q...Mc"]},
	"arena": {"nome": "Ginásio do Tanoeiro", "tipo": "arena", "rect": [65, 16, 10, 8], "cor": "#54463c",
		"planta": ["t......q", ".RRRRR.q", ".RRrRR.q", "tRRTRR.q", ".RRRRR.q", "t.w..q.q"]},
	"loja1": {"nome": "Loja do Largo", "tipo": "venda", "rect": [77, 17, 6, 6], "cor": "#37675f", "preco": 180,
		"planta": ["eeee", "..w.", "e.bb", "em.m"]},
	"loja2": {"nome": "Loja da Esquina", "tipo": "venda", "rect": [77, 4, 6, 6], "cor": "#7b6532", "preco": 420,
		"planta": ["eeee", "..w.", "e.bb", "em.m"]},
	"capela": {"nome": "Capela Velha", "tipo": "capela", "rect": [66, 30, 7, 7], "cor": "#3f3d47",
		"planta": ["v.X.v", ".....", "nn.nn", ".....", "nn.nn"]},
	"casa8": {"nome": "Casa da Colina", "tipo": "casa", "rect": [78, 31, 6, 5], "cor": "#7a3f5c"},
};

// Zonas ao ar livre: nome e pontos por tipo.
const ZONAS = {
	"praca": {"nome": "Praça", "rect": [30, 15, 9, 10], "pontos": {
		"convivio": [[31, 17], [32, 17], [36, 17], [37, 17],
			[31, 22], [32, 22], [36, 22], [37, 22]]}},
	"parque": {"nome": "Parque", "rect": [21, 15, 9, 10], "pontos": {
		"patos": [[25, 16], [29, 19], [24, 22], [21, 19]],
		"jardim": [[22, 16], [28, 16], [22, 23], [28, 23], [26, 23]],
		"passeio": [[27, 16], [21, 21], [27, 22], [29, 21], [23, 23]]}},
	"horta": {"nome": "Horta", "rect": [51, 30, 7, 6], "pontos": {
		"horta": [[52, 31], [56, 31], [54, 33], [52, 35], [56, 35]]}},
	"cemiterio": {"nome": "Cemitério", "rect": [65, 29, 12, 8], "pontos": {}},
};

const HABITANTES = [
	{"id": "beatriz", "nome": "Beatriz Lopes", "idade": 34, "g": "a", "casa": "casa1", "profissao": "padeira",
		"local": "padaria", "posto": "trabalho", "inicio": 6.0, "fim": 14.0, "deitar": 21.5, "acordar": 5.0,
		"camisa": "#8f4f38", "cabelo": "#6b3a1e", "pele": "#e8b894",
		"frases": ["O segredo do pão está em não ter pressa.", "Se eu abrisse uma segunda padaria... não, que loucura.", "Cheiro a canela até quando não estou a trabalhar."]},
	{"id": "rui", "nome": "Rui Carvalho", "idade": 41, "g": "o", "casa": "casa1", "profissao": "dono do café",
		"local": "cafe", "posto": "trabalho", "inicio": 8.0, "fim": 17.5, "deitar": 23.0, "acordar": 6.75,
		"camisa": "#3f6f5a", "cabelo": "#2b2320", "pele": "#d9a67e",
		"frases": ["Quem serve cafés sabe tudo o que se passa na vila.", "Tenho de mandar arranjar aquela máquina.", "Um dia ainda escrevo um livro com as conversas do balcão."]},
	{"id": "marta", "nome": "Marta Nunes", "idade": 38, "g": "a", "casa": "casa2", "profissao": "professora",
		"local": "escola", "posto": "trabalho", "inicio": 9.0, "fim": 16.5, "deitar": 22.75, "acordar": 7.0,
		"camisa": "#c0504d", "cabelo": "#3a2418", "pele": "#f0c8a8",
		"frases": ["Ainda tenho uma pilha de testes para corrigir.", "Ensinar é repetir a mesma coisa de vinte maneiras.", "E se amanhã déssemos a aula no parque?"]},
	{"id": "clara", "nome": "Clara Vaz", "idade": 29, "g": "a", "casa": "casa2", "profissao": "bibliotecária",
		"local": "biblioteca", "posto": "trabalho", "inicio": 10.0, "fim": 18.0, "deitar": 0.0, "acordar": 8.0,
		"camisa": "#7d63a8", "cabelo": "#b8652e", "pele": "#f2cfb0",
		"frases": ["Alguém devolveu um livro com uma carta lá dentro.", "O silêncio também se arruma, prateleira a prateleira.", "Só mais um capítulo. Digo isto todas as noites."]},
	{"id": "joaquim", "nome": "Joaquim Pires", "idade": 58, "g": "o", "casa": "casa3", "profissao": "agricultor",
		"local": "horta", "posto": "horta", "inicio": 7.0, "fim": 15.0, "deitar": 21.75, "acordar": 5.75, "itinerante": true,
		"camisa": "#8a6d3b", "cabelo": "#9a9a94", "pele": "#c98f66", "chapeu": "#d8b25a",
		"frases": ["A terra não gosta de quem tem pressa.", "Cheira-me que vem chuva. Ou então são as costas.", "Os tomates este ano estão uma categoria."]},
	{"id": "teresa", "nome": "Teresa Pires", "idade": 55, "g": "a", "casa": "casa3", "profissao": "merceeira",
		"local": "mercearia", "posto": "trabalho", "inicio": 9.0, "fim": 18.0, "deitar": 22.5, "acordar": 7.0,
		"camisa": "#5f9a5a", "cabelo": "#8c7b75", "pele": "#e2b08c",
		"frases": ["Faltam-me ovos. Faltam sempre ovos.", "O Joaquim esqueceu-se outra vez do almoço, aposto.", "Conheço cada cliente pela lista de compras."]},
	{"id": "sofia", "nome": "Sofia Matos", "idade": 45, "g": "a", "casa": "casa4", "profissao": "médica",
		"local": "clinica", "posto": "trabalho", "inicio": 8.0, "fim": 17.0, "deitar": 23.25, "acordar": 6.5,
		"camisa": "#eef3f5", "cabelo": "#1f1a1a", "pele": "#a8714a",
		"frases": ["Digo a toda a gente para descansar e eu nunca descanso.", "Vim para a vila à procura de sossego. Quase encontrei.", "Metade das consultas são só vontade de conversar."]},
	{"id": "tiago", "nome": "Tiago Ramos", "idade": 31, "g": "o", "casa": "casa5", "profissao": "mecânico",
		"local": "oficina", "posto": "trabalho", "inicio": 9.0, "fim": 18.0, "deitar": 0.5, "acordar": 8.0,
		"camisa": "#37536e", "cabelo": "#4a2f1b", "pele": "#dba77f", "chapeu": "#b03a2e",
		"frases": ["Aquele motor canta. Desafinado, mas canta.", "Se ouvires um barulho estranho, aumenta o rádio.", "Ainda hei-de restaurar um clássico só para mim."]},
	{"id": "vera", "nome": "Vera Lima", "idade": 27, "g": "a", "casa": "casa5", "profissao": "jardineira",
		"local": "parque", "posto": "jardim", "inicio": 7.5, "fim": 15.5, "deitar": 22.5, "acordar": 6.25, "itinerante": true,
		"camisa": "#e0a63c", "cabelo": "#1c1512", "pele": "#8a5a3a", "chapeu": "#6f8f4a",
		"frases": ["As roseiras estão a portar-se bem.", "Falo com as plantas. Elas não me interrompem.", "Quem é que pisou os meus canteiros?"]},
	{"id": "duarte", "nome": "Duarte Reis", "idade": 49, "g": "o", "casa": "casa6", "profissao": "carteiro",
		"local": "correios", "posto": "carta", "inicio": 8.0, "fim": 16.0, "deitar": 22.25, "acordar": 6.5, "itinerante": true,
		"camisa": "#c8372d", "cabelo": "#55453a", "pele": "#e6b690", "chapeu": "#27364f",
		"frases": ["Já ninguém escreve cartas de amor. Só contas.", "Vinte anos a andar e a vila continua do mesmo tamanho.", "Os cães já me conhecem pelo passo."]},
	{"id": "leonor", "nome": "Leonor Reis", "idade": 19, "g": "a", "casa": "casa6", "profissao": "estudante",
		"local": "escola", "posto": "aula", "inicio": 9.5, "fim": 15.5, "deitar": 0.75, "acordar": 8.25,
		"camisa": "#e07a9a", "cabelo": "#d8a24a", "pele": "#f4d2b6",
		"frases": ["Depois do exame vou ver o mar. Prometo.", "E se eu me fosse embora da vila? E se ficasse?", "O meu pai conhece toda a gente. É um bocado embaraçoso."]},
	{"id": "americo", "nome": "Américo Fontes", "idade": 74, "g": "o", "casa": "casa7", "profissao": "reformado",
		"local": "parque", "posto": "patos", "inicio": 9.5, "fim": 12.0, "deitar": 21.5, "acordar": 6.5, "itinerante": true,
		"camisa": "#6a7f96", "cabelo": "#e6e6e2", "pele": "#ecc3a2",
		"frases": ["Aquele pato olha para mim como se me devesse dinheiro.", "No meu tempo esta praça era só terra batida.", "O segredo da idade é ter sempre onde ir."]},
	{"id": "valentina", "nome": "Valentina Cruz", "idade": 29, "g": "a", "casa": "casa8", "profissao": "bailarina",
		"local": "taberna", "posto": "danca", "inicio": 19.0, "fim": 23.5, "deitar": 2.5, "acordar": 10.0,
		"camisa": "#a3152b", "cabelo": "#1a0f12", "pele": "#d9a07a",
		"frases": ["Em Lisboa dançava para mil pessoas. Aqui danço para as que contam.", "O vestido vermelho fica. A discussão acabou.", "Gosto de quem me faz rir antes de me fazer promessas."]},
	{"id": "iris", "nome": "Íris Falcão", "idade": 33, "g": "a", "casa": "casa4", "profissao": "taberneira",
		"local": "taberna", "posto": "trabalho", "inicio": 17.0, "fim": 1.0, "deitar": 2.5, "acordar": 10.0,
		"camisa": "#2f5d50", "cabelo": "#8c2f1b", "pele": "#f0c6a6",
		"frases": ["Ninguém mente a quem lhe enche o copo.", "Debaixo da capela há coisas antigas. Dizem que são bonitas.", "Esta taberna ainda há-de ter o meu nome na porta."]},
	{"id": "helena", "nome": "Helena Prado", "idade": 34, "g": "a", "casa": "casa8", "profissao": "campeã de braço de ferro",
		"local": "arena", "posto": "trabalho", "inicio": 10.0, "fim": 19.0, "deitar": 23.5, "acordar": 7.0,
		"camisa": "#3a3f4b", "cabelo": "#c9a56a", "pele": "#c98a62",
		"frases": ["Cotovelo na mesa, ombro firme, boca fechada.", "Só perdi uma vez. Foi com uma porta empenada.", "Quem me tirar o cinto vai ter de o merecer."]},
	{"id": "gil", "nome": "Gil Serrano", "idade": 27, "g": "o", "casa": "casa7", "profissao": "cantor da taberna",
		"local": "taberna", "posto": "palco", "inicio": 20.0, "fim": 23.5, "deitar": 2.0, "acordar": 9.5,
		"camisa": "#4b3b6b", "cabelo": "#2a1a14", "pele": "#e3b08a", "chapeu": "#241f2b",
		"frases": ["Um refrão bom paga o jantar. Dois pagam a renda.", "A voz também se constipa. A alma é pior.", "Se me vires a falar sozinho, estou a ensaiar."]},
];

// A tua personagem: chega sem profissão e dorme no quarto alugado da taberna. O resto escolhe-se ao criá-la.
const RECEM_CHEGADO = { id: 'eu', casa: 'taberna', profissao: 'sem profissão', local: '', posto: '', inicio: 0, fim: 0, deitar: 23.5, acordar: 7.5,
	frases: ['Vim por uma semana. Já desfiz a mala.', 'Aqui ninguém sabe quem eu era. É um bom começo.', 'Preciso de trabalho. Ou de uma ideia melhor.', 'Esta gente pensa alto. Ou sou eu que oiço?'] };
const CRIAR = {
	nomes: { a: ['Amélia', 'Júlia', 'Inês', 'Laura', 'Rosa', 'Lídia'], o: ['Afonso', 'Vicente', 'Simão', 'Jaime', 'Álvaro', 'Baltazar'] },
	pele: ['#f4d2b6', '#e8b894', '#d9a07a', '#c98f66', '#a8714a', '#7a4a30', '#573322'],
	cabelo: ['#1a0f12', '#4a2f1b', '#8c4a22', '#b8652e', '#d8a24a', '#9a9a94', '#e6e6e2'],
	camisa: ['#8f2f2b', '#b0653a', '#b08a34', '#4f7a4a', '#2f6660', '#37536e', '#5b4684', '#a8577a', '#d8cbb0', '#33343c'],
	penteado: [['', 'Curto'], ['medio', 'Médio'], ['longo', 'Comprido'], ['ondas', 'Ondas'], ['rabo', 'Rabo'], ['coque', 'Coque']],
	roupa: [['', 'Calças'], ['colete', 'Colete'], ['media', 'Saia'], ['comprida', 'Saia comprida']],
	chapeu: [['', 'Nenhum'], ['boina', 'Boina'], ['palha', 'Palha'], ['fedora', 'Fedora']],
	rosto: [['', 'Limpo'], ['oculos', 'Óculos'], ['bigode', 'Bigode'], ['barba', 'Barba']],
};

// O que cada um quer da vida. Quem anda em modo automático persegue o seu sonho.
const SONHOS = {
	beatriz: 'loja', rui: 'loja', marta: 'amor', clara: 'palco', joaquim: 'amor', teresa: 'palco', sofia: 'amor', tiago: 'arena',
	vera: 'loja', duarte: 'arena', leonor: 'palco', americo: 'palco', valentina: 'amor', iris: 'loja', helena: 'arena', gil: 'amor',
};
const FAMILIAS = { beatriz: 'forno', rui: 'forno', joaquim: 'pires', teresa: 'pires', duarte: 'reis', leonor: 'reis' };
const CASAIS = [['beatriz', 'rui'], ['joaquim', 'teresa']];

// Texto de cada actividade: [a caminho, a fazer, registo no diário]
const ATIVIDADES = {
	"dormir": ["A ir para a cama", "A dormir", "Foi dormir"],
	"comer": ["A ir comer", "A comer", "Foi comer"],
	"trabalhar": ["A ir trabalhar", "A trabalhar", "Foi trabalhar"],
	"conviver": ["À procura de companhia", "A conviver", "Foi conviver"],
	"passear": ["A passear", "A apreciar a vista", "Foi passear"],
	"lazer": ["A ir descansar", "A relaxar com um livro", "Foi descansar"],
	"compras": ["A ir às compras", "A fazer compras", "Foi às compras"],
	"cantar": ["A caminho do palco", "A cantar", "Subiu ao palco"],
	"treinar": ["A ir treinar", "A levantar pesos", "Foi treinar"],
	"medir forças": ["A caminho da mesa", "No braço de ferro", "Foi ao braço de ferro"],
};

const TRABALHOS = {
	"horta": ["A ir para a horta", "A tratar da horta", "Foi para a horta"],
	"jardim": ["A ir tratar do jardim", "A cuidar do jardim", "Foi tratar do jardim"],
	"carta": ["A distribuir correio", "A entregar correio", "Foi distribuir correio"],
	"patos": ["A ir ver os patos", "A dar de comer aos patos", "Foi ver os patos"],
	"palco": ["A caminho do palco", "A cantar para a casa", "Foi cantar"],
	"danca": ["A caminho do palco", "A dançar", "Foi dançar"],
	"aula": ["A ir para as aulas", "A estudar", "Foi para as aulas"],
};

const PENSAMENTOS = {
	"dormir": ["Zzz... pão... nuvens... zzz...", "Zzz... só mais cinco minutos...", "Zzz... porque é que o pato está a conduzir?... zzz..."],
	"comer": ["Mmm. Era mesmo disto que eu precisava.", "Devia comer mais devagar.", "Barriga cheia, cabeça arrumada."],
	"trabalhar": ["Vamos lá, uma coisa de cada vez.", "O dia rende quando não olho para o relógio.", "Está quase. Quase, quase."],
	"conviver": ["Gosto destes bocadinhos à conversa.", "Será que falei demais?", "Há sempre novidades nesta vila."],
	"passear": ["Que bem que sabe apanhar ar.", "Nunca tinha reparado naquela árvore.", "Sem destino também se chega a algum lado."],
	"lazer": ["Finalmente, um bocadinho só para mim.", "Já li esta página três vezes.", "Hoje não quero pensar em nada."],
	"compras": ["Leite, ovos, e... o que era mesmo?", "Vinha só buscar uma coisa. Já levo cinco.", "Isto está cada vez mais caro."],
	"cantar": ["Esta nota é minha. Só minha.", "Ouviram-me? Ouviram mesmo?", "Um dia isto enche."],
	"treinar": ["Mais uma série. Só mais uma.", "O ferro não se queixa. Eu também não.", "Sobe, desce, respira."],
	"apaixonado": ["Hoje até a chuva me caía bem.", "Que cara de tolo que eu devo ter.", "Vou fingir que passei por ali por acaso."],
	"loja": ["Tenho de repor as prateleiras.", "O meu nome na porta. Quem diria.", "Cliente que entra devagar é cliente que compra."],
	"cripta": ["Cheira a terra molhada e a cera.", "Que sossego. Ouve-se a água a pingar.", "Quem é que acende estas velas? Que simpatia."],
	"fome": ["Tenho a barriga a dar horas.", "Comia qualquer coisa agora.", "Só consigo pensar em comida."],
	"sono": ["Estou tão cansad{o}...", "Os olhos fecham-se-me sozinhos.", "Dava tudo por uma cama."],
	"solidao": ["Há quanto tempo não converso com alguém?", "Está tudo tão calado hoje.", "Apetecia-me companhia."],
	"controlado": ["Espera... fui eu que decidi vir para aqui?", "As minhas pernas andam sozinhas. Que sensação.", "Sinto-me observad{o}. Por dentro.", "Engraçado, hoje não me falta iniciativa."],
	"falta": ["Eu não devia estar a trabalhar a esta hora?", "Vão dar pela minha falta no trabalho."],
	"largado": ["Hã? O que é que eu vim fazer para aqui?", "Que branca... Onde é que eu ia?", "Tive a sensação de não ser eu. Adiante."],
};

// Respostas quando alguém mete conversa, conforme o que a pessoa está a fazer.
const FALAS = {
	"dormir": ["Zzz... agora não... zzz..."],
	"comer": ["Queres provar? Está uma delícia.", "Desculpa, estava de boca cheia!"],
	"trabalhar": ["Olá! Agora estou a meio do trabalho, mas diz.", "Hoje não tenho mãos a medir."],
	"conviver": ["Senta-te aqui um bocadinho!", "Já soubeste da última?"],
	"passear": ["Que belo dia para esticar as pernas.", "Também andas a passear?"],
	"lazer": ["Shh, estou na melhor parte do livro.", "Estava mesmo a precisar de uma pausa."],
	"compras": ["Sabes a que preço estão os tomates?", "Esqueci-me da lista em casa..."],
	"cantar": ["Espera pelo refrão!", "Gostaste desta? É nova."],
	"treinar": ["Conta-me as repetições, anda.", "Fala, que eu continuo a levantar."],
	"medir forças": ["Agora não, que perco o braço!"],
	"caminho": ["Olá! Vou com um bocadinho de pressa.", "Bom ver-te! Acompanhas-me?"],
};

const NOMES_PONTO = {
	"cama": "Dormir", "comer": "Comer", "trabalho": "Trabalhar", "aula": "Estudar", "convivio": "Sentar e conviver",
	"lazer": "Relaxar", "compras": "Fazer compras", "horta": "Tratar da horta", "jardim": "Cuidar do jardim",
	"carta": "Entregar correio", "patos": "Dar de comer aos patos", "passeio": "Apreciar a vista",
	"palco": "Cantar no palco", "danca": "Dançar", "treino": "Levantar pesos", "ringue": "Braço de ferro", "cripta": "Descer às catacumbas",
};

const ATIVIDADE_DO_PONTO = {
	"cama": "dormir", "comer": "comer", "trabalho": "trabalhar", "aula": "trabalhar", "convivio": "conviver",
	"lazer": "lazer", "compras": "compras", "horta": "trabalhar", "jardim": "trabalhar", "carta": "trabalhar",
	"patos": "trabalhar", "passeio": "passear",
	"palco": "cantar", "danca": "cantar", "treino": "treinar", "ringue": "medir forças", "cripta": "descer",
};

