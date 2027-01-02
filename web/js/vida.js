"use strict";
// ===== A vida: perícias, amores, lojas, palco, ginásio e objetivos =====

// --- Perícias: a experiência vira nível de 0 a 10
const nivelPericia = xp => Math.min(10, Math.floor(Math.sqrt(xp / 12)));
const NOMES_PERICIA = { forca: 'Força', voz: 'Voz', negocio: 'Negócio', charme: 'Charme' };
const TITULOS = {
	palco: [[70, 'Estrela da rádio'], [45, 'Voz da vila'], [20, 'Artista da taberna'], [5, 'Voz de estreia'], [0, 'Canta no duche']],
	arena: ['Sem provas de força', 'Braço de estreia', 'Pulso conhecido', 'Terror da mesa', 'Desafiante ao título', 'Campeão do braço de ferro'],
};
const tituloPalco = h => TITULOS.palco.find(([f]) => h.fama >= f && (f === 0 || h.pericias.voz > 0))[1];
const tituloArena = h => TITULOS.arena[h.arena].replace('Campeão', h.d.g === 'a' ? 'Campeã' : 'Campeão');
const pessoa = id => jogo.gente.find(h => h.id === id);

function treinarPericia(h, qual, xp) {
	const antes = nivelPericia(h.pericias[qual]);
	h.pericias[qual] += xp;
	const agora = nivelPericia(h.pericias[qual]);
	if (agora > antes && h === jogo.corpo) { avisar(`${NOMES_PERICIA[qual]} subiu para ${agora}`); som('subir'); }
}

// --- Notícias da vila, para se dar pela vida dos outros
const noticias = [];
function noticia(t) {
	noticias.unshift({ hora: horaTexto(), t }); noticias.length = Math.min(12, noticias.length);
	if (typeof mostrarNoticia === 'function') mostrarNoticia(t);
}

// --- Lojas à venda
const TIPOS_LOJA = {
	flores: { nome: 'Florista', artigo: 'ramos', custo: 4, cor: '#c2527a' },
	discos: { nome: 'Discos e Violas', artigo: 'discos', custo: 6, cor: '#3d6d8c' },
	armas: { nome: 'Antiguidades e Relíquias', artigo: 'velharias', custo: 9, cor: '#8c5a2b' },
};
const PRECOS = [{ nome: 'Barato', m: 1.5, p: 0.97 }, { nome: 'Justo', m: 2.2, p: 0.8 }, { nome: 'Caro', m: 3.4, p: 0.48 }];
const lojas = {};
for (const id in EDIFICIOS) if (EDIFICIOS[id].tipo === 'venda') lojas[id] = { dono: '', tipo: '', stock: 0, itens: [], preco: 1, aprendiz: false, fama: 0, vendidos: 0, hoje: 0, ontem: 0, dia: 0 };
const donoDaLoja = id => pessoa(lojas[id].dono);
const lojaDe = h => Object.keys(lojas).find(id => lojas[id].dono === h.id) || '';
const nomeDaLoja = id => lojas[id].dono ? `${TIPOS_LOJA[lojas[id].tipo].nome} ${donoDaLoja(id).d.g === 'a' ? 'da' : 'do'} ${donoDaLoja(id).primeiro}` : EDIFICIOS[id].nome;
const custoLoja = id => lojas[id].dono ? Math.round(EDIFICIOS[id].preco * 1.6) : EDIFICIOS[id].preco;
function lojaAberta(id) {
	const l = lojas[id], d = l.dono && donoDaLoja(id);
	if (!d) return false;
	return l.aprendiz && entre(jogo.hora, 9, 20) || !!d.ponto && d.ponto.local === id && d.ponto.tipo === 'trabalho' && d.estado === FAZER;
}
function comprarLoja(h, id, tipo) {
	const preco = custoLoja(id), l = lojas[id];
	if (h.dinheiro < preco) return `Faltam ${Math.ceil(preco - h.dinheiro)} €.`;
	if (lojaDe(h)) return 'Uma loja de cada vez.';
	h.dinheiro -= preco;
	if (l.dono) { const v = donoDaLoja(id); v.dinheiro += preco; devolverEmprego(v); noticia(`${v.primeiro} vendeu a loja a ${h.primeiro}.`); }
	Object.assign(l, { dono: h.id, tipo, stock: 8, itens: [], preco: 1, aprendiz: false, hoje: 0, ontem: 0, vendidos: 0, dia: Math.floor(jogo.tempo / 24) });
	empregarNaLoja(h, id);
	h.registar('Comprou ' + nomeDaLoja(id));
	noticia(`Abriu na vila: ${nomeDaLoja(id)}.`);
	return '';
}
function empregarNaLoja(h, id) {
	Object.assign(h.d, { loja: id, local: id, posto: 'trabalho', inicio: 9, fim: 18, itinerante: false, profissao: h.d.g === 'a' ? 'dona de loja' : 'dono de loja' });
}
function devolverEmprego(h) { const o = HABITANTES.find(d => d.id === h.id); Object.assign(h.d, { loja: '', local: o.local, posto: o.posto, inicio: o.inicio, fim: o.fim, itinerante: !!o.itinerante, profissao: o.profissao }); }
function abastecer(h, id, n) {
	const l = lojas[id], custo = n * TIPOS_LOJA[l.tipo].custo;
	if (h.dinheiro < custo) return `Faltam ${Math.ceil(custo - h.dinheiro)} €.`;
	if (l.stock + n > 40) return 'As prateleiras não levam mais.';
	h.dinheiro -= custo; l.stock += n;
	return '';
}
// Um freguês chega ao expositor: compra ou não, conforme o preço e a fama da casa.
function venderA(cliente, id) {
	const l = lojas[id], dono = donoDaLoja(id), neg = nivelPericia(dono.pericias.negocio), p = PRECOS[l.preco];
	const chance = p.p + neg * 0.03 + dono.fama * 0.002 + (cliente.afinidade[dono.id] || 0) * 0.001;
	if (l.itens.length && Math.random() < 0.45) { // peças trazidas das catacumbas: um viajante paga bem por elas
		const item = l.itens.shift(), v = Math.round(item.valor * (0.9 + neg * 0.06));
		return cobrar(l, dono, cliente, v, item.nome, 6);
	}
	if (!l.stock || Math.random() > chance) { cliente.dizer(l.stock ? 'Está caro para mim. Fica para a próxima.' : 'Prateleiras vazias... que pena.'); l.fama = Math.max(0, l.fama - 1); return; }
	l.stock--;
	const v = Math.round(TIPOS_LOJA[l.tipo].custo * p.m + neg * 0.5);
	cliente.dinheiro = Math.max(0, cliente.dinheiro - v);
	cobrar(l, dono, cliente, v, '', 3);
}
function cobrar(l, dono, cliente, v, nome, xp) {
	dono.dinheiro += v; l.hoje += v; l.vendidos++; l.fama = Math.min(100, l.fama + (l.preco === 2 ? 0.5 : 1.5));
	treinarPericia(dono, 'negocio', xp);
	cliente.dizer(nome ? `Levo já isto: ${nome}!` : escolher(['Era mesmo isto.', 'Fique com o troco.', 'Volto para a semana.']));
	flutuar(cliente, `+${v} €`, '#f0cf6a');
	if (dono === jogo.corpo) { som('moeda'); if (nome) avisar(`Vendeste ${nome} por ${v} €`); }
}
function diaDasLojas() { // uma vez por dia: fecha a caixa e paga ao aprendiz
	const dia = Math.floor(jogo.tempo / 24);
	for (const id in lojas) {
		const l = lojas[id];
		if (!l.dono || l.dia === dia) continue;
		const d = donoDaLoja(id);
		l.dia = dia; l.ontem = l.hoje; l.hoje = 0;
		if (l.aprendiz) { if (d.dinheiro >= 20) d.dinheiro -= 20; else { l.aprendiz = false; if (d === jogo.corpo) avisar('O aprendiz foi-se embora: não havia como lhe pagar.'); } }
		if (!d.controlado && l.stock < 12 && d.dinheiro > 70) abastecer(d, id, 10);
	}
}

// --- Amores
const familia = (a, b) => !!FAMILIAS[a.id] && FAMILIAS[a.id] === FAMILIAS[b.id] && a.par !== b.id;
const compativeis = (a, b) => a.par === b.id || !familia(a, b) && !a.par && !b.par && Math.abs(a.d.idade - b.d.idade) <= 20;
const amorEntre = (a, b) => a.amor[b.id] || 0;
function apaixonar(a, b, n) { for (const [x, y] of [[a, b], [b, a]]) x.amor[y.id] = limitar((x.amor[y.id] || 0) + n, 0, 100); }
const faseAmor = (a, b) => {
	const v = amorEntre(a, b);
	if (a.par === b.id) return a.casado ? 'Casados' : 'Namorados';
	return v >= 60 ? 'Perdidos um pelo outro' : v >= 25 ? 'Há aqui qualquer coisa' : v > 0 ? 'Troca de olhares' : a.afinidade[b.id] > 45 ? 'Amigos' : 'Conhecidos';
};
function juntar(a, b) {
	a.par = b.id; b.par = a.id; apaixonar(a, b, 10);
	for (const [x, y] of [[a, b], [b, a]]) { x.registar('Começou a namorar com ' + y.primeiro); x.afinidade[y.id] = Math.max(80, x.afinidade[y.id]); }
	noticia(`${a.primeiro} e ${b.primeiro} andam juntos.`);
}
function separar(a, b) {
	for (const x of [a, b]) { x.par = ''; x.casado = false; x.segue = null; }
	a.amor[b.id] = b.amor[a.id] = 0;
	noticia(`${a.primeiro} e ${b.primeiro} separaram-se.`);
}
const acompanhantes = h => jogo.gente.filter(o => o.segue === h);
function dispensar(h) { for (const o of acompanhantes(h)) { o.segue = null; o.encontro = null; if (naCripta(o)) sairDaCripta(o); o.parar(); o.decidir(); } }

// O que se pode fazer com alguém: devolve [{ texto, nota, faz }] para a janela de diálogo.
function opcoesCom(a, b) {
	const r = [], nome = b.primeiro, juntos = a.par === b.id, podem = compativeis(a, b), v = amorEntre(a, b);
	const dizer = (t, bom) => { b.dizer(t); return { t, bom }; };
	r.push({ texto: 'Conversar', faz: () => { a.conversar(b); return { t: b.fala, bom: true }; } });
	if (a === jogo.eu) recados(a, b, r, dizer);
	if (podem) {
		if (juntos) r.push({ texto: 'Dar um beijo', faz: () => {
			apaixonar(a, b, 2); a.social = Math.min(100, a.social + 10); b.social = Math.min(100, b.social + 10); coracoes(a, b, 8);
			return dizer(escolher(['Aqui? No meio da rua? Outra vez, então.', 'Estava a ver que não.', 'Fazes-me perder a hora.']), true);
		} });
		else r.push({ texto: 'Fazer um elogio', nota: `Charme ${nivelPericia(a.pericias.charme)}`, faz: () => {
			if (jogo.tempo - (a.galanteio[b.id] ?? -99) < 0.4) return dizer('Já me disseste isso há bocado. Mas continua.', false);
			a.galanteio[b.id] = jogo.tempo; treinarPericia(a, 'charme', 5);
			const chance = 0.42 + nivelPericia(a.pericias.charme) * 0.05 + a.fama / 250 + a.afinidade[b.id] / 300;
			if (Math.random() < chance) { apaixonar(a, b, 9); coracoes(a, b, 3); return dizer(escolher(['Dizes isso a toda a gente?', 'Fiquei sem resposta. E isso é raro.', 'Continua, que eu tenho tempo.', 'Tens lábia. Não é mau sinal.']), true); }
			apaixonar(a, b, -2);
			return dizer(escolher(['Essa já ouvi melhor.', 'Hum. Ensaiaste ao espelho?', 'Estou a trabalhar, sim?']), false);
		} });
		r.push({ texto: 'Oferecer flores', nota: '10 €', faz: () => {
			if (a.dinheiro < 10) return { t: 'Não tens dinheiro para flores.', bom: false };
			if (jogo.tempo - (a.flores[b.id] ?? -99) < 12) return dizer('Ainda tenho as outras na jarra.', false);
			a.dinheiro -= 10; a.flores[b.id] = jogo.tempo; apaixonar(a, b, 12); treinarPericia(a, 'charme', 6); coracoes(a, b, 6);
			return dizer(escolher(['São para mim? A sério?', 'Cheiram a jardim da Vera.', 'Já ninguém faz isto.']), true);
		} });
		if (!juntos && v >= 25 && !b.segue) r.push({ texto: 'Convidar para sair', faz: () => {
			if (b.horario && b.d.posto !== 'patos') return dizer(`Agora estou a trabalhar. Às ${horaCurta(b.d.fim)} já posso.`, false);
			b.parar(); b.segue = a; b.encontro = { t: 0, feito: false };
			avisar(`Leva ${nome} à taberna, ao café ou a um banco da praça e senta-te.`);
			return dizer(escolher(['Pensei que nunca mais perguntavas.', 'Vamos. Escolhes tu o sítio.']), true);
		} });
		if (!juntos && v >= 60) r.push({ texto: 'Pedir em namoro', faz: () => { juntar(a, b); coracoes(a, b, 14); som('amor'); return dizer(b.d.g === 'a' ? 'Sim. Sou tua, mas a última fatia de bolo é minha.' : 'Sim. Sou teu, mas a última fatia de bolo é minha.', true); } });
		if (juntos && !a.casado && v >= 90) r.push({ texto: 'Pedir em casamento', nota: '150 €', faz: () => {
			if (a.dinheiro < 150) return { t: 'O anel custa 150 €.', bom: false };
			a.dinheiro -= 150; a.casado = b.casado = true; coracoes(a, b, 24); som('amor');
			for (const [x, y] of [[a, b], [b, a]]) x.registar('Casou com ' + y.primeiro);
			noticia(`Há casamento: ${a.primeiro} e ${b.primeiro}!`);
			return dizer('Sim! Sim, claro que sim!', true);
		} });
	} else if (b.par && b.par !== a.id && !familia(a, b)) r.push({ texto: 'Fazer um elogio', faz: () => dizer(`És um amor. Mas ${pessoa(b.par).primeiro} ia ficar com ciúmes.`, false) });
	if (b.segue === a) r.push({ texto: 'Fica por aqui', faz: () => { b.segue = null; b.encontro = null; b.parar(); b.decidir(); return dizer('Até logo, então.', true); } });
	else if (juntos || a.afinidade[b.id] >= 45) r.push({ texto: 'Anda comigo', nota: juntos ? 'de braço dado' : 'faz-te companhia', faz: () => {
		if (b.energia < 20) return dizer('Hoje não. Estou de rastos.', false);
		if (acompanhantes(a).length >= 2) return dizer('Já levas gente a mais.', false);
		b.parar(); b.segue = a; return dizer(juntos ? 'Contigo, até ao fim da estrada.' : 'Vamos a isso.', true);
	} });
	if (a.mochila.length) { const i = [...a.mochila].sort((x, y) => x.valor - y.valor)[0]; r.push({ texto: 'Oferecer uma antiguidade', nota: i.nome, faz: () => {
		a.mochila.splice(a.mochila.indexOf(i), 1); const n = 8 + i.rar * 8; for (const [x, y] of [[a, b], [b, a]]) x.afinidade[y.id] = Math.min(100, x.afinidade[y.id] + n); if (podem) apaixonar(a, b, 5 + i.rar * 4); treinarPericia(a, 'charme', 4); coracoes(a, b, podem ? 4 : 2); som('amor');
		return dizer(escolher(['Para mim? Vou pô-la na cómoda da entrada.', 'A minha avó tinha uma igual!', 'Que coisa bonita. Onde é que a foste desencantar?']), true);
	} }); }
	if (b.id === 'sofia' || b.id === 'iris') r.push({ texto: 'Comprar um chá quente', nota: '12 €', faz: () => {
		if (a.dinheiro < 12) return dizer('Fiado, só amanhã.', false);
		a.dinheiro -= 12; a.pocoes++; som('moeda'); return dizer(b.id === 'sofia' ? 'Um gole de cada vez. É receita médica.' : 'Receita da minha avó. Não perguntes.', true);
	} });
	if (b.id === 'helena') r.push({ texto: 'Pedir uma lição de força', nota: '15 €', faz: () => {
		if (a.dinheiro < 15) return dizer('Não treino de graça.', false);
		if (a.energia < 15) return dizer('Mal te aguentas em pé. Dorme primeiro.', false);
		a.dinheiro -= 15; a.energia -= 12; treinarPericia(a, 'forca', 30); som('aperto'); return dizer('Costas direitas. Outra vez. Outra vez!', true);
	} });
	if (juntos && !a.casado) r.push({ texto: 'Acabar tudo', faz: () => { separar(a, b); return dizer('Pronto. Fica com os discos.', false); } });
	if (jogo.eu.poder && !naCripta(b)) r.push({ texto: 'Entrar na cabeça', poder: true, faz: () => jogo.possuir(b) });
	return r;
}

// Recados: quem chega sem profissão ganha a vida (e conhece a vila) a levar coisas de uns aos outros.
const aoA = o => (o.d.g === 'a' ? 'à ' : 'ao ') + o.primeiro, doDa = o => (o.d.g === 'a' ? 'da ' : 'do ') + o.primeiro;
const COISAS = ['esta carta', 'este embrulho', 'esta chave', 'este frasco', 'este livro'];
function recados(a, b, r, dizer) {
	const m = a.recado;
	if (m && m.para === b.id) r.push({ texto: `Entregar ${m.coisa}`, nota: '12 €', faz: () => {
		const de = pessoa(m.de); a.recado = null; a.recados++; a.dinheiro += 12; som('moeda'); treinarPericia(a, 'charme', 4);
		for (const o of [b, de]) { o.afinidade[a.id] = Math.min(100, o.afinidade[a.id] + 12); a.afinidade[o.id] = Math.min(100, a.afinidade[o.id] + 12); o.afinidade[o === b ? de.id : b.id] = Math.min(100, o.afinidade[o === b ? de.id : b.id] + 6); }
		a.registar(`Levou um recado ${doDa(de)} ${aoA(b)}`); return dizer(escolher([`Era do que eu estava à espera. Toma, pelo caminho.`, `${de.primeiro} lembrou-se! Fica com isto.`, 'Não abriste, pois não? Bem. Toma lá.']), true);
	} });
	else if (!m) r.push({ texto: 'Precisas de alguma coisa?', faz: () => {
		if (jogo.tempo - (a.pediu[b.id] ?? -99) < 6) return dizer('Por agora está tudo feito. Passa mais logo.', false);
		const o = escolher(jogo.gente.filter(o => o !== a && o !== b && !o.dorme && !o.carro)); if (!o) return dizer('A esta hora? Já dorme tudo.', false);
		a.pediu[b.id] = jogo.tempo; a.recado = { de: b.id, para: o.id, coisa: escolher(COISAS) };
		return dizer(`Leva ${a.recado.coisa} ${aoA(o)}. Paga quem recebe.`, true);
	} });
}

// --- Encontros do modo automático e do dia a dia (extensões do Habitante)
Object.assign(Habitante.prototype, {
	praticar(h) { // horas passadas a fazer uma coisa ensinam-na
		const p = this.estado === FAZER && this.ponto && this.ponto.tipo;
		if (p === 'palco') { this.pericias.voz += h * 9; this.fama = Math.min(100, this.fama + h * 0.8); this.social = Math.min(100, this.social + h * 8); }
		else if (p === 'danca') { this.pericias.charme += h * 6; this.fama = Math.min(100, this.fama + h * 0.6); }
		else if (p === 'treino') { treinarPericia(this, 'forca', h * 16); this.energia -= h * 7; }
		else if (this.d.loja && this.aFazer('trabalhar')) this.pericias.negocio += h * 2;
	},
	sonhar(r, h, tarde, capricho) {
		if (this.horario) return;
		const s = this.sonho, lua = capricho(2);
		if (s === 'palco' && entre(h, 17, 23.5)) r.push(['cantar', 34 + lua, 'sonha com o palco']);
		if (s === 'arena' && entre(h, 8, 22.5) && this.energia > 40) r.push(['treinar', 34 + lua, 'quer o cinto de campeão']);
		if (s === 'amor' || this.par) r.push(['conviver', (36 + lua) * tarde, this.par ? `quer estar com ${pessoa(this.par).primeiro}` : 'anda à procura do amor']);
		if (s === 'loja' && !this.d.loja && !this.controlado && !lojas.loja2.dono && this.dinheiro > custoLoja('loja2') + 40) comprarLoja(this, 'loja2', escolher(Object.keys(TIPOS_LOJA)));
	},
	namoriscar(c, h) {
		for (const o of c) {
			if (!compativeis(this, o)) continue;
			if (this.par === o.id) { apaixonar(this, o, h * 4); if (Math.random() < h * 3) coracoes(this, o, 1); }
			else if (this.encontro && o === this.segue || o.encontro && this === o.segue) {
				const e = this.encontro || o.encontro;
				if (this.encontro && !e.feito && (e.t += h) > 0.75) {
					e.feito = true; apaixonar(this, o, 26); coracoes(this, o, 12); som('amor');
					this.dizer(escolher(['Não queria que esta noite acabasse.', 'Ri-me mais hoje do que no ano todo.'])); avisar(`O encontro correu bem. ${this.primeiro} gosta de ti.`);
					this.registar('Saiu com ' + o.primeiro); o.registar('Saiu com ' + this.primeiro);
				}
			} else if (!this.controlado && !o.controlado && this.afinidade[o.id] > 45) {
				apaixonar(this, o, h * (this.sonho === 'amor' || o.sonho === 'amor' ? 9 : 3));
				if (amorEntre(this, o) >= 70) juntar(this, o);
			}
		}
	},
	acompanhar(dt) {
		const l = this.segue;
		if (this.energia < 8 && !naCripta(this)) { this.dizer('Já não posso mais. Vou para casa.'); this.segue = this.encontro = null; return this.decidir(); }
		if (l.carro) return;
		if (naCripta(l) !== naCripta(this)) { this.x = l.x; this.y = l.y; this.rota = []; }
		if (this.energia < 8) { this.segue = this.encontro = null; sairDaCripta(this); avisar(`${this.primeiro} já não podia mais e voltou para a vila.`); return this.decidir(); }
		if (l.estado === FAZER && l.ponto) { // senta-se ao pé de quem acompanha
			if (!this.ponto || this.sentadoCom !== l.ponto) {
				this.soltar(); this.sentadoCom = l.ponto;
				const q = l.atividade, perto = pontos.filter(p => !p.ocupante && p.tipo === l.ponto.tipo && p.local === l.ponto.local && dist(p, l.ponto) < 110 && ['conviver', 'comer', 'lazer', 'passear'].includes(q)).sort((a, b) => dist(a, l.ponto) - dist(b, l.ponto))[0];
				if (perto) { this.ocupar(perto); this.rota = caminho(this, perto); this.i = 0; this.estado = CAMINHO; this.atividade = q; return; }
			}
			if (this.ponto && this.estado === CAMINHO) return this.seguir(dt);
			if (this.ponto) return;
		} else if (this.ponto || this.estado === FAZER) this.parar();
		const k = dist(this, l);
		if (k < 34) { this.olhar(l); this.rota = []; return; }
		if ((this.refazer -= dt) <= 0 || !this.rota.length) { this.refazer = 0.35; this.rota = caminho(this, l); this.i = this.rota.length > 1 ? 1 : 0; }
		andarNaRota(this, dt, Math.min(260, 100 + k * 1.2));
	},
});
function andarNaRota(h, dt, vel) {
	let falta = vel * dt, a;
	while (falta > 0 && (a = h.rota[h.i])) {
		const k = dist(h, a); h.olhar(a);
		if (k <= falta) { h.x = a.x; h.y = a.y; falta -= k; h.i++; } else { h.x += (a.x - h.x) / k * falta; h.y += (a.y - h.y) / k * falta; falta = 0; }
	}
	h.anda = true; h.passo += dt * vel / 9;
}

// Enche a casa quando há espetáculo: quem está livre e fora de vista aparece nos lugares.
function chamarPublico(local, n) {
	const lugares = pontos.filter(p => p.local === local && p.tipo === 'convivio' && !p.ocupante);
	const livres = jogo.gente.filter(h => !h.controlado && !h.segue && !h.carro && !h.dorme && !h.horario && edificioEm(h) !== local).sort((a, b) => b.afinidade[jogo.corpo.id] - a.afinidade[jogo.corpo.id]);
	for (const h of livres.slice(0, n)) {
		const p = lugares.splice(Math.floor(Math.random() * lugares.length), 1)[0];
		if (!p) break;
		h.parar(); h.ocupar(p); h.motivo = 'veio ver o espetáculo'; h.fazer(p); h.duracao = 1.4;
	}
	return publico(local);
}
const publico = local => jogo.gente.filter(h => h !== jogo.corpo && !h.carro && !h.dorme && edificioEm(h) === local && h.estado === FAZER && !['palco', 'danca'].includes(h.ponto && h.ponto.tipo));

// Fim de um concerto: `pct` é a parte das notas certas, de 0 a 1.
function fecharConcerto(h, pct) {
	const gente = publico('taberna'), voz = nivelPericia(h.pericias.voz), ganho = Math.round(gente.length * (1.5 + voz * 0.8 + h.fama * 0.04) * pct * (pct > 0.5 ? 1 : 0.4)), fama = pct > 0.45 ? 2 + pct * 7 : -1;
	h.dinheiro += ganho; h.fama = limitar(h.fama + fama, 0, 100); h.concertos++; h.energia = Math.max(0, h.energia - 8); h.social = Math.min(100, h.social + 25);
	treinarPericia(h, 'voz', 14 + pct * 26);
	for (const o of gente) { o.afinidade[h.id] = Math.min(100, o.afinidade[h.id] + pct * 8); if (compativeis(h, o) && pct > 0.7) apaixonar(h, o, 5); o.dizer(pct > 0.75 ? escolher(['Bravo!', 'Outra! Outra!', 'Que voz!']) : pct > 0.45 ? 'Não foi mau, não foi mau.' : escolher(['Desçam-lhe o pano!', 'O gato canta melhor.'])); }
	h.registar(`Deu um concerto: ${Math.round(pct * 100)}% certo`);
	if (pct > 0.75) noticia(`${h.primeiro} encheu a taberna de palmas.`);
	return { ganho, fama, gente: gente.length };
}

// --- Objetivos: um fio condutor por sonho, sem obrigar a nada
const OBJETIVOS = {
	novo: ['Vida nova', [
		['Mete conversa com alguém da vila', h => h.poder, () => 'Clica numa pessoa'],
		['Chega-te a alguém e entra-lhe na cabeça', h => h.possessoes >= 1, () => 'Só funciona de perto'],
		['Leva um recado', h => h.recados >= 1, () => 'Pergunta a alguém se precisa de alguma coisa'],
		['Conhece 6 pessoas', h => Object.keys(h.conhecidos).length >= 6, h => `${Object.keys(h.conhecidos).length} / 6`],
		['Junta 100 €', h => h.dinheiro >= 100, h => `${Math.floor(h.dinheiro)} / 100 €. Há biscates em quase todas as portas`]]],
	loja: ['Lojista', [
		['Junta 180 € para a Loja do Largo', h => h.dinheiro >= 180 || lojaDe(h), h => `${Math.min(180, Math.floor(h.dinheiro))} / 180 €`],
		['Compra a loja, a nascente da praça', h => lojaDe(h), () => ''],
		['Vende 6 artigos: põe-te ao balcão', h => lojaDe(h) && lojas[lojaDe(h)].vendidos >= 6, h => `${lojaDe(h) ? lojas[lojaDe(h)].vendidos : 0} / 6`],
		['Contrata um aprendiz', h => lojaDe(h) && lojas[lojaDe(h)].aprendiz, () => ''],
		['Põe à venda uma relíquia das catacumbas', h => lojaDe(h) && lojas[lojaDe(h)].itens.length, () => ''],
		['Chega a 500 €', h => h.dinheiro >= 500, h => `${Math.floor(h.dinheiro)} / 500 €`]]],
	palco: ['Artista', [
		['Vai à Taberna da Lua e sobe ao palco', h => h.concertos >= 1, () => 'Aberta das 17:00 às 2:30'],
		['Chega a 10 de fama', h => h.fama >= 10, h => `${Math.floor(h.fama)} / 10`],
		['Leva a voz ao nível 3', h => nivelPericia(h.pericias.voz) >= 3, h => `${nivelPericia(h.pericias.voz)} / 3`],
		['Torna-te a Voz da vila', h => h.fama >= 45, h => `${Math.floor(h.fama)} / 45 de fama`],
		['Torna-te Estrela da rádio', h => h.fama >= 70, h => `${Math.floor(h.fama)} / 70 de fama`]]],
	arena: ['Atleta', [
		['Levanta pesos no ginásio até Força 1', h => nivelPericia(h.pericias.forca) >= 1, () => 'Ginásio do Tanoeiro, a nascente'],
		['Ganha a primeira partida de braço de ferro', h => h.arena >= 1, () => ''],
		['Chega a Força 3', h => nivelPericia(h.pericias.forca) >= 3, h => `${nivelPericia(h.pericias.forca)} / 3`],
		['Sobe a Terror da mesa', h => h.arena >= 3, h => `${h.arena} / 3 vitórias`],
		['Tira o cinto à Helena', h => h.arena >= 5, h => `${h.arena} / 5 vitórias`]]],
	amor: ['Coração', [
		['Elogia alguém livre até haver faísca', h => h.par || Object.values(h.amor).some(v => v >= 25), h => `${Math.round(Math.max(0, ...Object.values(h.amor)))} / 25`],
		['Tem um encontro: convida, leva e senta-te', h => h.par || Object.values(h.amor).some(v => v >= 50), () => ''],
		['Pede em namoro', h => h.par, h => `${Math.round(Math.max(0, ...Object.values(h.amor)))} / 60`],
		['Passeia de braço dado', h => h.par && pessoa(h.par).segue === h, () => ''],
		['Casa-te', h => h.casado, () => '']]],
};
const CRIPTA_OBJ = [1, 3, 6, 9];
function verObjetivo(h) {
	const [, passos] = OBJETIVOS[h.sonho];
	if (h.objetivo < passos.length && passos[h.objetivo][1](h)) {
		h.objetivo++; h.dinheiro += 15;
		avisar(`Objetivo cumprido · +15 €`); som('subir'); h.registar('Cumpriu: ' + passos[h.objetivo - 1][0]);
	}
}
