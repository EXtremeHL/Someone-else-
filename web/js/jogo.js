"use strict";
// ===== Estado do jogo, ações, gravação e controlos =====
const VELS = [1, 3, 10, 30], ALCANCE = 60;
const rato = { x: 0, y: 0, mundo: null, alvo: null, premido: false, toque: false, repetir: 0 };
const jogo = {
	gente: [], carros: [], monstros: [], projeteis: [], chao: [], tempo: 16.6, corpo: null, modo: 'vila', pausado: false, vel: 0, telhados: true, alvo: null, alfa: {}, interior: '', evento: null, duelo: null, janela: '',
	get hora() { return this.tempo % 24; },
	get velocidade() {
		if (this.pausado || this.janela) return 0;
		if (concerto) return 1;
		return this.modo === 'controlar' && (this.corpo.estado !== FAZER || emCombate(this.corpo) || this.duelo) ? 1 : VELS[this.vel];
	},
	carroAChegar(p) { return this.carros.some(c => { if (Math.abs(c.v) <= 15) return false; const l = c.local(p), s = Math.sign(c.v); return l.x * s > -30 && l.x * s < 110 && Math.abs(l.y) < 30; }); },
	passo(dt) { this.tempo += dt / 60; for (const h of this.gente) h.simular(dt); for (const c of this.carros) c.simular(dt); passoCombate(dt); },
	avancar(dt) { for (let f = dt * this.velocidade; f > 1e-4; f -= 0.1) this.passo(Math.min(f, 0.1)); },
	// --- O poder: só chega a quem está mesmo ao pé. O teu corpo fica em transe até voltares.
	eu: null,
	get possesso() { return !!this.corpo && this.corpo !== this.eu; },
	alcancavel() { // a pessoa mais próxima em quem podes entrar
		const h = this.corpo; if (!h || !this.eu.poder || this.modo !== 'controlar' || this.duelo || concerto || h.carro || h.vida <= 0 || naCripta(h)) return null;
		let m = null, d = ALCANCE; for (const o of this.gente) { if (o === h || o === this.eu || o.carro || o.escondida || o.vida <= 0 || naCripta(o) || edificioEm(o) !== edificioEm(h)) continue; const k = dist(o, h); if (k < d) { d = k; m = o; } }
		return m;
	},
	possuir(o) {
		const eu = this.eu; if (this.janela) fecharJanela(true);
		if (this.possesso) this.largarTudo(); else { dispensar(eu); eu.parar(); eu.destino = eu.presa = null; sairDaEstrada(eu); }
		this.corpo = o; this.modo = 'controlar'; o.tomar(); eu.possessoes++; verObjetivo(eu); efeito('nivel', o.x, o.y); som('nivel'); mudou(); avisar(`Estás na cabeça ${o.d.g === 'a' ? 'da' : 'do'} ${o.primeiro}`);
	},
	voltar() { if (!this.possesso) return; this.largarTudo(); this.corpo = this.eu; this.modo = 'controlar'; mudarDeSitio(); mudou(); },
	largarTudo() { if (this.duelo) fecharDuelo(); if (concerto) acabarConcerto(true); this.corpo.destino = null; this.corpo.largar(); rato.alvo = null; },
	alternar() { // deixa a pessoa viver sozinha e fica a ver por dentro
		if (!this.possesso) return;
		if (this.modo === 'observar') { this.modo = 'controlar'; const p = this.corpo.segue; this.corpo.tomar(); if (p) this.corpo.segue = null; } else { this.modo = 'observar'; this.largarTudo(); }
		mudou();
	},

	// O que está ao alcance da mão
	procurarAlvo() {
		const h = this.corpo; if (!h || this.duelo || concerto) return null;
		if (h.carro) return { tipo: 'sair', texto: 'Sair do carro', p: h };
		if (h.estado === FAZER) return { tipo: 'parar', texto: 'Parar', p: h };
		let m = null, d = Infinity; const ver = (o, x, max, r) => { if (x < max && x < d) { d = x; m = { ...r, o, p: o }; } };
		if (naCripta(h)) {
			ver(cripta.entrada, dist(cripta.entrada, h), 42, { tipo: 'subir', texto: 'Voltar à vila' });
			ver(cripta.saida, dist(cripta.saida, h), 42, { tipo: 'descer', texto: `Descer ao piso ${cripta.piso + 1}` });
			for (const b of cripta.baus) if (!b.aberto) ver(b, dist(b, h), 50, { tipo: 'bau', texto: 'Abrir a arca' });
		} else {
			const ed = edificioEm(h);
			for (const p of pontos) if (edificioEm(p) === ed && (!p.ocupante || ['palco', 'danca', 'treino'].includes(p.tipo) && !p.ocupante.controlado)) ver(p, dist(p, h), 32, this.acaoDoPonto(p, h));
			for (const c of this.carros) if (!c.rota) ver(c, Math.max(0, dist(c, h) - 14), 34, { tipo: 'carro', texto: 'Conduzir' });
		}
		for (const o of this.gente) if (o !== h && !o.carro && !o.escondida && naCripta(o) === naCripta(h) && edificioEm(o) === edificioEm(h) && !(o.segue === h && m)) ver(o, dist(o, h) * (o.segue === h ? 1.3 : 0.8), 40, o === this.eu ? { tipo: 'voltar', texto: 'Voltar ao teu corpo' } : { tipo: 'pessoa', texto: 'Falar com ' + o.primeiro });
		for (const i of this.chao) if (i.item && naCripta(i) === naCripta(h)) ver(i, dist(i, h) * 0.6, 24, { tipo: 'item', texto: 'Apanhar ' + i.item.nome });
		return m;
	},
	acaoDoPonto(p, h) {
		if (p.tipo === 'ringue') return { tipo: 'ringue', texto: h.arena >= 5 || h.id === 'helena' ? 'Defender o cinto' : `Lutar com ${ADVERSARIOS[Math.min(h.arena, 4)].nome}` };
		if (p.tipo === 'cripta') return { tipo: 'descer', texto: 'Descer às catacumbas' };
		if (p.tipo === 'palco') return { tipo: 'palco', texto: 'Dar um concerto' };
		if (lojas[p.local]) { const meu = lojas[p.local].dono === h.id; if (!meu && !(p.tipo === 'compras' && lojaAberta(p.local))) return { tipo: 'loja', texto: lojas[p.local].dono ? 'Fazer uma oferta' : 'Comprar esta loja' }; if (meu && p.tipo !== 'trabalho') return { tipo: 'loja', texto: 'Gerir a loja' }; if (meu) return { tipo: 'ponto', texto: 'Atender ao balcão' }; }
		if (h === this.eu && p.tipo === 'trabalho' && !h.d.loja) return { tipo: 'ponto', texto: 'Fazer um biscate, 7 € à hora' };
		return { tipo: 'ponto', texto: NOMES_PONTO[p.tipo] };
	},
	interagir(a = this.procurarAlvo()) {
		if (this.modo !== 'controlar' || this.pausado || this.janela || !a) return;
		const h = this.corpo; h.destino = null;
		switch (a.tipo) {
			case 'sair': return h.carro.sair();
			case 'parar': return h.parar();
			case 'pessoa': return abrirDialogo(a.o);
			case 'voltar': return this.voltar();
			case 'carro': dispensar(h); return a.o.entrar(h);
			case 'loja': return abrirLoja(edificioEm(a.o));
			case 'item': return apanhar(h, a.o);
			case 'bau': return abrirBau(a.o);
			case 'subir': return sairDaCripta(h);
			case 'descer': return descer(h, naCripta(h) ? cripta.piso + 1 : 1);
			case 'ringue': return comecarDuelo(h);
			case 'palco': { const e = aberto('taberna', this.hora) ? h.energia < 10 ? 'Sem energia não há voz. Vai dormir.' : h.usar(a.o) : 'A taberna só abre às 17:00.'; return e ? avisar(e) : comecarConcerto(h); }
			default: { const e = h.usar(a.o); if (e) avisar(e); }
		}
	},
};
function sairDaEstrada(h) { // um corpo em transe no meio da rua parava o trânsito
	if (naCripta(h) || !eEstrada(cel(h.x), cel(h.y))) return; let m = null, d = Infinity;
	for (let y = cel(h.y) - 4; y <= cel(h.y) + 4; y++) for (let x = cel(h.x) - 4; x <= cel(h.x) + 4; x++) { const p = { x: x * T + 16, y: y * T + 16 }; if (dentro(x, y) && !solido(x, y) && !eEstrada(x, y) && !edificioEm(p) && dist(p, h) < d) { d = dist(p, h); m = p; } }
	if (m) { h.x = m.x; h.y = m.y; }
}
const horaTexto = () => { const m = Math.floor(jogo.hora * 60); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const horaCurta = v => Math.floor(v) + ':' + String(Math.round(v % 1 * 60)).padStart(2, '0');
function mudarDeSitio() { const h = jogo.corpo; if (h) { cam.x = h.x; cam.y = h.y; } $('cortina').classList.remove('abre'); void $('cortina').offsetWidth; $('cortina').classList.add('abre'); rato.alvo = null; if (h) for (const id in EDIFICIOS) jogo.alfa[id] = id === edificioEm(h) ? 0 : 1; }

// --- Gravação neste navegador
const CHAVE = 'vila-possessao-3d', CAMPOS = ['x', 'y', 'energia', 'comida', 'social', 'dinheiro', 'compras', 'fama', 'arena', 'objetivo', 'concertos', 'nivel', 'xp', 'vida', 'pocoes', 'fundo'], OBJS = ['diario', 'afinidade', 'amor', 'pericias', 'equip', 'mochila', 'galanteio', 'flores'];
let gravar = true;
const EU = ['poder', 'possessoes', 'recados', 'recado', 'pediu', 'conhecidos'];
function criarEu(d) {
	HABITANTES.push(d); SONHOS.eu = 'novo'; pontos.find(p => p.tipo === 'cama' && p.local === d.casa).dono = 'eu';
	const h = new Habitante(d); Object.assign(h, { controlado: true, dinheiro: 40, poder: false, possessoes: 0, recados: 0, recado: null, pediu: {}, conhecidos: {} });
	for (const o of jogo.gente) o.afinidade.eu = h.afinidade[o.id] = 10; jogo.gente.push(h); return jogo.eu = h;
}
function guardar() {
	if (!gravar || $('entrada') && !$('entrada').hidden) return;
	try {
		const p = pontos.find(q => q.tipo === 'cripta'), gente = jogo.gente.map(h => { const o = { id: h.id, par: h.par, casado: h.casado, sonho: h.sonho }; for (const c of [...CAMPOS, ...OBJS]) o[c] = h[c]; if (naCripta(h)) { o.x = p.x; o.y = p.y + 36; } return o; });
		const eu = { d: HABITANTES.find(d => d.id === 'eu') }; for (const c of EU) eu[c] = jogo.eu[c];
		localStorage.setItem(CHAVE, JSON.stringify({ v: 2, tempo: jogo.tempo, corpo: jogo.corpo.id, eu, lojas, gente }));
	} catch (e) { /* sem armazenamento */ }
}
function carregar() {
	try {
		const s = JSON.parse(localStorage.getItem(CHAVE)); if (!s || ![1, 2].includes(s.v) || !Number.isFinite(s.tempo) || !Array.isArray(s.gente)) return null;
		for (const o of s.gente) { if (!(o.id === 'eu' ? s.eu && s.eu.d : pessoa(o.id)) || !CAMPOS.every(c => Number.isFinite(o[c])) || !OBJS.every(c => o[c] && typeof o[c] === 'object')) return null; }
		if (s.eu) { const h = criarEu(s.eu.d); for (const c of EU) if (s.eu[c] !== undefined) h[c] = s.eu[c]; }
		jogo.tempo = s.tempo;
		for (const o of s.gente) { const h = pessoa(o.id); for (const c of CAMPOS) h[c] = o[c]; h.par = pessoa(o.par) ? o.par : ''; h.casado = !!o.casado; if (OBJETIVOS[o.sonho]) h.sonho = o.sonho; h.diario = o.diario; h.mochila = o.mochila; h.equip = { arma: null, corpo: null, joia: null, ...o.equip }; for (const c of ['afinidade', 'amor', 'pericias', 'galanteio', 'flores']) Object.assign(h[c], o[c]); if (solidoEm(h.x, h.y)) { const [x, y] = celulaLivre(h); h.x = x * T + 16; h.y = y * T + 16; } }
		for (const id in lojas) if (s.lojas && s.lojas[id]) { Object.assign(lojas[id], s.lojas[id]); if (lojas[id].dono && pessoa(lojas[id].dono)) empregarNaLoja(pessoa(lojas[id].dono), id); else lojas[id].dono = ''; }
		return s;
	} catch (e) { return null; }
}

// --- Arranque do mundo
{
	const d1 = circuito(19.5, 13.5, 21, 13), d2 = circuito(18.5, 12.5, 23, 15), d3 = circuito(41.5, 13.5, 21, 13), P = Math.PI;
	jogo.carros.push(new Carro('#3a4f6b', { rota: d1, s: 0.1 }), new Carro('#a89a7a', { rota: d1, s: 0.6 }), new Carro('#3d5a3a', { rota: d2, s: 0.3, sentido: -1 }), new Carro('#5a2430', { rota: d3, s: 0.4 }));
	for (const [x, y, ang, cor] of [[8, 13.5, 0, '#8c2a22'], [41.5, 6, -P / 2, '#b08a34'], [50, 26.5, P, '#4b3a63'], [18.5, 33, P / 2, '#2f6660'], [69, 13.5, 0, '#23242a']]) jogo.carros.push(new Carro(cor, { x: x * T, y: y * T, ang }));
	jogo.gente = HABITANTES.map(d => new Habitante(d));
}
const jogoGuardado = carregar();
for (const h of jogo.gente) { if (h === jogo.eu) continue; const cama = pontos.find(p => p.dono === h.id); if (entre(jogo.hora, h.d.deitar, h.d.acordar) && dist(h, cama) < 20) { h.ocupar(cama); h.fazer(cama); } else h.decidir(); }
for (const id in EDIFICIOS) jogo.alfa[id] = 1;
carros = carros3d(jogo.carros);

// --- Andar por clique: segue o caminho e, à chegada, faz o que se pediu
const passagem = (a, b) => { const n = Math.ceil(dist(a, b) / 9); for (let i = 1; i <= n; i++) if (!cabe(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, RAIO)) return false; return true; };
function irPara(p, depois = null) {
	const h = jogo.corpo; if (h.carro) return; if (h.estado === FAZER) h.parar();
	const c = caminho(h, p); if (!c.length) { h.destino = null; return; }
	const livre = cabe(p.x, p.y, RAIO), f = livre ? { x: p.x, y: p.y } : c[c.length - 1]; if (livre) c[c.length - 1] = f;
	h.destino = { x: f.x, y: f.y, c, i: 0, depois, preso: 0 };
}
function andarParaDestino(h, dt) {
	const d = h.destino; if (!d) return; if (d.depois && d.depois.perto && d.depois.perto()) { h.destino = null; return d.depois.faz(); }
	while (d.i + 1 < d.c.length && passagem(h, d.c[d.i + 1])) d.i++;
	const a = d.c[d.i], k = dist(h, a); if (k < 5) { if (++d.i >= d.c.length) { h.destino = null; if (d.depois && !d.depois.perto) d.depois.faz(); else if (d.depois) d.depois.faz(); } return; }
	const x = h.x, y = h.y; h.mover(a.x - h.x, a.y - h.y, Math.min(dt, k / 170), true); if (Math.hypot(h.x - x, h.y - y) < 20 * dt) { if ((d.preso += dt) > 0.5) h.destino = null; } else d.preso = 0;
}
// Que edifício (com o telhado posto) está debaixo do cursor
function edificioNoEcra(x, y) {
	if (jogo.interior) return ''; raio.setFromCamera({ x: x / L * 2 - 1, y: 1 - y / A * 2 }, camara); const o = raio.ray.origin, d = raio.ray.direction;
	for (let a = 4; a > 0; a -= 0.2) { const k = (a - o.y) / d.y, cx = Math.floor(o.x + d.x * k), cz = Math.floor(o.z + d.z * k); if (cx < 0 || cz < 0 || cx >= LARG || cz >= ALT) continue; const id = edif[idx(cx, cz)]; if (id && jogo.alfa[id] > 0.5 && a < edificios3d[id].H + 1) return id; }
	return '';
}
// O telhado que está entre a câmara e quem controlas: fica translúcido
function telhadoAFrente(h) {
	const x = h.x * U, z = h.y * U; for (let a = 0.4; a < 4.2; a += 0.25) { const k = (a - 0.3) / DIR.y, cx = Math.floor(x + DIR.x * k), cz = Math.floor(z + DIR.z * k); if (cx < 0 || cz < 0 || cx >= LARG || cz >= ALT) break; const id = edif[idx(cx, cz)]; if (id && a < edificios3d[id].H + 1.3) return id; }
	return '';
}
function gentePerto(x, y, max = 34) {
	let m = null, d = max; const h = jogo.corpo;
	for (const o of jogo.gente) { if (o === h || o.carro || o.escondida || h && naCripta(o) !== naCripta(h)) continue; const b = bonecos.get(o); if (!b || !b.raiz.visible) continue; const p = paraEcra(o.x, o.y, 0.8), k = Math.hypot(p.x - x, (p.y - y) * 0.7); if (k < d) { d = k; m = o; } }
	return m;
}
function bestaPerto(x, y, max = 42) {
	let m = null, d = max; const h = jogo.corpo;
	for (const o of jogo.monstros) { if (o.vida <= 0 || naCripta(o) !== naCripta(h) || jogo.interior && edificioEm(o) !== jogo.interior || naCripta(o) && !cripta.visto[idx(cel(o.x), cel(o.y))]) continue; const p = paraEcra(o.x, o.y, o.b.chefe ? 1.2 : 0.8), k = Math.hypot(p.x - x, (p.y - y) * 0.7) - (o.b.chefe ? 26 : 0); if (k < d) { d = k; m = o; } }
	return m;
}
const bestaMaisPerto = (h, max) => { let m = null, d = max; for (const o of jogo.monstros) if (o.vida > 0 && naCripta(o) === naCripta(h)) { const k = dist(o, h); if (k < d && aVista(h, o)) { d = k; m = o; } } return m; };
let etiquetasSaque = []; // retângulos desenhados no quadro anterior: { x, y, w, h, i }
function olharRato() {
	rato.alvo = null; if (jogo.modo !== 'controlar' || jogo.janela || rato.toque && !rato.premido) return;
	const { x, y } = rato, h = jogo.corpo, e = etiquetasSaque.find(q => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h);
	if (e) { rato.saque = e.i; return; } rato.saque = null; rato.alvo = bestaPerto(x, y) || (jogo.duelo ? null : gentePerto(x, y, 26)); if (rato.alvo === h) rato.alvo = null;
}
function clicar(x, y, segurar) { // clique ou toque no mundo, com alguém controlado
	const h = jogo.corpo; if (h.carro || h.vida <= 0 || concerto) return; rato.x = x; rato.y = y;
	if (!segurar) { olharRato(); h.presa = null; }
	const besta = segurar ? null : bestaPerto(x, y); if (besta) { h.presa = besta; h.destino = null; return; }
	if (segurar && h.presa) return;
	if (!segurar && rato.saque) { const i = rato.saque; return irPara(i, { perto: () => dist(i, h) < 26, faz: () => jogo.chao.includes(i) && apanhar(h, i) }); }
	const o = segurar || jogo.duelo ? null : gentePerto(x, y); if (o) return irPara(o, { perto: () => dist(o, h) < 36 && edificioEm(o) === edificioEm(h), faz: () => abrirDialogo(o) });
	const ed = naCripta(h) ? '' : edificioNoEcra(x, y); if (ed) { if (segurar && h.destino) return; const [px, py] = portas[ed]; return irPara({ x: px * T + 16, y: (py - 1) * T + 16 }); }
	const p = paraMundo(x, y); if (p && jogo.interior) { // lá dentro: a porta (e o escuro à frente dela) leva à rua; o resto fica dentro da sala
		const [ex, ey, w, a] = EDIFICIOS[jogo.interior].rect, [px, py] = portas[jogo.interior], s = paraEcra(px * T + 16, (py + 1) * T, 0);
		if (!jogo.duelo && (Math.hypot(s.x - x, s.y - y) < 46 || p.y > (ey + a) * T || p.x > (ex + w) * T)) { if (!segurar) irPara({ x: px * T + 16, y: (py + 1) * T + 16 }); return; }
		p.x = Math.max(p.x, (ex + 1) * T + 9); p.y = Math.max(p.y, (ey + 1) * T + 9);
	}
	if (!p || !segurar && dist(p, h) < 6) return;
	if (!segurar && !jogo.duelo) {
		const perto = (l, r) => l.filter(q => dist(q, p) < r).sort((a, b) => dist(a, p) - dist(b, p))[0], fim = (q, a, r = 30) => irPara(q, { perto: () => dist(q, h) < r, faz: () => jogo.interagir(a()) });
		if (naCripta(h)) { const b = perto(cripta.baus.filter(q => !q.aberto), 30); if (b) return fim(b, () => ({ tipo: 'bau', o: b }), 48); if (dist(cripta.saida, p) < 26) return fim(cripta.saida, () => ({ tipo: 'descer' })); if (dist(cripta.entrada, p) < 26) return fim(cripta.entrada, () => ({ tipo: 'subir' })); }
		else {
			const v = edificioEm(p), q = perto(pontos.filter(a => edificioEm(a) === v), 17); if (q && (v || !['passeio'].includes(q.tipo))) return fim(q, () => ({ ...jogo.acaoDoPonto(q, h), o: q }), 10);
			const c = perto(jogo.carros.filter(a => !a.rota), 26); if (c) return fim(c, () => ({ tipo: 'carro', o: c }), 46);
		}
	}
	irPara(p);
}
function perseguir(h) { // aproxima-se da presa e bate até ela cair
	const m = h.presa; if (!m) return; if (m.vida <= 0 || !jogo.monstros.includes(m) || h.vida <= 0) { h.presa = null; return; }
	const k = dist(h, m); if (k < 38 + m.b.raio * 0.8 && (jogo.duelo || aVista(h, m))) { h.destino = null; if (jogo.duelo && jogo.duelo.conta > 0) return; atacar(h, m); }
	else if (!h.destino || dist(h.destino, m) > 22) irPara(m);
}
const mira = h => { if (!rato.toque && rato.dentro) { const m = rato.alvo && rato.alvo.b ? rato.alvo : paraMundo(rato.x, rato.y); if (m) return m; } return bestaMaisPerto(h, 330) || { x: h.x + h.dir.x * 60, y: h.y + h.dir.y * 60 }; };
function golpe(n) { const h = jogo.corpo; if (jogo.modo !== 'controlar' || jogo.pausado || jogo.janela || concerto) return; usarGolpe(h, n, mira(h)); if (n === 2) h.destino = null; }
function botaoAcao() { const h = jogo.corpo; if (jogo.modo !== 'controlar' || jogo.janela) return; const m = bestaMaisPerto(h, jogo.duelo ? 200 : 110); if (m) { if (dist(m, h) < 40 + m.b.raio) atacar(h, m); else h.presa = m; } else jogo.interagir(); }

// --- Rato e dedos no mundo
const dedos = new Map(); let toque = null;
tela.addEventListener('pointerdown', e => {
	ligarSom(); rato.toque = e.pointerType !== 'mouse'; rato.x = e.clientX; rato.y = e.clientY; rato.dentro = true; dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { tela.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ }
	toque = dedos.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
	if (jogo.modo !== 'controlar' || jogo.pausado || jogo.janela) return;
	if (e.button === 2) { rato.direito = true; return golpe(1); }
	if (dedos.size > 1) { rato.premido = false; return; }
	rato.premido = true; rato.repetir = 0.22; if (e.shiftKey) { rato.parado = true; atacar(jogo.corpo, mira(jogo.corpo)); } else { rato.parado = false; clicar(e.clientX, e.clientY); }
});
tela.addEventListener('pointermove', e => {
	if (e.pointerType === 'mouse' || dedos.size === 1) { rato.x = e.clientX; rato.y = e.clientY; rato.dentro = true; }
	const d = dedos.get(e.pointerId); if (!d) return; const n = { x: e.clientX, y: e.clientY }; if (toque && dist(toque, n) > 10) toque = null;
	if (dedos.size === 2) { const o = [...dedos].find(([id]) => id !== e.pointerId)[1]; zoom(Math.max(1, dist(d, o)) / Math.max(1, dist(n, o))); }
	if (!toque) { d.x = n.x; d.y = n.y; }
});
const soltar = e => { if (e.button === 2) rato.direito = false; if (!dedos.delete(e.pointerId)) return; rato.premido = false; rato.parado = false; toque = null; };
tela.addEventListener('pointerup', soltar); tela.addEventListener('pointercancel', soltar); tela.addEventListener('pointerleave', () => { rato.dentro = false; });
function zoom(f) { cam.alvoH = limitar(cam.alvoH * f, 10, 34); }
function usarPoder() { if (jogo.pausado || jogo.janela) return; const o = jogo.alcancavel(); if (o) return jogo.possuir(o); if (jogo.modo === 'controlar') avisar(!jogo.eu.poder ? 'Ainda não sabes do que és capaz. Fala com alguém.' : naCripta(jogo.corpo) ? 'Aqui em baixo o poder não responde.' : 'Não há ninguém perto o bastante.'); }
tela.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0011)); }, { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.rola')) e.preventDefault(); }, { passive: false });

// --- Joystick
const joy = { id: null, x: 0, y: 0 };
const moverJoy = e => { const r = $('joy').getBoundingClientRect(), R = r.width / 2 - 12; let x = (e.clientX - r.left - r.width / 2) / R, y = (e.clientY - r.top - r.height / 2) / R; const k = Math.hypot(x, y); if (k > 1) { x /= k; y /= k; } joy.x = k < 0.12 ? 0 : x; joy.y = k < 0.12 ? 0 : y; $('joy').firstElementChild.style.transform = `translate(${x * R * 0.72}px,${y * R * 0.72}px)`; };
function largarJoy() { joy.id = null; joy.x = joy.y = 0; $('joy').firstElementChild.style.transform = ''; }
$('joy').addEventListener('pointerdown', e => { e.preventDefault(); ligarSom(); rato.toque = true; joy.id = e.pointerId; try { $('joy').setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ } moverJoy(e); });
$('joy').addEventListener('pointermove', e => { if (e.pointerId === joy.id) moverJoy(e); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('joy').addEventListener(t, e => { if (e.pointerId === joy.id) largarJoy(); });

// --- Teclado
const teclas = new Set();
const pausar = () => { jogo.pausado = !jogo.pausado; atualizar(); };
const velocidade = i => { jogo.vel = i; jogo.pausado = false; if (jogo.modo === 'controlar' && i && jogo.velocidade !== VELS[i]) avisar('A controlar, o tempo corre a 1x. Acelera a dormir, a trabalhar ou a treinar.'); atualizar(); };
const verTelhados = () => { jogo.telhados = !jogo.telhados; };
addEventListener('keydown', e => {
	if (e.ctrlKey || e.metaKey || e.altKey) return; ligarSom();
	if (!$('entrada').hidden) return;
	if (concerto) { const i = PISTAS.findIndex(p => p.includes(e.code)); if (i >= 0) { e.preventDefault(); if (!e.repeat) cantar(i); } else if (e.code === 'Escape') acabarConcerto(true); return; }
	if (jogo.janela) { if (e.code === 'Escape' || e.code === { mochila: 'KeyI', vida: 'KeyC' }[jogo.janela]) { e.preventDefault(); fecharJanela(); } else if (jogo.janela === 'dialogo' && /^Digit[1-9]$/.test(e.code)) { const b = $('opcoes').children[+e.code[5] - 1]; if (b) b.click(); } return; }
	teclas.add(e.code); const ctrl = jogo.modo === 'controlar';
	const f = { Tab: () => jogo.alternar(), Escape: () => jogo.voltar(), KeyP: usarPoder, KeyE: () => jogo.interagir(), KeyF: botaoAcao, KeyQ: () => ctrl && beberPocao(jogo.corpo), KeyI: () => ctrl && abrirMochila(), KeyC: () => jogo.corpo && abrirVida(), KeyG: () => ctrl && edificioEm(jogo.corpo) === jogo.corpo.d.loja && jogo.corpo.d.loja && abrirLoja(jogo.corpo.d.loja), Space: pausar, KeyT: verTelhados, KeyH: () => abrirJanela('ajuda'), KeyM: () => { mudarMudo(); atualizar(); } }[e.code]
		|| (/^Digit[1-4]$/.test(e.code) ? () => ctrl && jogo.corpo.estado !== FAZER ? golpe(+e.code[5] - 1) : velocidade(+e.code[5] - 1) : null);
	if (e.code === 'Tab' && !jogo.corpo) return; if (e.code === 'Space' && e.target.closest?.('button')) e.target.blur();
	if (f) { e.preventDefault(); if (!e.repeat) f(); } else if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => { teclas.clear(); largarJoy(); rato.premido = rato.direito = false; });
const eixo = (a, b, c, d) => (teclas.has(a) || teclas.has(b) ? 1 : 0) - (teclas.has(c) || teclas.has(d) ? 1 : 0);

// --- Ciclo principal
let antes = 0, uiT = 0, gravarT = 10, lento = 0, objT = 1, erroVisto = false;
function quadro(agora) {
	requestAnimationFrame(quadro); const real = (agora - antes) / 1000 || 0, dt = Math.min(0.1, real); antes = agora;
	if (porMedir) { porMedir = false; dimensionar(); }
	atualizarMundo(dt); desenharCena(dt, agora); desenharSobre(agora, dt);
	// aparelho lento: baixa a resolução aos poucos
	if (!document.hidden && real > 0.034 && real < 0.5) lento += real; else lento = Math.max(0, lento - real * 1.5);
	if (lento > 2.5 && escalaRes > 0.5) { lento = 0; escalaRes *= 0.8; porMedir = true; }
}
// dentro de casa a câmara mostra a sala inteira, se couber; se não, segue quem controlas
function enquadrar(h) {
	const [x, y, w, a] = EDIFICIOS[jogo.interior].rect, H = edificios3d[jogo.interior].H, lado = (w + a) * Math.SQRT1_2, v = 2 * Math.tan(camara.fov * Math.PI / 360), estreito = L / A < 0.8 ? 1.22 : 1;
	const cabe_ = Math.max((lado + 0.8) / (v * L / A), (lado * 0.69 + H * 0.73 + 0.6) / (v * (L > 760 ? 0.78 : 0.9))) / estreito, d = Math.min(cabe_, 22) * cam.alvoH / 17 * (concerto ? 0.86 : 1), segue = limitar(1.1 - d / cabe_, 0.1, 0.85);
	return { d, x: ((x + w / 2) * (1 - segue) + h.x * U * segue - H * 0.16) * T, y: ((y + a / 2) * (1 - segue) + h.y * U * segue - H * 0.16) * T };
}
function atualizarMundo(dt) {
	const kx = eixo('KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft'), ky = eixo('KeyS', 'ArrowDown', 'KeyW', 'ArrowUp'), h = jogo.corpo, r = Math.SQRT1_2;
	const jx = joy.x || kx, jy = joy.y || ky, vx = (jx + jy) * r, vy = (jy - jx) * r; // o ecrã está rodado 45 graus em relação ao mapa
	if (jogo.velocidade > 0) {
		if (jogo.modo === 'controlar' && !concerto) {
			olharRato(); const parado = jogo.duelo && (jogo.duelo.conta > 0 || jogo.duelo.fim);
			if (h.carro) joy.x || joy.y || kx || ky ? h.carro.conduzirPara(vx, vy, dt) : rato.premido && paraMundo(rato.x, rato.y) ? (p => h.carro.conduzirPara((p.x - h.x) / 120, (p.y - h.y) / 120, dt))(paraMundo(rato.x, rato.y)) : h.carro.conduzir(0, 0, dt);
			else if (!parado) {
				if (vx || vy) { h.destino = h.presa = null; h.mover(vx, vy, dt, !(teclas.has('ShiftLeft') || teclas.has('ShiftRight')) && Math.hypot(jx, jy) > 0.75); }
				else if (h.estado !== FAZER) { perseguir(h); andarParaDestino(h, dt); }
				if (rato.premido && (rato.repetir -= dt) <= 0) { rato.repetir = 0.16; if (rato.parado) atacar(h, mira(h)); else if (h.presa || rato.alvo && rato.alvo.b) h.presa = h.presa || rato.alvo; else if (!(h.destino && h.destino.depois) && h.estado !== FAZER && !rato.toque) clicar(rato.x, rato.y, true); }
				if (rato.direito && !(h.recarga.fogo > 0) && h.mana >= GOLPES[1].mana) golpe(1);
			} else { h.destino = null; }
		}
		const andou = h && h.controlado && h.anda, corre = h && h.corre; if (h) h.anda = false; const marca = andou; jogo.avancar(dt); if (marca && jogo.corpo === h && h.controlado) { h.anda = true; h.corre = corre; }
		for (const o of jogo.gente) o.pensar(dt); diaDasLojas(); if (h && h.controlado && (objT -= dt) <= 0) { objT = 0.6; verObjetivo(h); }
	}
	if (concerto) passoConcerto(dt);
	if (jogo.modo === 'controlar') jogo.alvo = jogo.procurarAlvo();
	const k = 1 - Math.exp(-7 * dt), c = zonaLivre();
	// passar uma porta: fecha-se o pano, e a sala (ou a rua) aparece já no lugar
	const sala = h && !h.carro && !naCripta(h) ? edificioEm(h) : ''; if (sala !== jogo.interior) { jogo.interior = sala; mudarDeSitio(); if (sala) { const q = enquadrar(h); cam.x = q.x; cam.y = q.y; cam.d = q.d; } else cam.d = Math.min(cam.d, cam.alvoH); }
	if (sala) { const q = enquadrar(h); cam.x += (q.x - cam.x) * k; cam.y += (q.y - cam.y) * k; cam.d += (q.d - cam.d) * k; }
	else if (h) { const lx = h.x, ly = h.y; cam.x += (lx - cam.x) * k; cam.y += (ly - cam.y) * k; cam.d += (cam.alvoH * (h.carro ? 1.45 : jogo.modo === 'observar' ? 1.12 : concerto ? 0.86 : 1) - cam.d) * k * 0.6; }
	else { const t = performance.now() / 1000; cam.x = (35 + Math.sin(t * 0.05) * 7) * T; cam.y = (19 + Math.cos(t * 0.06) * 3) * T; cam.d = 25; }
	cam.dx += (c.x - L / 2 - cam.dx) * k; cam.dy += (c.y - A / 2 - cam.dy) * k;
	const meu = h ? edificioEm(h) : '', tapa = h && !naCripta(h) && !meu ? telhadoAFrente(h) : ''; for (const id in EDIFICIOS) jogo.alfa[id] = aproximar(jogo.alfa[id], id === meu ? 0 : id === tapa ? 0.3 : jogo.telhados ? 1 : 0, dt * 4);
	passoAvisos(dt); if ((uiT -= dt) <= 0) { uiT = 0.1; atualizar(); } if ((gravarT -= dt) <= 0) { gravarT = 8; guardar(); ajustarAmbiente(!!h && naCripta(h), fatorNoite(jogo.hora)); }
}
