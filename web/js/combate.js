"use strict";
// ===== Combate, saque, catacumbas e arena =====
const LAJE = 9;
const naCripta = h => h.y > (CRIPTA_Y - 1) * T;
const emCombate = h => h.emLuta > 0;
const bonus = (h, k) => { let v = 0; for (const s in h.equip) { const i = h.equip[s]; if (i && i.bon[k]) v += i.bon[k]; } return v; };
const vidaMax = h => 88 + h.nivel * 12 + nivelPericia(h.pericias.forca) * 9 + bonus(h, 'vida');
const manaMax = h => 56 + h.nivel * 6 + bonus(h, 'mana');
const danoDe = h => 8 + h.nivel * 2 + nivelPericia(h.pericias.forca) * 2.2 + (jogo.duelo ? 0 : bonus(h, 'dano'));
const xpPara = n => Math.round(60 * Math.pow(n, 1.35));

// --- Saque
const RARIDADES = [{ nome: 'Comum', cor: '#d8d2c4', m: 1 }, { nome: 'Mágico', cor: '#7f9dff', m: 1.7 }, { nome: 'Raro', cor: '#f3d34a', m: 2.6 }, { nome: 'Lendário', cor: '#ff8a3c', m: 4.2 }];
const BASES = {
	arma: [['Navalha', 'lamina'], ['Machado de lenha', 'machado'], ['Sabre de alferes', 'lamina'], ['Maça de sacristão', 'maca'], ['Foice do coveiro', 'machado']],
	corpo: [['Sobretudo de couro', 'casaco'], ['Colete acolchoado', 'casaco'], ['Couraça velha', 'couraca'], ['Capa de veludo', 'casaco']],
	joia: [['Anel de prata', 'anel'], ['Amuleto de osso', 'amuleto'], ['Relógio parado', 'amuleto'], ['Anel de sinete', 'anel']],
};
const LENDAS = { arma: ['A Última Palavra', 'Dente do Coveiro'], corpo: ['Pele da Noite', 'Fato do Defunto Rico'], joia: ['Lágrima da Fadista', 'Meia-Noite e Um'] };
const AFIXOS = { dano: ['dano', 'da Fúria', 3], vida: ['vida', 'do Touro', 14], mana: ['energia', 'do Bruxo', 10], armadura: ['armadura', 'do Rochedo', 4], roubo: ['vida por golpe', 'da Sanguessuga', 1.2], pes: ['% velocidade', 'do Fugitivo', 5], critico: ['% crítico', 'do Carrasco', 5] };
let contaItens = 1;
function gerarItem(piso, sorte = 0) {
	const slot = escolher(['arma', 'corpo', 'joia']), x = Math.random() - sorte * 0.12 - piso * 0.008, rar = x < 0.03 ? 3 : x < 0.16 ? 2 : x < 0.52 ? 1 : 0;
	const [base, forma] = escolher(BASES[slot]), r = RARIDADES[rar], bon = {}, junta = (k, n) => { bon[k] = Math.round((bon[k] || 0) + n); };
	if (slot === 'arma') junta('dano', (3 + piso * 1.8) * (0.8 + Math.random() * 0.4) * (0.8 + rar * 0.3));
	if (slot === 'corpo') junta('armadura', (4 + piso * 2) * (0.8 + Math.random() * 0.4));
	if (slot === 'joia') junta(escolher(['vida', 'mana']), (8 + piso * 3));
	let fim = '';
	for (let i = 0; i < rar; i++) { const k = escolher(Object.keys(AFIXOS)); junta(k, Math.max(1, AFIXOS[k][2] * (0.7 + Math.random() * 0.6) * (1 + piso * 0.12))); fim = fim || AFIXOS[k][1]; }
	return { id: 'i' + Date.now().toString(36) + contaItens++, slot, forma, rar, bon, nome: rar === 3 ? escolher(LENDAS[slot]) : base + (fim ? ' ' + fim : ''), valor: Math.round((9 + piso * 5) * r.m * (0.9 + Math.random() * 0.3)) };
}
const textoBonus = i => Object.entries(i.bon).map(([k, v]) => `+${v}${AFIXOS[k][0].startsWith('%') ? '' : ' '}${AFIXOS[k][0]}`);
function equipar(h, item) {
	const i = h.mochila.indexOf(item), antes = h.equip[item.slot];
	if (i < 0) return;
	h.mochila.splice(i, 1); h.equip[item.slot] = item; if (antes) h.mochila.push(antes);
	h.vida = Math.min(h.vida, vidaMax(h)); h.visual = 0; som('equipar');
}
const LUGARES_MOCHILA = 16;

function darXp(h, n) {
	h.xp += n;
	while (h.xp >= xpPara(h.nivel)) {
		h.xp -= xpPara(h.nivel); h.nivel++; h.vida = vidaMax(h); h.mana = manaMax(h);
		if (h === jogo.corpo) { avisar(`Nível ${h.nivel}! Mais vida, energia e dano.`); som('nivel'); efeito('nivel', h.x, h.y); }
	}
}

// --- Monstros
const BESTAS = {
	esqueleto: { nome: 'Esqueleto', vida: 26, dano: 6, vel: 62, alcance: 34, cad: 1.3, xp: 9, raio: 9 },
	morcego: { nome: 'Morcego', vida: 13, dano: 4, vel: 125, alcance: 26, cad: 0.9, xp: 6, raio: 7 },
	carnical: { nome: 'Carniçal', vida: 58, dano: 12, vel: 46, alcance: 40, cad: 1.9, xp: 18, raio: 12 },
	acolito: { nome: 'Acólito', vida: 22, dano: 8, vel: 52, alcance: 230, cad: 2.1, xp: 14, raio: 9, tiro: 210 },
	coveiro: { nome: 'O Coveiro', vida: 330, dano: 19, vel: 58, alcance: 58, cad: 2, xp: 130, raio: 18, chefe: true },
	lutador: { nome: 'Lutador', vida: 90, dano: 8, vel: 66, alcance: 38, cad: 1.25, xp: 30, raio: 10 },
};
let contaMonstros = 1;
class Monstro {
	constructor(tipo, x, y, piso, extra) {
		const b = BESTAS[tipo], f = 1 + (piso - 1) * 0.3;
		Object.assign(this, { tipo, b, id: 'm' + contaMonstros++, nome: b.nome, x, y, x0: x, y0: y, piso, vidaMax: Math.round(b.vida * f), dano: b.dano * (1 + (piso - 1) * 0.22), dir: { x: 0, y: 1 }, passo: Math.random() * 9, anda: false,
			acordado: false, carga: 0, recarga: Math.random(), golpe: 0, dorido: 0, gelo: 0, morto: 0, rota: [], i: 0, refazer: Math.random(), especial: 5 }, extra);
		this.vida = this.vidaMax;
	}
	olhar(p) { const k = dist(this, p); if (k > 0.01) this.dir = { x: (p.x - this.x) / k, y: (p.y - this.y) / k }; }
	simular(dt) {
		this.anda = false; this.dorido = Math.max(0, this.dorido - dt * 5); this.golpe = Math.max(0, this.golpe - dt * 3);
		if (this.vida <= 0) { this.morto += dt; return; }
		if (this.gelo > 0) { this.gelo -= dt; dt *= 0.35; }
		if (this.ringue && jogo.duelo && jogo.duelo.conta > 0) return;
		this.recarga -= dt;
		const alvo = this.escolherAlvo();
		if (!alvo) { if (this.cemiterio && dist(this, { x: this.x0, y: this.y0 }) > 20) this.ir({ x: this.x0, y: this.y0 }, dt); return; }
		const k = dist(this, alvo), ve = this.ringue || aVista(this, alvo);
		if (this.carga > 0) { // golpe anunciado: dá tempo de fugir
			this.carga -= dt;
			if (this.carga <= 0) this.bater(alvo);
			return;
		}
		this.olhar(alvo);
		if (this.b.chefe && (this.especial -= dt) <= 0 && this.acordado) { this.especial = 9; this.invocar(); return; }
		if (k < this.b.alcance && ve) { if (this.recarga <= 0) { this.carga = this.b.chefe ? 0.7 : this.tipo === 'morcego' ? 0.2 : 0.42; this.recarga = this.b.cad; } else if (this.ringue && k > 24) this.ir(alvo, dt * 0.4); return; }
		this.ir(alvo, dt, ve);
	}
	escolherAlvo() {
		const h = jogo.corpo;
		if (!h || !h.controlado || h.vida <= 0 || h.carro) return null;
		let m = null, d = this.acordado ? 560 : this.b.chefe ? 200 : 250;
		if (this.cemiterio) d = 230;
		for (const o of [h, ...acompanhantes(h)]) {
			if (naCripta(o) !== naCripta(this) || o.vida <= 0 || this.ringue && o !== h) continue;
			if (!this.ringue && edificioEm(o)) continue;
			const k = dist(o, this) * (o === h ? 0.8 : 1);
			if (k < d && (this.acordado || aVista(this, o))) { d = k; m = o; }
		}
		if (m && !this.acordado) { this.acordado = true; if (this.b.chefe) { som('rugido'); avisar('O Coveiro acordou.'); } }
		return m;
	}
	ir(alvo, dt, ve = true) {
		let p = alvo;
		if (!ve) {
			if ((this.refazer -= dt) <= 0 || !this.rota.length) { this.refazer = 0.7 + Math.random() * 0.4; this.rota = caminho(this, alvo); this.i = this.rota.length > 1 ? 1 : 0; }
			p = this.rota[this.i]; if (!p) return;
			if (dist(this, p) < 6) { this.i++; p = this.rota[this.i] || alvo; }
			this.olhar(p);
		}
		const k = dist(this, p) || 1; let vx = (p.x - this.x) / k, vy = (p.y - this.y) / k;
		for (const o of jogo.monstros) if (o !== this && o.vida > 0) { const q = dist(this, o), r = this.b.raio + o.b.raio + 3; if (q < r && q > 0.1) { vx += (this.x - o.x) / q * 0.9; vy += (this.y - o.y) / q * 0.9; } }
		const v = this.b.vel * dt, nx = this.x + vx * v, ny = this.y + vy * v;
		if (cabe(nx, this.y, RAIO)) this.x = nx;
		if (cabe(this.x, ny, RAIO)) this.y = ny;
		this.anda = true; this.passo += dt * this.b.vel / 8;
	}
	bater(alvo) {
		this.golpe = 1;
		if (this.b.tiro) { const k = dist(this, alvo) || 1; jogo.projeteis.push({ x: this.x, y: this.y, vx: (alvo.x - this.x) / k * this.b.tiro, vy: (alvo.y - this.y) / k * this.b.tiro, dano: this.dano, amigo: false, vida: 2.2, tipo: 'sombra' }); return som('sombra'); }
		if (this.b.chefe) { efeito('impacto', this.x + this.dir.x * 30, this.y + this.dir.y * 30); tremer(0.5); }
		for (const o of [jogo.corpo, ...acompanhantes(jogo.corpo)]) if (dist(this, o) < this.b.alcance + 10 && (o === alvo || this.b.chefe)) ferir(o, this.dano, this);
	}
	invocar() {
		som('rugido'); this.golpe = 1;
		for (let i = 0; i < 2; i++) { const [x, y] = celulaLivre({ x: this.x + acaso(-80, 80), y: this.y + acaso(-80, 80) }); const m = new Monstro('esqueleto', x * T + 16, y * T + 16, this.piso); m.acordado = true; jogo.monstros.push(m); efeito('sombra', m.x, m.y); }
	}
}
function aVista(a, b) {
	const n = Math.ceil(dist(a, b) / 12);
	for (let i = 1; i < n; i++) if (solidoEm(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
	return true;
}

// --- Dar e levar
function magoar(m, dano, por, frio) {
	if (m.vida <= 0) return;
	const critico = Math.random() * 100 < 6 + bonus(por, 'critico'), d = Math.max(1, Math.round(dano * (critico ? 1.9 : 1) * (0.88 + Math.random() * 0.24)));
	m.vida -= d; m.dorido = 1; m.acordado = true; por.emLuta = 4; if (frio) m.gelo = 3;
	flutuar(m, critico ? d + '!' : String(d), critico ? '#ffcf4a' : '#fff1dc', critico); efeito(m.ringue ? 'suor' : 'sangue', m.x, m.y);
	const r = bonus(por, 'roubo'); if (r && !jogo.duelo) por.vida = Math.min(vidaMax(por), por.vida + r);
	som(m.ringue ? 'soco' : 'corte');
	if (critico) tremer(0.18);
	if (m.vida <= 0) morrer(m, por);
}
function morrer(m, por) {
	m.vida = 0;
	if (m.ringue) return; // o duelo trata do fim
	som('morte'); efeito('cinza', m.x, m.y);
	const h = jogo.corpo; if (h) darXp(h, Math.round(m.b.xp * (1 + (m.piso - 1) * 0.35)));
	const largar = (o, dx = acaso(-14, 14), dy = acaso(-14, 14)) => deixarCair(o, m.x + dx, m.y + dy);
	if (m.b.chefe) { largar({ ouro: 60 + m.piso * 25 }); largar({ item: gerarItem(m.piso + 2, 3) }); largar({ item: gerarItem(m.piso + 1, 1.5) }); largar({ pocao: 1 }); noticia(`${h.primeiro} derrotou o Coveiro!`); h.fama = Math.min(100, h.fama + 8); return; }
	const s = Math.random();
	if (s < 0.5) largar({ ouro: Math.round(acaso(3, 8) + m.piso * 2.5) });
	if (Math.random() < 0.17) largar({ item: gerarItem(m.piso) });
	if (Math.random() < 0.09) largar({ pocao: 1 });
}
function ferir(h, dano, por) {
	if (h.vida <= 0 || h.investida) return;
	const d = Math.max(1, Math.round(dano * 100 / (100 + (jogo.duelo ? 0 : bonus(h, 'armadura')) * 4) * (0.85 + Math.random() * 0.3)));
	h.vida -= d; h.dorido = 1; h.emLuta = 4;
	flutuar(h, '-' + d, '#ff6a55'); efeito('sangue', h.x, h.y); som('dor');
	if (h === jogo.corpo) tremer(0.22);
	if (h.vida > 0) return;
	h.vida = 0;
	if (jogo.duelo) return;
	if (h === jogo.corpo) return cair(h);
	h.vida = vidaMax(h) * 0.4; h.segue = null; if (naCripta(h)) sairDaCripta(h); h.decidir();
	avisar(`${h.primeiro} caiu e fugiu para a vila.`);
}
function cair(h) {
	const perda = Math.floor(h.dinheiro * 0.1);
	som('morte'); dispensar(h); if (naCripta(h)) fecharCripta();
	const p = pontos.find(q => q.local === 'clinica' && q.tipo === 'convivio');
	Object.assign(h, { x: p.x, y: p.y, vida: vidaMax(h) * 0.5, emLuta: 0, rota: [], destino: null });
	h.dinheiro -= perda; h.energia = Math.max(10, h.energia - 15); h.registar('Acordou na clínica'); mudarDeSitio();
	avisar(`Acordaste na clínica${perda ? `, com menos ${perda} €` : ''}. A Sofia diz que tiveste sorte.`);
}

// --- Golpes de quem está possuído
const GOLPES = [
	{ id: 'rodopio', nome: 'Rodopio', mana: 16, espera: 2.5, nivel: 1, dica: 'Acerta em tudo à tua volta' },
	{ id: 'fogo', nome: 'Fogo-fátuo', mana: 13, espera: 0.55, nivel: 1, dica: 'Bola de fogo na direção do rato', arena: false },
	{ id: 'investida', nome: 'Investida', mana: 11, espera: 1.8, nivel: 2, dica: 'Atravessa os inimigos sem levar dano' },
	{ id: 'gelo', nome: 'Hálito da cripta', mana: 26, espera: 6, nivel: 3, dica: 'Gela e fere em redor', arena: false },
];
function atacar(h, alvo) {
	if (h.recarga.basico > 0 || h.vida <= 0 || h.carro) return;
	if (h.estado === FAZER) h.parar();
	h.olhar(alvo); h.recarga.basico = 0.4; h.golpe = 1; h.golpeLado = -h.golpeLado; h.rota = []; som('ar');
	const alc = 44;
	for (const m of jogo.monstros) {
		if (m.vida <= 0) continue;
		const k = dist(h, m); if (k > alc + m.b.raio) continue;
		if (k < 14 || ((m.x - h.x) * h.dir.x + (m.y - h.y) * h.dir.y) / k > 0.35) { magoar(m, danoDe(h), h); empurrar(m, h, m.b.chefe ? 1 : 5); }
	}
}
function empurrar(m, de, n) { const k = dist(m, de) || 1, x = m.x + (m.x - de.x) / k * n, y = m.y + (m.y - de.y) / k * n; if (cabe(x, y, RAIO)) { m.x = x; m.y = y; } }
function usarGolpe(h, n, alvo) {
	const g = GOLPES[n];
	if (!g || h.vida <= 0 || h.carro) return;
	if (h.nivel < g.nivel) return avisar(`${g.nome} abre no nível ${g.nivel}.`);
	if (jogo.duelo && g.arena === false) return avisar('No ringue só valem os punhos.');
	if (jogo.duelo && jogo.duelo.conta > 0 || h.recarga[g.id] > 0) return;
	if (h.mana < g.mana) { som('nao'); return avisar('Energia a menos.'); }
	if (h.estado === FAZER) h.parar();
	h.mana -= g.mana; h.recarga[g.id] = g.espera; h.golpe = 1; if (alvo) h.olhar(alvo);
	const perto = r => jogo.monstros.filter(m => m.vida > 0 && dist(m, h) < r + m.b.raio);
	if (g.id === 'rodopio') { h.giro = 1; efeito('rodopio', h.x, h.y); som('rodopio'); for (const m of perto(66)) { magoar(m, danoDe(h) * 1.25, h); empurrar(m, h, 12); } }
	if (g.id === 'fogo') { som('fogo'); jogo.projeteis.push({ x: h.x + h.dir.x * 12, y: h.y + h.dir.y * 12, vx: h.dir.x * 400, vy: h.dir.y * 400, dano: danoDe(h) * 1.35, amigo: true, de: h, vida: 1.3, tipo: 'fogo' }); }
	if (g.id === 'investida') { som('ar'); h.investida = { t: 0.22, x: h.dir.x, y: h.dir.y, feitos: new Set() }; }
	if (g.id === 'gelo') { efeito('gelo', h.x, h.y); som('gelo'); tremer(0.25); for (const m of perto(118)) magoar(m, danoDe(h) * 1.1, h, true); }
	if (!naCripta(h) && !jogo.duelo && g.arena === false) for (const o of jogo.gente) if (o !== h && !o.dorme && !o.segue && dist(o, h) < 150 && o.falaT <= 0) { o.dizer(escolher(['Mas o que foi isto?!', 'Vi mal, ou deitaste fogo das mãos?', 'Eu não vi nada. Nada.'])); break; }
}
function beberPocao(h) {
	if (jogo.duelo) return avisar('No ringue não há poções.');
	if (!h.pocoes) return avisar('Não tens poções. A Sofia, na clínica, vende-as.');
	if (h.vida >= vidaMax(h) - 1) return avisar('Já estás com a vida cheia.');
	h.pocoes--; h.vida = Math.min(vidaMax(h), h.vida + vidaMax(h) * 0.5); som('pocao'); efeito('cura', h.x, h.y);
}
function lutarAoLado(h, dt) { // quem te acompanha também bate
	const l = h.segue; let m = null, d = 210;
	for (const o of jogo.monstros) if (o.vida > 0 && o.acordado && !o.ringue) { const k = dist(o, h); if (k < d && aVista(h, o)) { d = k; m = o; } }
	if (!m || dist(h, l) > 260) return false;
	h.olhar(m);
	if (d > 34) { const v = 105 * dt, nx = h.x + h.dir.x * v, ny = h.y + h.dir.y * v; if (cabe(nx, h.y, RAIO)) h.x = nx; if (cabe(h.x, ny, RAIO)) h.y = ny; h.anda = true; h.passo += dt * 12; }
	else if (!(h.recarga.basico > 0)) { h.recarga.basico = 0.85; h.golpe = 1; magoar(m, danoDe(h) * 0.7, h); }
	return true;
}

// --- As catacumbas: um andar novo de cada vez
const cripta = { piso: 0, ativa: false, versao: 0, decor: [], tochas: [], baus: [], entrada: null, saida: null, visto: new Uint8Array(LARG * GRELHA) };
function gerarCripta(piso) {
	const r = semente((Math.random() * 1e9) | 0), X = 1, Y = CRIPTA_Y, salas = [], int = (a, b) => a + Math.floor(r() * (b - a + 1));
	for (let y = CRIPTA_Y - 2; y < GRELHA; y++) for (let x = 0; x < LARG; x++) { const i = idx(x, y); chao[i] = PAREDE; solidos[i] = 1; peso[i] = 1; cripta.visto[i] = 0; }
	const abrir = (x, y) => { if (x > X && y > Y && x < X + CRIPTA_L && y < Y + CRIPTA_A) { chao[idx(x, y)] = LAJE; solidos[idx(x, y)] = 0; } };
	for (let i = 0; i < 260 && salas.length < 9 + Math.min(3, piso); i++) {
		const w = int(6, 11), h = int(6, 10), x = int(X + 2, X + CRIPTA_L - w - 2), y = int(Y + 2, Y + CRIPTA_A - h - 2);
		if (salas.some(s => x < s.x + s.w + 3 && s.x < x + w + 3 && y < s.y + s.h + 3 && s.y < y + h + 3)) continue;
		salas.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
	}
	for (const s of salas) for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) abrir(x, y);
	const ligadas = [salas[0]], soltas = salas.slice(1);
	const corredor = (a, b) => { let x = a.cx, y = a.cy; const passo = () => { abrir(x, y); abrir(x + 1, y); abrir(x, y + 1); abrir(x + 1, y + 1); }; const h = r() < 0.5; for (const eixo of h ? ['x', 'y'] : ['y', 'x']) { if (eixo === 'x') while (x !== b.cx) { passo(); x += Math.sign(b.cx - x); } else while (y !== b.cy) { passo(); y += Math.sign(b.cy - y); } } passo(); };
	while (soltas.length) {
		let m = null, d = Infinity;
		for (const a of ligadas) for (const b of soltas) { const k = Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy); if (k < d) { d = k; m = [a, b]; } }
		corredor(...m); soltas.splice(soltas.indexOf(m[1]), 1); ligadas.push(m[1]);
	}
	const ini = salas[0], longe = [...salas].sort((a, b) => Math.hypot(b.cx - ini.cx, b.cy - ini.cy) - Math.hypot(a.cx - ini.cx, a.cy - ini.cy)), fim = longe[0], chefe = piso % 3 === 0;
	if (ini !== fim) corredor(ini, salas[1]);
	const c = (x, y) => ({ x: x * T + 16, y: y * T + 16 });
	Object.assign(cripta, { piso, ativa: true, versao: cripta.versao + 1, decor: [], tochas: [], baus: [], salas, entrada: c(ini.cx, ini.cy), saida: c(fim.cx, fim.cy) });
	jogo.monstros = jogo.monstros.filter(m => !naCripta(m)); jogo.chao = jogo.chao.filter(i => !naCripta(i)); jogo.projeteis = [];
	for (const s of salas) {
		if (s.w > 7 && s.h > 7) for (const [x, y] of [[s.x + 1, s.y + 1], [s.x + s.w - 2, s.y + 1], [s.x + 1, s.y + s.h - 2], [s.x + s.w - 2, s.y + s.h - 2]]) if (Math.abs(x - s.cx) > 2 || Math.abs(y - s.cy) > 2) { cripta.decor.push({ t: 'pilar', x, y }); solidos[idx(x, y)] = 1; }
		for (let k = 0; k < 2; k++) { const x = int(s.x + 1, s.x + s.w - 2); if (chaoEm(x, s.y - 1) === PAREDE && Math.abs(x - s.cx) > 0) cripta.tochas.push({ x: x * T + 16, y: s.y * T + 1, lado: 'n' }); }
		{ const y = int(s.y + 1, s.y + s.h - 2); if (chaoEm(s.x - 1, y) === PAREDE) cripta.tochas.push({ x: s.x * T + 1, y: y * T + 16, lado: 'o' }); }
		for (let k = int(0, 2); k--;) { const x = int(s.x + 2, s.x + s.w - 3), y = int(s.y + 2, s.y + s.h - 3); if (Math.hypot(x - s.cx, y - s.cy) > 2 && !solido(x, y)) { const t = escolher(['caixao', 'ossos', 'ossos', 'velas']); cripta.decor.push({ t, x, y, a: r() * 6 }); if (t === 'caixao') solidos[idx(x, y)] = 1; } }
		if (s === ini) continue;
		if (r() < 0.45 && s !== fim) { const x = s.x + int(1, s.w - 2), y = s.y; if (!solido(x, y) && chaoEm(x, y - 1) === PAREDE) { cripta.baus.push({ ...c(x, y), aberto: false }); solidos[idx(x, y)] = 1; } }
		const n = s === fim && chefe ? 2 : int(1, 2 + Math.min(3, piso)), tipos = ['esqueleto', 'esqueleto', 'morcego', ...(piso > 1 ? ['acolito', 'carnical'] : ['morcego'])];
		for (let k = 0; k < n; k++) { const x = int(s.x, s.x + s.w - 1), y = int(s.y, s.y + s.h - 1); if (!solido(x, y)) jogo.monstros.push(new Monstro(escolher(tipos), x * T + 16, y * T + 16, piso)); }
	}
	if (chefe) jogo.monstros.push(new Monstro('coveiro', cripta.saida.x, cripta.saida.y - 40, piso));
}
function descer(h, piso) {
	gerarCripta(piso);
	const e = cripta.entrada;
	for (const [i, o] of [h, ...acompanhantes(h)].entries()) { o.parar(); Object.assign(o, { x: e.x + (i ? 24 * (i === 1 ? 1 : -1) : 0), y: e.y + 26, rota: [], destino: null, investida: null }); }
	h.pensarT = 0; h.fundo = Math.max(h.fundo, piso); h.registar('Desceu ao piso ' + piso + ' das catacumbas'); som('porta'); mudarDeSitio();
	avisar(piso % 3 === 0 ? `Piso ${piso}. Alguém está a cavar.` : `Catacumbas, piso ${piso}`);
}
function sairDaCripta(h) {
	const p = pontos.find(q => q.tipo === 'cripta'), chefe = h === jogo.corpo;
	Object.assign(h, { x: p.x + (chefe ? 0 : acaso(-20, 20)), y: p.y + 36, rota: [], destino: null, investida: null });
	if (chefe) { for (const o of acompanhantes(h)) Object.assign(o, { x: p.x + acaso(-24, 24), y: p.y + 40, rota: [] }); fecharCripta(); som('porta'); mudarDeSitio(); }
}
function fecharCripta() { cripta.ativa = false; cripta.piso = 0; jogo.monstros = jogo.monstros.filter(m => !naCripta(m)); jogo.chao = jogo.chao.filter(i => !naCripta(i)); jogo.projeteis = []; }
function abrirBau(b) {
	b.aberto = true; som('bau'); efeito('ouro', b.x, b.y);
	const cai = o => deixarCair(o, b.x + acaso(-22, 22), b.y + 30 + acaso(-4, 12));
	cai({ ouro: Math.round(acaso(10, 22) + cripta.piso * 7) }); cai({ item: gerarItem(cripta.piso, 1) }); if (Math.random() < 0.35) cai({ pocao: 1 });
}
function deixarCair(o, x, y) { // nunca encostado a uma parede, onde ninguém lhe chega
	if (!cabe(x, y, RAIO)) { const [cx, cy] = celulaLivre({ x, y }); x = cx * T + 16; y = cy * T + 16; }
	jogo.chao.push({ ...o, x, y, t: 0 });
}
function apanhar(h, i) {
	if (i.item && h.mochila.length >= LUGARES_MOCHILA) return avisar('A mochila está cheia.');
	jogo.chao.splice(jogo.chao.indexOf(i), 1);
	if (i.ouro) { h.dinheiro += i.ouro; flutuar(h, `+${i.ouro} €`, '#f0cf6a'); som('moeda'); }
	else if (i.pocao) { h.pocoes++; flutuar(h, 'Poção de vida', '#ff8a7a'); som('pocao'); }
	else { h.mochila.push(i.item); flutuar(h, i.item.nome, RARIDADES[i.item.rar].cor); som('equipar'); }
}

// --- O ringue
const ADVERSARIOS = [
	{ nome: 'Quim Barrote', vida: 95, dano: 7, premio: 40, d: { g: 'o', camisa: '#4d6b8a', pele: '#e0ac88', cabelo: '#5a3a22' }, fala: 'Isto é rápido. Tenho o jantar ao lume.' },
	{ nome: 'Nando Ferrolho', vida: 135, dano: 10, premio: 70, d: { g: 'o', camisa: '#6b6b3a', pele: '#c98f66', cabelo: '#1c1512' }, fala: 'Daqui ninguém passa.' },
	{ nome: 'A Víbora', vida: 150, dano: 12, premio: 110, vel: 92, cad: 0.95, d: { g: 'a', camisa: '#3f7a45', pele: '#8a5a3a', cabelo: '#0f0b0a' }, fala: 'Vais bater no ar a noite toda.' },
	{ nome: 'Golias da Serra', vida: 260, dano: 17, premio: 170, vel: 50, d: { g: 'o', camisa: '#7a2f2a', pele: '#d9a67e', cabelo: '#7a4a22', grande: 1.22 }, fala: 'GRRR. Boa noite.' },
	{ nome: 'Helena Prado', vida: 290, dano: 19, premio: 300, vel: 84, cad: 1, helena: true, fala: 'Mostra-me que o mereces.' },
];
const RINGUE = (() => { const c = moveis.filter(m => 'Rr'.includes(m.l) && edif[idx(m.x, m.y)] === 'arena'), xs = c.map(m => m.x), ys = c.map(m => m.y); return { x0: Math.min(...xs) * T, x1: (Math.max(...xs) + 1) * T, y0: Math.min(...ys) * T, y1: (Math.max(...ys) + 1) * T }; })();
const noRingue = p => p.x > RINGUE.x0 && p.x < RINGUE.x1 && p.y > RINGUE.y0 && p.y < RINGUE.y1;
function comecarDuelo(h) {
	if (h.energia < 15) return avisar(`${h.primeiro} está sem energia para lutar. Precisa de dormir.`);
	const n = h.id === 'helena' ? Math.floor(Math.random() * 4) : Math.min(h.arena, 4), a = ADVERSARIOS[n], hel = pessoa('helena');
	if (a.helena && hel.par === h.id) avisar('Amor é amor, cinto é cinto.');
	h.parar(); dispensar(h);
	const cy = (RINGUE.y0 + RINGUE.y1) / 2; h.x = RINGUE.x0 + 34; h.y = cy; h.dir = { x: 1, y: 0 }; h.vida = vidaMax(h); h.mana = manaMax(h);
	const m = new Monstro('lutador', RINGUE.x1 - 34, cy, 1, { nome: a.nome, dano: a.dano, ringue: true, acordado: true, d: a.helena ? hel.d : a.d, dir: { x: -1, y: 0 } });
	m.vida = m.vidaMax = h.arena >= 5 ? Math.round(a.vida * (1 + h.nivel * 0.05)) : a.vida; m.b = { ...m.b, vel: a.vel || m.b.vel, cad: a.cad || m.b.cad };
	if (a.helena) { hel.escondida = true; hel.parar(); }
	jogo.monstros.push(m); jogo.duelo = { m, n, conta: 3.2, fim: 0, premio: a.premio, publico: 0 };
	jogo.evento = { local: 'arena' }; jogo.duelo.publico = chamarPublico('arena', 7).length; som('gongo');
	avisar(`${a.nome}: "${a.fala}"`);
}
function tratarDuelo(dt) {
	const u = jogo.duelo, h = jogo.corpo; if (!u) return;
	if (!h || !h.controlado) return fecharDuelo();
	for (const o of [h, u.m]) { o.x = limitar(o.x, RINGUE.x0 + 10, RINGUE.x1 - 10); o.y = limitar(o.y, RINGUE.y0 + 10, RINGUE.y1 - 10); }
	if (u.conta > 0) { u.conta -= dt; if (u.conta <= 0) som('gongo'); return; }
	if (!u.fim && (u.m.vida <= 0 || h.vida <= 0)) {
		u.fim = 2.4; u.ganhou = h.vida > 0; som('gongo');
		for (const o of publico('arena')) o.dizer(u.ganhou ? escolher(['Que murro!', `${h.primeiro}! ${h.primeiro}!`, 'Ganhei a aposta!']) : escolher(['Ui. Essa doeu-me a mim.', 'Levanta-te!']));
	}
	if (u.fim && (u.fim -= dt) <= 0) {
		if (u.ganhou) {
			h.dinheiro += u.premio; h.fama = Math.min(100, h.fama + 4 + u.n * 3); treinarPericia(h, 'forca', 30 + u.n * 12); darXp(h, 40 + u.n * 25); h.energia = Math.max(0, h.energia - 14);
			if (h.arena === u.n && h.id !== 'helena') h.arena++;
			h.registar(`Venceu ${u.m.nome} na arena`); noticia(`${h.primeiro} venceu ${u.m.nome} na arena.`); avisar(`Vitória! +${u.premio} €`);
			if (u.n === 4) noticia(`${h.primeiro} é ${h.d.g === 'a' ? 'a nova campeã' : 'o novo campeão'} da arena!`);
		} else { h.vida = vidaMax(h) * 0.35; h.energia = Math.max(0, h.energia - 20); treinarPericia(h, 'forca', 14); h.registar(`Perdeu com ${u.m.nome}`); avisar('Foste ao tapete. Treina no saco e volta.'); }
		fecharDuelo();
	}
}
function fecharDuelo() {
	const u = jogo.duelo; if (!u) return;
	jogo.monstros = jogo.monstros.filter(m => m !== u.m); jogo.duelo = null; jogo.evento = null;
	const hel = pessoa('helena'); if (hel.escondida) { hel.escondida = false; hel.decidir(); }
	const h = jogo.corpo; if (h) { h.y = RINGUE.y1 + 14; h.vida = Math.max(h.vida, vidaMax(h) * 0.35); }
}

// --- Passo do combate, em segundos de jogo a 1x
function passoCombate(dt) {
	const h = jogo.corpo;
	for (const o of jogo.gente) if (o.emLuta > 0) o.emLuta -= dt;
	if (h && h.investida) {
		const i = h.investida; i.t -= dt; h.passo += dt * 20; h.anda = true;
		for (let k = 0; k < 4; k++) { const nx = h.x + i.x * 640 * dt / 4, ny = h.y + i.y * 640 * dt / 4; if (cabe(nx, h.y, RAIO)) h.x = nx; if (cabe(h.x, ny, RAIO)) h.y = ny; }
		for (const m of jogo.monstros) if (m.vida > 0 && !i.feitos.has(m) && dist(m, h) < 32 + m.b.raio) { i.feitos.add(m); magoar(m, danoDe(h) * 1.1, h); }
		efeito('rasto', h.x, h.y); if (i.t <= 0) h.investida = null;
	}
	for (const m of jogo.monstros) m.simular(dt);
	jogo.monstros = jogo.monstros.filter(m => m.ringue || m.morto < 1.6);
	for (const p of jogo.projeteis) {
		p.vida -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
		let bateu = solidoEm(p.x, p.y);
		if (p.amigo) { const m = jogo.monstros.find(o => o.vida > 0 && dist(o, p) < o.b.raio + 12); if (m) bateu = true; if (bateu) { efeito('explosao', p.x, p.y); som('explosao'); for (const o of jogo.monstros) if (o.vida > 0 && dist(o, p) < 48) { magoar(o, p.dano, p.de); empurrar(o, p, 6); } } }
		else if (h) for (const o of [h, ...acompanhantes(h)]) if (o.vida > 0 && dist(o, p) < 14) { bateu = true; ferir(o, p.dano, null); break; }
		if (bateu) p.vida = 0;
	}
	jogo.projeteis = jogo.projeteis.filter(p => p.vida > 0);
	if (h && h.controlado) {
		for (const i of [...jogo.chao]) { i.t += dt; if (i.t > 0.4 && !i.item && dist(i, h) < 34) apanhar(h, i); }
		if (naCripta(h)) { const cx = cel(h.x), cy = cel(h.y); for (let y = cy - 7; y <= cy + 7; y++) for (let x = cx - 7; x <= cx + 7; x++) if (dentro(x, y) && Math.hypot(x - cx, y - cy) < 7.5) cripta.visto[idx(x, y)] = 1; }
	}
	// De noite o cemitério mexe-se
	const noite = entre(jogo.hora, 21.5, 5);
	if (!noite) { for (const m of jogo.monstros) if (m.cemiterio && m.vida > 0) { m.vida = 0; efeito('cinza', m.x, m.y); } }
	else if (h && h.controlado && !naCripta(h) && dist(h, { x: 71 * T, y: 33 * T }) < 620 && jogo.monstros.filter(m => m.cemiterio).length < 4 && Math.random() < dt * 0.25) {
		const c = escolher(campas), [x, y] = celulaLivre({ x: c.x * T + 16, y: (c.y + 1) * T + 16 }), p = { x: x * T + 16, y: y * T + 16 };
		if (dist(p, h) > 90) { jogo.monstros.push(new Monstro('esqueleto', p.x, p.y, 1, { cemiterio: true })); efeito('sombra', p.x, p.y); }
	}
	tratarDuelo(dt);
}
