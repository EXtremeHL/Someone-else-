"use strict";
// ===== Braço de ferro, na mesa do Ginásio do Tanoeiro: carregar quando a agulha passa na zona dourada =====
const RIVAIS = [
	{ nome: 'Quim Barrote', premio: 40, d: { id: 'quim', g: 'o', camisa: '#4d6b8a', pele: '#e0ac88', cabelo: '#5a3a22' }, fala: 'Isto é rápido. Tenho o jantar ao lume.' },
	{ nome: 'Nando Ferrolho', premio: 70, d: { id: 'nando', g: 'o', camisa: '#6b6b3a', pele: '#c98f66', cabelo: '#1c1512' }, fala: 'Abro frascos de compota desde os três anos.' },
	{ nome: 'Dália Moleira', premio: 110, d: { id: 'dalia', g: 'a', camisa: '#3f7a45', pele: '#8a5a3a', cabelo: '#0f0b0a' }, fala: 'Carrego sacos de farinha desde miúda.' },
	{ nome: 'Golias da Serra', premio: 170, d: { id: 'golias', g: 'o', camisa: '#7a2f2a', pele: '#d9a67e', cabelo: '#7a4a22', grande: 1.05 }, fala: 'Boa noite. Cuidado com a mesa, que é nova.' },
	{ nome: 'Helena Prado', premio: 300, helena: true, fala: 'Cotovelo na mesa. Mostra-me que o mereces.' },
];
for (const r of RIVAIS) if (r.d) r.d.aspeto = { ligas: 1, forte: 1, ...(r.d.g === 'a' ? { cab: 'rabo' } : {}) };
const MESA = (() => { const m = moveis.find(m => m.l === 'T' && edif[idx(m.x, m.y)] === 'arena'); return { x: m.x * T + 16, y: m.y * T + 16 }; })();
const noEstrado = (() => { const c = moveis.filter(m => 'RrT'.includes(m.l) && edif[idx(m.x, m.y)] === 'arena'), xs = c.map(m => m.x), ys = c.map(m => m.y), e = { x0: Math.min(...xs) * T, x1: (Math.max(...xs) + 1) * T, y0: Math.min(...ys) * T, y1: (Math.max(...ys) + 1) * T }; return Object.assign(p => p.x > e.x0 && p.x < e.x1 && p.y > e.y0 && p.y < e.y1, e); })();
const rivalDe = h => h.arena >= 5 ? 4 : Math.min(h.arena, 4);

function comecarProva(h) {
	if (h.energia < 15) return avisar(`${h.primeiro} está sem energia para isto. Precisa de dormir.`);
	const n = h.id === 'helena' ? Math.floor(Math.random() * 4) : rivalDe(h), a = RIVAIS[n], hel = pessoa('helena');
	h.parar(); dispensar(h); h.destino = null; h.anda = false; h.energia -= 10;
	Object.assign(h, { x: MESA.x - 17, y: MESA.y, dir: { x: 1, y: 0 } });
	if (a.helena) { hel.parar(); hel.escondida = true; }
	const u = jogo.prova = { h, n, nome: a.nome, fala: a.fala, premio: a.premio, rival: { x: MESA.x + 17, y: MESA.y, dir: { x: -1, y: 0 }, d: a.helena ? hel.d : a.d }, pos: 0, fase: 0, conta: 3.4, fim: 0, ganhou: false, zona: 0.3, larga: 0, msg: '', msgT: 0, susto: 0 };
	u.larga = Math.max(0.13, 0.24 + nivelPericia(h.pericias.forca) * 0.016 - n * 0.022); u.vel = 2.1 + n * 0.3;
	jogo.vel = 0; jogo.evento = { local: 'arena' }; chamarPublico('arena', 7); abrirProva(); som('sineta');
}
const agulha = u => Math.sin(u.fase);
function puxar() { // um aperto: no sítio certo empurra, fora dele escorrega
	const u = jogo.prova; if (!u || u.conta > 0 || u.fim) return;
	const e = Math.abs(agulha(u) - u.zona), f = nivelPericia(u.h.pericias.forca), bom = e < u.larga;
	if (bom) { const mosca = e < u.larga * 0.4; u.pos += (0.17 + f * 0.012 - u.n * 0.012) * (mosca ? 1.35 : 1); u.msg = mosca ? 'Em cheio' : 'Boa'; som('aperto'); efeito('suor', MESA.x, MESA.y - 4); let z; do z = acaso(-0.72, 0.72); while (Math.abs(z - u.zona) < 0.4); u.zona = z; }
	else { u.pos -= 0.07; u.msg = 'Escorregou'; som('falha'); }
	u.msgT = 0.5; u.bom = bom; u.pos = limitar(u.pos, -1, 1);
}
function passoProva(dt) {
	const u = jogo.prova; if (!u) return; const h = u.h;
	if (jogo.corpo !== h || !h.controlado) return fecharProva();
	u.msgT -= dt; if (u.conta > 0) { u.conta -= dt; if (u.conta <= 0) som('sineta'); return; }
	if (!u.fim) {
		u.fase += dt * u.vel; if (u.pos < 1) u.pos = Math.max(-1, u.pos - dt * (0.03 + u.n * 0.011));
		if (Math.abs(u.pos) >= 1) {
			u.fim = 2.6; u.ganhou = u.pos > 0; som(u.ganhou ? 'palmas' : 'sineta');
			for (const o of publico('arena')) o.dizer(u.ganhou ? escolher(['Que braço!', `${h.primeiro}! ${h.primeiro}!`, 'Ganhei a aposta!']) : escolher(['Foi por um bocadinho!', 'Para a próxima é tua.']));
		}
		return;
	}
	if ((u.fim -= dt) > 0) return;
	if (u.ganhou) {
		h.dinheiro += u.premio; h.fama = Math.min(100, h.fama + 4 + u.n * 3); treinarPericia(h, 'forca', 30 + u.n * 12);
		const aoA_ = (u.rival.d.g === 'a' ? 'à ' : 'ao ') + u.nome, estreia = h.arena === u.n && h.id !== 'helena'; if (estreia) h.arena++;
		h.registar(`Ganhou ${aoA_} no braço de ferro`); noticia(`${h.primeiro} ganhou ${aoA_} no braço de ferro.`); avisar(`Ganhaste! +${u.premio} €`);
		if (u.n === 4 && estreia) noticia(`${h.primeiro} é ${h.d.g === 'a' ? 'a nova campeã' : 'o novo campeão'} do braço de ferro!`);
	} else { treinarPericia(h, 'forca', 14); h.registar(`Perdeu com ${u.nome} no braço de ferro`); avisar('Quase. Treina com os pesos e volta a tentar.'); }
	fecharProva();
}
function fecharProva() {
	const u = jogo.prova; if (!u) return; jogo.prova = null; jogo.evento = null;
	const hel = pessoa('helena'); if (hel.escondida) { hel.escondida = false; hel.decidir(); }
	const p = pontos.find(q => q.tipo === 'ringue'); u.h.x = p.x; u.h.y = p.y; fecharPainelProva(); guardar();
}
