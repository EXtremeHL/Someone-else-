"use strict";
// ===== Catacumbas e antiguidades: explorar com calma, sem ninguém à espreita =====
const LAJE = 9;
const naCripta = h => h.y > (CRIPTA_Y - 1) * T;

// --- Antiguidades: vendem-se, põem-se na montra ou oferecem-se
const RARIDADES = [{ nome: 'Comum', cor: '#d8d2c4', m: 1 }, { nome: 'Curiosa', cor: '#9db8e8', m: 1.7 }, { nome: 'Rara', cor: '#f3d34a', m: 2.6 }, { nome: 'Única', cor: '#ff9a5c', m: 4.2 }];
const PECAS_ANTIGAS = [['Anel de prata', 'anel'], ['Relógio de bolso', 'relogio'], ['Azulejo pintado', 'azulejo'], ['Livro de orações', 'livro'], ['Caixinha de música', 'caixa'], ['Jarro de barro', 'jarro'], ['Castiçal de latão', 'castical'], ['Medalhão', 'amuleto'], ['Terrina azul', 'jarro'], ['Mapa enrolado', 'livro']];
const ORIGENS = ['de um almirante', 'da velha condessa', 'do tempo dos mouros', 'de um poeta esquecido', 'com dedicatória', 'do sacristão', 'de uma fadista', 'que veio da Índia'];
const UNICAS = [['Lágrima da Fadista', 'amuleto'], ['Meia-Noite e Um', 'relogio'], ['O Sol de Azulejo', 'azulejo'], ['A Primeira Página', 'livro'], ['Valsa sem Nome', 'caixa']];
const LUGARES_MOCHILA = 16;
let contaItens = 1;
function gerarItem(piso, sorte = 0) {
	const x = Math.random() - sorte * 0.12 - piso * 0.008, rar = x < 0.03 ? 3 : x < 0.16 ? 2 : x < 0.52 ? 1 : 0, [base, forma] = escolher(rar === 3 ? UNICAS : PECAS_ANTIGAS);
	return { id: 'i' + Date.now().toString(36) + contaItens++, forma, rar, nome: base + (rar === 1 || rar === 2 ? ' ' + escolher(ORIGENS) : ''), valor: Math.round((9 + piso * 3) * RARIDADES[rar].m * (0.9 + Math.random() * 0.3)) };
}
// As gravações antigas traziam armas e armaduras: passam a antiguidades da mesma raridade e valor.
function soAntiguidades(lista) { return lista.filter(Boolean).map(i => i.slot ? { ...gerarItem(1), rar: RARIDADES[i.rar] ? i.rar : 0, valor: +i.valor || 10 } : i); }

// --- Cansaço
function cair(h) { // quem chega ao fim das forças adormece onde está, e alguém o leva
	som('amor'); if (h.carro) h.carro.sair(); h.parar(); dispensar(h); if (naCripta(h)) fecharCripta();
	const p = pontos.find(q => q.local === 'clinica' && q.tipo === 'convivio');
	Object.assign(h, { x: p.x, y: p.y, energia: 40, rota: [], destino: null });
	h.registar('Adormeceu de cansaço'); mudarDeSitio();
	avisar(h.id === 'sofia' ? 'Adormeceste de cansaço. Acordaste na tua própria clínica.' : 'Adormeceste de cansaço. Trouxeram-te à clínica, e a Sofia fez-te um chá.');
}
function beberCha(h) {
	if (!h.pocoes) return avisar('Não tens chá. A Sofia, na clínica, vende-o.');
	if (h.energia > 95) return avisar('Não precisas. Estás com as energias repostas.');
	h.pocoes--; h.energia = Math.min(100, h.energia + 35); som('pocao'); efeito('cura', h.x, h.y);
}

// --- Os corredores: um andar novo de cada vez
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
	const ini = salas[0], longe = [...salas].sort((a, b) => Math.hypot(b.cx - ini.cx, b.cy - ini.cy) - Math.hypot(a.cx - ini.cx, a.cy - ini.cy)), fim = longe[0], antiga = piso % 3 === 0;
	if (ini !== fim) corredor(ini, salas[1]);
	const c = (x, y) => ({ x: x * T + 16, y: y * T + 16 });
	Object.assign(cripta, { piso, ativa: true, versao: cripta.versao + 1, decor: [], tochas: [], baus: [], salas, entrada: c(ini.cx, ini.cy), saida: c(fim.cx, fim.cy) });
	jogo.chao = jogo.chao.filter(i => !naCripta(i));
	for (const s of salas) {
		if (s.w > 7 && s.h > 7) for (const [x, y] of [[s.x + 1, s.y + 1], [s.x + s.w - 2, s.y + 1], [s.x + 1, s.y + s.h - 2], [s.x + s.w - 2, s.y + s.h - 2]]) if (Math.abs(x - s.cx) > 2 || Math.abs(y - s.cy) > 2) { cripta.decor.push({ t: 'pilar', x, y }); solidos[idx(x, y)] = 1; }
		for (let k = 0; k < 2; k++) { const x = int(s.x + 1, s.x + s.w - 2); if (chaoEm(x, s.y - 1) === PAREDE && Math.abs(x - s.cx) > 0) cripta.tochas.push({ x: x * T + 16, y: s.y * T + 1, lado: 'n' }); }
		{ const y = int(s.y + 1, s.y + s.h - 2); if (chaoEm(s.x - 1, y) === PAREDE) cripta.tochas.push({ x: s.x * T + 1, y: y * T + 16, lado: 'o' }); }
		for (let k = int(0, 2); k--;) { const x = int(s.x + 2, s.x + s.w - 3), y = int(s.y + 2, s.y + s.h - 3); if (Math.hypot(x - s.cx, y - s.cy) > 2 && !solido(x, y)) { const t = escolher(['caixao', 'jarros', 'jarros', 'cogumelos', 'cogumelos', 'velas', 'velas']); cripta.decor.push({ t, x, y, a: r() * 6 }); if (t === 'caixao') solidos[idx(x, y)] = 1; } }
		if (s === ini) continue;
		const encostar = (x, rara) => { const y = s.y; if (solido(x, y) || chaoEm(x, y - 1) !== PAREDE) return false; cripta.baus.push({ ...c(x, y), aberto: false, rara }); solidos[idx(x, y)] = 1; return true; };
		if (s === fim) { if (antiga) for (let x = s.x + 1; x < s.x + s.w - 1 && !encostar(x, true);) x++; } // de três em três pisos há uma arca antiga, ao pé da escada
		else if (r() < 0.6) encostar(s.x + int(1, s.w - 2));
		const x = s.x + int(1, s.w - 2), y = s.y + int(1, s.h - 2), q = r(); if (!solido(x, y) && q < 0.42) deixarCair(q < 0.07 ? { pocao: 1 } : { ouro: Math.round(3 + r() * 5 + piso) }, x * T + 16, y * T + 16);
	}
	if (antiga && !cripta.baus.some(b => b.rara) && cripta.baus.length) cripta.baus[0].rara = true;
}
function descer(h, piso) {
	if (h.energia < 10) return avisar('Estás sem forças para mais escadas. Descansa ou bebe um chá.');
	gerarCripta(piso); h.energia -= 4;
	const e = cripta.entrada;
	for (const [i, o] of [h, ...acompanhantes(h)].entries()) { o.parar(); Object.assign(o, { x: e.x + (i ? 24 * (i === 1 ? 1 : -1) : 0), y: e.y + 26, rota: [], destino: null }); }
	h.pensarT = 0; h.fundo = Math.max(h.fundo, piso); h.registar('Desceu ao piso ' + piso + ' das catacumbas'); som('porta'); mudarDeSitio();
	avisar(piso % 3 === 0 ? `Piso ${piso}. Há aqui uma arca muito antiga.` : `Catacumbas, piso ${piso}`);
}
function sairDaCripta(h) {
	const p = pontos.find(q => q.tipo === 'cripta'), guia = h === jogo.corpo;
	Object.assign(h, { x: p.x + (guia ? 0 : acaso(-20, 20)), y: p.y + 36, rota: [], destino: null });
	if (guia) { for (const o of acompanhantes(h)) Object.assign(o, { x: p.x + acaso(-24, 24), y: p.y + 40, rota: [] }); fecharCripta(); som('porta'); mudarDeSitio(); }
}
function fecharCripta() { cripta.ativa = false; cripta.piso = 0; jogo.chao = jogo.chao.filter(i => !naCripta(i)); }
function abrirBau(b) {
	b.aberto = true; som('bau'); efeito('ouro', b.x, b.y);
	const cai = o => deixarCair(o, b.x + acaso(-22, 22), b.y + 30 + acaso(-4, 12)), n = cripta.piso;
	cai({ ouro: Math.round(acaso(6, 14) + n * 3) * (b.rara ? 3 : 1) }); cai({ item: b.rara ? gerarItem(n + 2, 3) : gerarItem(n, 1) }); if (b.rara) { cai({ item: gerarItem(n, 1.5) }); cai({ pocao: 1 }); jogo.corpo.registar('Abriu uma arca antiga'); } else if (Math.random() < 0.3) cai({ pocao: 1 });
}
function deixarCair(o, x, y) { // nunca encostado a uma parede, onde ninguém lhe chega
	if (!cabe(x, y, RAIO)) { const [cx, cy] = celulaLivre({ x, y }); x = cx * T + 16; y = cy * T + 16; }
	jogo.chao.push({ ...o, x, y, t: 0 });
}
function apanhar(h, i) {
	if (i.item && h.mochila.length >= LUGARES_MOCHILA) return avisar('A mochila está cheia.');
	jogo.chao.splice(jogo.chao.indexOf(i), 1);
	if (i.ouro) { h.dinheiro += i.ouro; flutuar(h, `+${i.ouro} €`, '#f0cf6a'); som('moeda'); }
	else if (i.pocao) { h.pocoes++; flutuar(h, 'Chá', '#ffd98a'); som('pocao'); }
	else { h.mochila.push(i.item); flutuar(h, i.item.nome, RARIDADES[i.item.rar].cor); som('equipar'); }
}

// --- A cada passo, em segundos de jogo a 1x: apanhar o que está aos pés e descobrir o mapa
function passoExplorar(dt) {
	const h = jogo.corpo; if (!h || !h.controlado) return;
	for (const i of [...jogo.chao]) { i.t += dt; if (i.t > 0.4 && !i.item && dist(i, h) < 34) apanhar(h, i); }
	if (naCripta(h)) { const cx = cel(h.x), cy = cel(h.y); for (let y = cy - 7; y <= cy + 7; y++) for (let x = cx - 7; x <= cx + 7; x++) if (dentro(x, y) && Math.hypot(x - cx, y - cy) < 7.5) cripta.visto[idx(x, y)] = 1; }
}
