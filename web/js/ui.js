"use strict";
// ===== Interface: textos sobre a cena, janelas, HUD e o concerto =====
const F_TXT = '"Alegreya Sans",system-ui,sans-serif', F_GOT = '"Grenze Gotisch",Georgia,serif';
const escrever = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
const el = (tag, props = {}, ...filhos) => { const e = document.createElement(tag); for (const k in props) k.startsWith('--') ? e.style.setProperty(k, props[k]) : k.includes('-') ? e.setAttribute(k, props[k]) : e[k] = props[k]; e.append(...filhos.filter(f => f !== null && f !== undefined)); return e; };
const sinal = n => (n > 0 ? '+' : '') + n;

// --- Números, corações e balões por cima do mundo
const flutuantes = [];
function flutuar(e, texto, cor, grande = false) { if (jogo.velocidade > 3 && e !== jogo.corpo) return; flutuantes.push({ x: e.x, y: e.y, h: 1.7, t: 1.1, dx: acaso(-16, 16), texto, cor, grande }); if (flutuantes.length > 50) flutuantes.shift(); }
function coracoes(a, b, n) { for (let i = 0; i < n; i++) flutuantes.push({ x: (a.x + b.x) / 2 + acaso(-14, 14), y: (a.y + b.y) / 2 + acaso(-8, 8), h: 1.4 + Math.random() * 0.5, t: 1 + Math.random() * 1, dx: acaso(-24, 24), coracao: true, k: 0.6 + Math.random() * 0.7 }); }
function desenharCoracao(x, y, r) { g2.beginPath(); g2.moveTo(x, y + r); g2.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.4); g2.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r); g2.fill(); }
function etiqueta(x, y, t, tam, cor, fonte = F_TXT, peso_ = 700) { g2.font = `${peso_} ${tam}px ${fonte}`; g2.textAlign = 'center'; g2.lineJoin = 'round'; g2.lineWidth = Math.max(3, tam / 5); g2.strokeStyle = 'rgba(8,5,6,.85)'; g2.strokeText(t, x, y); g2.fillStyle = cor; g2.fillText(t, x, y); }
function balao(x, y, t, pensa) {
	g2.font = `${pensa ? 400 : 700} 16px ${F_TXT}`; g2.textAlign = 'center'; const linhas = [''], max = Math.min(240, L - 60);
	for (const p of t.split(' ')) { const u = linhas.length - 1, n = linhas[u] ? linhas[u] + ' ' + p : p; if (g2.measureText(n).width > max && linhas[u]) linhas.push(p); else linhas[u] = n; }
	const w = Math.max(...linhas.map(l => g2.measureText(l).width)) + 22, h = linhas.length * 19 + 12, bx = limitar(x, w / 2 + 8, Math.max(w / 2 + 8, L - w / 2 - 8)), by = y - 12 - h;
	g2.fillStyle = pensa ? 'rgba(24,19,21,.86)' : '#ead9b4'; g2.beginPath(); g2.roundRect(bx - w / 2, by, w, h, pensa ? 14 : 4); g2.fill();
	if (pensa) { for (const [dx, dy, r] of [[0, -7, 4], [3, 1, 2.5]]) { g2.beginPath(); g2.arc(x + dx, y + dy, r, 0, 7); g2.fill(); } } else { g2.beginPath(); g2.moveTo(x - 6, y - 13); g2.lineTo(x + 6, y - 13); g2.lineTo(x, y - 4); g2.fill(); }
	g2.fillStyle = pensa ? '#d8c9a8' : '#2a1c14'; linhas.forEach((l, i) => g2.fillText(l, bx, by + 20 + i * 19));
}
const comoEsta = m => { const f = m.vida / m.vidaMax; return f > 0.66 ? 'ainda com força' : f > 0.33 ? 'já a arfar' : 'quase a ceder'; }; // em vez de uma barra
function desenharSobre(agora, dt) {
	const k = g2.k, h = jogo.corpo, z = cam.d, cr = !!h && naCripta(h); g2.setTransform(k, 0, 0, k, 0, 0); g2.clearRect(0, 0, L, A); etiquetasSaque = [];
	if (!$('entrada').hidden) return; const ver = p => p.x > -80 && p.y > -80 && p.x < L + 80 && p.y < A + 80 && p.z < 1;
	if (jogo.interior && jogo.modo === 'controlar' && !concerto && !jogo.duelo && !jogo.janela) { const [px, py] = portas[jogo.interior], p = paraEcra(px * T + 16, (py + 1) * T + 14, 0); if (ver(p)) { etiqueta(p.x, p.y + 10, 'Sair', 17, '#f0dcae', F_GOT, 600); g2.fillStyle = '#f0dcae'; g2.beginPath(); g2.moveTo(p.x - 7, p.y + 17); g2.lineTo(p.x + 7, p.y + 17); g2.lineTo(p.x, p.y + 25); g2.fill(); } }
	if (!h || !cr && !jogo.interior && z > 26) for (const id in EDIFICIOS) if (jogo.alfa[id] > 0.5) { const e = edificios3d[id], p = paraEcra(e.centro.x * T, e.centro.z * T, e.H + 0.9); if (ver(p)) etiqueta(p.x, p.y, lojas[id] ? nomeDaLoja(id) : EDIFICIOS[id].nome, 19, '#f0dcae', F_GOT, 600); }
	const naJanela = jogo.janela === 'dialogo', falam = h && jogo.gente.some(o => o !== h && o.fala && dist(o, h) < 150);
	for (const o of jogo.gente) {
		const b = bonecos.get(o); if (!b || !b.raiz.visible || o.carro) continue; const p = paraEcra(o.x, o.y, o.estado === FAZER && o.ponto && ['convivio', 'comer', 'lazer', 'aula'].includes(o.ponto.tipo) ? 1.35 : 1.72); if (!ver(p)) continue;
		let y = p.y; if (o !== h && !concerto && (z < 34 || !h)) { etiqueta(p.x, y, o.primeiro, 14, o === rato.alvo ? '#fff' : h && h.par === o.id ? '#ff9a8a' : '#e6d8bb'); y -= 15; }
		if (o !== h && o.segue === h && o.energia < 25) { etiqueta(p.x, y, o.d.g === 'a' ? 'cansada' : 'cansado', 13, '#e0b070'); y -= 15; }
		if (naJanela) continue;
		if (o.fala) balao(p.x, y, o.fala, false); else if (o === h && avisoT <= 0 && !falam && !concerto && !jogo.duelo && !emCombate(h) && (jogo.modo === 'observar' || o.pensarT > 2.2)) balao(p.x, y, o.pensamento || '', true); else if (o.transe) etiqueta(p.x, y, 'em transe', 14, '#b99aff'); else if (o.dorme) etiqueta(p.x + 12, y - 4, 'z z z', 14, '#b9c8f0');
		if (o.estado === FAZER && o.ponto && o.ponto.tipo === 'palco' && Math.random() < dt * 2.2) flutuantes.push({ x: o.x, y: o.y, h: 1.6, t: 1.6, dx: acaso(-40, 40), texto: escolher(['♪', '♫']), cor: '#f0cf6a', grande: true });
	}
	for (const m of jogo.monstros) { if (m.vida <= 0 || naCripta(m) !== cr) continue; const b = bonecos.get(m); if (!b || !b.raiz.visible) continue; if (m.b.chefe && m.acordado || m.ringue) continue; if (m === rato.alvo || m === (h && h.presa)) { const p = paraEcra(m.x, m.y, 1.75); if (ver(p)) etiqueta(p.x, p.y, m.nome, 14, '#ffd0a0'); } }
	const ocup = []; for (const i of jogo.chao) { if (!i.item || naCripta(i) !== cr || i.t < 0.4 || jogo.interior && edificioEm(i) !== jogo.interior) continue; const p = paraEcra(i.x, i.y, 0.3); if (!ver(p)) continue; g2.font = `700 15px ${F_TXT}`; const w = g2.measureText(i.item.nome).width + 14; let y = p.y - 22; while (ocup.some(o => Math.abs(o.x - p.x) < (o.w + w) / 2 && Math.abs(o.y - y) < 22)) y -= 23; ocup.push({ x: p.x, y, w }); const r = { x: p.x - w / 2, y: y - 11, w, h: 22, i }; etiquetasSaque.push(r); g2.fillStyle = i === rato.saque ? 'rgba(70,50,35,.95)' : 'rgba(8,6,8,.8)'; g2.fillRect(r.x, r.y, w, 22); g2.fillStyle = RARIDADES[i.item.rar].cor; g2.textAlign = 'center'; g2.fillText(i.item.nome, p.x, y + 5); }
	for (const c of jogo.carros) if (c.buzina > 0 && !cr && !jogo.interior) { const p = paraEcra(c.x, c.y, 1.4); etiqueta(p.x, p.y, 'Pi, pi!', 16, '#ffe2a8'); }
	for (let i = flutuantes.length; i--;) { const f = flutuantes[i]; f.t -= dt; f.h += dt * 0.9; if (f.t <= 0) { flutuantes.splice(i, 1); continue; } if (jogo.interior && edificioEm(f) !== jogo.interior) continue; const p = paraEcra(f.x, f.y, f.h); if (!ver(p)) continue; const x = p.x + f.dx * (1.2 - f.t * 0.6); g2.globalAlpha = Math.min(1, f.t * 2.5); if (f.coracao) { g2.fillStyle = '#e8524a'; desenharCoracao(x, p.y, 9 * f.k); } else etiqueta(x, p.y, f.texto, f.grande ? 27 : 20, f.cor, f.grande && f.texto.length < 3 ? F_TXT : F_GOT, 700); g2.globalAlpha = 1; }
	// chefe e duelo: quem é e como se aguenta, ao cimo
	const chefe = jogo.duelo ? jogo.duelo.m : jogo.monstros.find(m => m.b.chefe && m.acordado && m.vida > 0 && cr);
	if (chefe && (L > 1000 && A > 520 || avisoT <= 0)) { const y = L < 760 ? 250 : L > 1000 && A > 520 ? 40 : 96; etiqueta(L / 2, y - 6, chefe.nome, 25, '#f0dcae', F_GOT, 600); etiqueta(L / 2, y + 14, comoEsta(chefe), 16, '#e6c48a'); }
	if (jogo.duelo) { const u = jogo.duelo; if (u.conta > 0) etiqueta(L / 2, A * 0.42, u.conta > 0.5 ? String(Math.ceil(u.conta - 0.4)) : 'Luta!', 92, '#ffd98a', F_GOT); else if (u.fim) etiqueta(L / 2, A * 0.42, u.ganhou ? 'Vitória!' : 'Sem forças', 84, u.ganhou ? '#ffd98a' : '#e6c48a', F_GOT); }
	if (jogo.pausado) etiqueta(L / 2, A * 0.46, 'Em pausa', 54, '#efd9a4', F_GOT);
	tela.style.cursor = jogo.modo === 'controlar' ? rato.alvo && rato.alvo.b ? 'crosshair' : rato.alvo || rato.saque ? 'pointer' : 'default' : 'grab';
}

// --- Avisos e notícias
let avisoT = 0, noticiaT = 0;
function avisar(t) { $('aviso').textContent = t; $('aviso').classList.add('ver'); avisoT = 2.2 + t.length * 0.03; }
function mostrarNoticia(t) { $('noticia').textContent = t; $('noticia').hidden = false; noticiaT = 6; }
function passoAvisos(dt) { if (avisoT > 0 && (avisoT -= dt) <= 0) $('aviso').classList.remove('ver'); if (noticiaT > 0 && (noticiaT -= dt) <= 0) $('noticia').hidden = true; }

// --- Retratos e lista
const retratos = {}; for (const h of jogo.gente) retratos[h.id] = fazerRetrato(h.d);

// --- Janelas
function abrirJanela(q) { if (concerto || jogo.duelo) return; if (jogo.janela) fecharJanela(true); jogo.janela = q; $('j-' + q).hidden = false; $('veu').hidden = false; teclas.clear(); largarJoy(); rato.premido = rato.direito = false; som('botao'); }
function fecharJanela(calado) { if (!jogo.janela) return; $('j-' + jogo.janela).hidden = true; $('veu').hidden = true; if (jogo.janela === 'dialogo' && comQuem) comQuem.pausa = Math.max(comQuem.pausa, 0.5); jogo.janela = ''; if (!calado) som('botao'); atualizar(); guardar(); }
document.querySelectorAll('.fechar').forEach(b => b.onclick = () => fecharJanela()); $('veu').onclick = () => fecharJanela();

let comQuem = null;
function abrirDialogo(o) { if (o === jogo.eu) return jogo.voltar(); const h = jogo.corpo; comQuem = o; h.olhar(o); if (!o.dorme) { o.olhar(h); if (o.estado !== FAZER) o.pausa = 3; } o.fala = ''; $('d-retrato').src = retratos[o.id]; escrever('d-nome', o.nome); if (o.dorme) { o.dizer(FALAS.dormir[0]); return; } abrirJanela('dialogo'); mostrarDialogo(saudacao(h, o)); if (h === jogo.eu) h.conhecidos[o.id] = 1; }
function saudacao(h, o) {
	if (h === jogo.eu && !h.conhecidos[o.id]) return escolher(['Não és de cá, pois não?', 'Cara nova. Por aqui isso é notícia.', 'Foste tu que alugaste o quarto da taberna.', 'Chegaste ontem e já metes conversa? Gosto disso.']);
	if (h.par === o.id) return escolher(['Estava mesmo a pensar em ti.', 'Que horas são estas? Anda cá.', 'Tens terra no casaco. Outra vez.']);
	if (h.arena >= 5 && Math.random() < 0.4) return 'Olha quem é. O cinto fica-te bem.'; if (h.fama >= 40 && Math.random() < 0.5) return 'És tu que cantas na taberna! Assina-me aqui.'; if (o.d.loja && Math.random() < 0.6) return 'Passa pela minha loja. Faço-te um preço de amigo.'; if (amorEntre(h, o) >= 40) return escolher(['Ah. És tu.', 'Já tinhas demorado mais.']); return escolher(o.d.frases);
}
function mostrarDialogo(fala, bom) {
	const h = jogo.corpo, o = comQuem; escrever('d-quem', `${o.d.idade} anos, ${o.d.profissao}. ${faseAmor(h, o)}.` + (o.par && o.par !== h.id ? ` ${o.casado ? 'Vive' : 'Anda'} com ${pessoa(o.par).primeiro}.` : '')); const am = compativeis(h, o) ? amorEntre(h, o) : h.afinidade[o.id]; $('d-amor').firstElementChild.style.width = am + '%'; escrever('d-fala', fala || '...');
	$('opcoes').replaceChildren(...opcoesCom(h, o).map(op => el('button', { className: op.poder ? 'poder' : '', onclick: () => { if (op.poder) return op.faz(); const r = op.faz(); despertar(); mostrarDialogo(r.t, r.bom); atualizar(); if (['Anda comigo', 'Convidar para sair', 'Fica por aqui'].includes(op.texto) && r.bom) setTimeout(() => jogo.janela === 'dialogo' && fecharJanela(true), 900); } }, op.texto, op.nota ? el('small', { textContent: op.nota }) : null)));
	o.fala = ''; if (bom === false) som('nao');
}

// A primeira conversa a sério acorda o poder
function despertar() { const eu = jogo.eu; if (eu.poder || jogo.corpo !== eu) return; eu.poder = true; verObjetivo(eu); som('nivel'); efeito('nivel', eu.x, eu.y); eu.registar('Ouviu o que alguém estava a pensar'); avisar('Ouviste o que ia naquela cabeça. E se entrasses?'); }

let lojaAbertaId = '';
function abrirLoja(id) { lojaAbertaId = id; abrirJanela('loja'); mostrarLoja(); }
function mostrarLoja() {
	const id = lojaAbertaId, l = lojas[id], h = jogo.corpo, meu = l.dono === h.id, corpo = [], refaz = erro => { if (erro) { som('nao'); avisar(erro); } else som('moeda'); mostrarLoja(); atualizar(); };
	const linha = (t, s, ...b) => el('div', { className: 'linha' }, el('span', {}, t, s ? el('small', { textContent: s }) : null), el('div', {}, ...b)), bot = (t, f, o = {}) => el('button', { textContent: t, onclick: f, ...o });
	escrever('l-nome', nomeDaLoja(id));
	if (!meu) {
		const p = custoLoja(id); corpo.push(el('p', { textContent: l.dono ? `${donoDaLoja(id).primeiro} é quem manda aqui, mas toda a gente tem um preço: ${p} €.` : `Vazia desde o inverno. O senhorio pede ${p} €. Traz 8 artigos na prateleira.` }), el('p', { className: 'nota', textContent: `Tens ${Math.floor(h.dinheiro)} €. O que vais vender?` }));
		for (const t in TIPOS_LOJA) corpo.push(linha(TIPOS_LOJA[t].nome, `Cada artigo custa-te ${TIPOS_LOJA[t].custo} € e vende-se por ${Math.round(TIPOS_LOJA[t].custo * 2.2)} €`, bot(`Abrir por ${p} €`, () => refaz(comprarLoja(h, id, t)), { className: 'forte', disabled: h.dinheiro < p || !!lojaDe(h) })));
		if (lojaDe(h)) corpo.push(el('p', { className: 'nota', textContent: 'Já tens uma loja. Uma de cada vez.' }));
	} else {
		const t = TIPOS_LOJA[l.tipo], num = (v, s) => el('div', {}, el('b', { textContent: v }), s);
		corpo.push(el('div', { className: 'numeros' }, num(`${l.hoje} €`, `hoje, ontem ${l.ontem} €`), num(`${l.stock}`, `${t.artigo} em stock`), num(`${Math.round(l.fama)}`, 'fama da casa')), el('p', { className: 'nota', textContent: lojaAberta(id) ? 'Aberta: os fregueses podem entrar.' : 'Fechada: põe-te ao balcão ou contrata um aprendiz (9:00 às 20:00).' }));
		corpo.push(linha('Encomendar ' + t.artigo, `${t.custo} € cada`, bot(`5 por ${5 * t.custo} €`, () => refaz(abastecer(h, id, 5))), bot(`15 por ${15 * t.custo} €`, () => refaz(abastecer(h, id, 15)))));
		corpo.push(linha('Preço', 'Barato traz gente, caro traz lucro', el('div', { className: 'chips' }, ...PRECOS.map((p, i) => bot(p.nome, () => { l.preco = i; mostrarLoja(); }, { 'aria-pressed': l.preco === i })))));
		corpo.push(linha('Aprendiz', 'Atende por ti, 20 € por dia', bot(l.aprendiz ? 'Dispensar' : 'Contratar', () => { l.aprendiz = !l.aprendiz; mostrarLoja(); }, { 'aria-pressed': l.aprendiz })));
		corpo.push(linha('Montra de relíquias', l.itens.length ? l.itens.map(i => i.nome).join(', ') : 'Vazia. O que trouxeres das catacumbas vende-se aqui.')); for (const i of h.mochila) corpo.push(linha(el('b', { textContent: i.nome, style: `color:${RARIDADES[i.rar].cor}` }), textoBonus(i).join(', '), bot(`Pôr à venda, ${i.valor} €`, () => { h.mochila.splice(h.mochila.indexOf(i), 1); l.itens.push(i); refaz(); }, { disabled: l.itens.length >= 8 })));
	}
	$('l-corpo').replaceChildren(...corpo);
}

const ICONES = { lamina: 'M5 27l5-5M7 19l6 6M11 21L27 5l-1 6-12 12', machado: 'M8 28L20 8M17 5c6 0 10 4 10 10-4-1-8-3-11-5', maca: 'M6 27l12-14M17 14a6 6 0 1 1 8-9 6 6 0 0 1-8 9z', casaco: 'M11 5L4 11l3 5 3-2v14h12V14l3 2 3-5-7-6c-2 4-8 4-10 0z', couraca: 'M9 5c3 3 11 3 14 0l3 6-3 4v8l-7 5-7-5v-8l-3-4zM16 8v18', anel: 'M16 11a8 8 0 1 0 .1 0zM12 5h8l-4 6z', amuleto: 'M7 4c0 12 18 12 18 0M16 13v3M16 16l6 6-6 6-6-6z' };
let itemVisto = null;
const caixaItem = (i, nome) => { if (!i) return el('div', { className: 'item vazio' }, nome || ''); const b = el('button', { className: 'item', '--c': RARIDADES[i.rar].cor, 'aria-pressed': i === itemVisto, onclick: () => { itemVisto = i; mostrarMochila(); }, ondblclick: () => { equipar(jogo.corpo, i); mostrarMochila(); } }); b.innerHTML = `<svg viewBox="0 0 32 32"><path d="${ICONES[i.forma] || ICONES.anel}"/></svg>`; b.append(i.nome); return b; };
function abrirMochila() { itemVisto = null; abrirJanela('mochila'); mostrarMochila(); }
function mostrarMochila() {
	const h = jogo.corpo, i = itemVisto, tem = i && h.mochila.includes(i), det = el('div', { id: 'm-detalhe' }), local = edificioEm(h);
	if (i) {
		const atual = h.equip[i.slot]; det.append(el('b', { textContent: i.nome, style: `color:${RARIDADES[i.rar].cor}` }), el('p', { textContent: `${RARIDADES[i.rar].nome}. ${textoBonus(i).join(', ')}. Vale ${i.valor} €.` })); if (tem && atual) det.append(el('p', { className: 'nota', textContent: `Trazes: ${atual.nome} (${textoBonus(atual).join(', ')})` }));
		const c = el('div', { className: 'chips' }); if (tem) { c.append(el('button', { textContent: 'Equipar', className: 'forte', onclick: () => { equipar(h, i); mostrarMochila(); atualizar(); } })); if (['mercearia', 'oficina'].includes(local)) c.append(el('button', { textContent: `Vender por ${Math.round(i.valor / 2)} €`, onclick: () => { h.mochila.splice(h.mochila.indexOf(i), 1); h.dinheiro += Math.round(i.valor / 2); itemVisto = null; som('moeda'); mostrarMochila(); atualizar(); } })); c.append(el('button', { textContent: 'Deitar fora', onclick: () => { h.mochila.splice(h.mochila.indexOf(i), 1); itemVisto = null; mostrarMochila(); } })); } else c.append(el('button', { textContent: 'Tirar', disabled: h.mochila.length >= LUGARES_MOCHILA, onclick: () => { h.equip[i.slot] = null; h.mochila.push(i); mostrarMochila(); atualizar(); } })); det.append(c);
	} else det.append(el('p', { textContent: h.mochila.length ? 'Escolhe uma peça para ver o que faz.' : 'Vazia. As catacumbas, debaixo da Capela Velha, estão cheias de coisas que os mortos já não usam.' }), el('p', { className: 'nota', textContent: 'Vende na mercearia ou na oficina por metade do valor, ou põe na montra da tua loja pelo valor inteiro.' }));
	const num = (v, s) => el('div', {}, el('b', { textContent: v }), s);
	$('m-corpo').replaceChildren(el('div', { className: 'numeros' }, num(Math.round(danoDe(h)), 'força por golpe'), num(bonus(h, 'armadura'), 'armadura'), num(Math.floor(h.dinheiro) + ' €', 'na carteira')), el('div', { className: 'itens equipado' }, caixaItem(h.equip.arma, 'Arma'), caixaItem(h.equip.corpo, 'Corpo'), caixaItem(h.equip.joia, 'Joia')), el('div', { className: 'itens' }, ...Array.from({ length: LUGARES_MOCHILA }, (_, n) => caixaItem(h.mochila[n]))), det);
}
function abrirVida() { abrirJanela('vida'); mostrarVida(); }
function mostrarVida() {
	const h = jogo.corpo, c = []; escrever('v-nome', h.nome); const par = h.par && pessoa(h.par), id = lojaDe(h), num = (v, s) => el('div', {}, el('b', { textContent: v }), s);
	c.push(el('div', { className: 'numeros' }, num(h.nivel, `nível, ${h.xp} / ${xpPara(h.nivel)}`), num(Math.floor(h.fama), 'fama'), num(Math.floor(h.dinheiro) + ' €', h.d.profissao)));
	c.push(el('p', { textContent: `${tituloPalco(h)}. ${tituloArena(h)}. ${id ? nomeDaLoja(id) + '.' : 'Sem loja.'} ${par ? `${h.casado ? 'Casou' : 'Namora'} com ${par.primeiro}.` : 'Coração livre.'} ${h.fundo ? `Desceu ao piso ${h.fundo}.` : ''}` }));
	c.push(el('div', { className: 'pericia' }, 'Companhia', el('i', { '--v': h.social }), el('b', { textContent: Math.round(h.social) })), el('h3', { textContent: 'Perícias' }));
	for (const p in NOMES_PERICIA) { const n = nivelPericia(h.pericias[p]), a = 12 * n * n, b = 12 * (n + 1) * (n + 1); c.push(el('div', { className: 'pericia' }, NOMES_PERICIA[p], el('i', { '--v': n >= 10 ? 100 : (h.pericias[p] - a) / (b - a) * 100 }), el('b', { textContent: n }))); }
	c.push(el('h3', { textContent: 'O que quer da vida' }), el('div', { className: 'chips' }, ...Object.keys(OBJETIVOS).filter(s => s !== 'novo' || h.sonho === s).map(s => el('button', { textContent: OBJETIVOS[s][0], 'aria-pressed': h.sonho === s, onclick: () => { if (h.sonho !== s) { h.sonho = s; h.objetivo = 0; while (h.objetivo < OBJETIVOS[s][1].length && OBJETIVOS[s][1][h.objetivo][1](h)) h.objetivo++; } mostrarVida(); atualizar(); } }))));
	c.push(el('h3', { textContent: 'Gente chegada' }), el('ul', {}, ...jogo.gente.filter(o => o !== h).sort((a, b) => h.afinidade[b.id] + amorEntre(h, b) - h.afinidade[a.id] - amorEntre(h, a)).slice(0, 4).map(o => el('li', { textContent: `${o.primeiro}, ${o.d.profissao}: ${faseAmor(h, o).toLowerCase()}` }))));
	c.push(el('h3', { textContent: 'Diário' }), el('ul', {}, ...h.diario.map(d => el('li', { textContent: d.join('  ') })))); if (noticias.length) c.push(el('h3', { textContent: 'Correio da Vila' }), el('ul', {}, ...noticias.slice(0, 5).map(n => el('li', { textContent: `${n.hora}  ${n.t}` })))); $('v-corpo').replaceChildren(...c);
}

// --- HUD
function mudou() {
	const h = jogo.corpo; document.body.dataset.modo = jogo.modo; $('largar-sair').hidden = !jogo.possesso; $('ficha').hidden = jogo.modo !== 'observar'; $('hud').hidden = $('lado').hidden = jogo.modo !== 'controlar'; largarJoy(); rato.premido = false; if (jogo.janela) fecharJanela(true);
	if (h) { $('retrato').src = retratos[h.id]; escrever('nome', h.nome); jogo.alvo = jogo.modo === 'controlar' ? jogo.procurarAlvo() : null; } atualizar(); guardar();
}
const estadoEnergia = (v, g) => v < 15 ? 'a cair de sono' : v < 40 ? `cansad${g}` : v < 75 ? 'bem' : `cheio de energia`.replace('cheio', g === 'a' ? 'cheia' : 'cheio'), estadoComida = (v, g) => v < 15 ? `cheio de fome`.replace('cheio', g === 'a' ? 'cheia' : 'cheio') : v < 40 ? 'com fome' : v < 75 ? 'bem' : `satisfeit${g}`;
const corBarra = v => v < 25 ? '#d0703a' : v < 50 ? '#d9a441' : '#86a85a';
function atualizar() {
	escrever('hora', horaTexto()); escrever('dia', 'Dia ' + (Math.floor(jogo.tempo / 24) + 1)); $('pausa').setAttribute('aria-pressed', jogo.pausado); $('som').classList.toggle('mudo', audio.mudo); $('som').classList.toggle('so-sons', !audio.mudo && !!audio.semMusica); const v = jogo.velocidade; if (!jogo.janela) document.querySelectorAll('.vel').forEach((b, i) => b.setAttribute('aria-pressed', !jogo.pausado && v === VELS[i]));
	const h = jogo.corpo; if (!h) return;
	for (const k of ['energia', 'comida', 'social']) for (const s of ['', '2']) { const e = $(k + s); if (!e) continue; e.style.setProperty('--v', h[k].toFixed(1)); e.style.setProperty('--c', corBarra(h[k])); }
	if (jogo.modo === 'observar') { escrever('quem', `${h.d.idade} anos, ${h.d.profissao}. ${horaCurta(h.d.inicio)} às ${horaCurta(h.d.fim)}. ${Math.floor(h.dinheiro)} €`); escrever('que', h.descricao()); escrever('porque', h.motivo ? `Porquê: ${h.motivo}.` : ''); return; }
	escrever('diz-energia', estadoEnergia(h.energia, h.d.g)); escrever('diz-comida', estadoComida(h.comida, h.d.g)); $('m-energia').classList.toggle('pouca', h.energia < 15); $('m-comida').classList.toggle('pouca', h.comida < 15);
	$('barra').classList.toggle('calma', !emPerigo(h)); // os golpes só aparecem quando fazem falta
	document.querySelectorAll('.golpe').forEach((b, i) => { const g = GOLPES[i]; b.classList.toggle('fechado', h.nivel < g.nivel || !!jogo.duelo && g.arena === false); b.lastElementChild.style.setProperty('--e', Math.max(0, (h.recarga[g.id] || 0) / esperaDe(h, g))); });
	$('pocao').lastElementChild.textContent = h.pocoes; $('xp').firstElementChild.style.width = h.xp / xpPara(h.nivel) * 100 + '%'; escrever('eu-nome', `${h.primeiro}, nível ${h.nivel}`); escrever('eu-que', h.estado === FAZER || naCripta(h) || h.carro ? h.descricao() : nomeLocal(localEm(h))); escrever('eu-dinheiro', Math.floor(h.dinheiro) + ' €');
	const a = jogo.alvo; escrever('acao', a ? a.texto : 'Nada aqui perto'); $('acao').disabled = !a || !!jogo.janela; const v2 = jogo.janela ? null : jogo.alcancavel(); $('poder').hidden = !v2; if (v2) escrever('poder', `Entrar na cabeça ${v2.d.g === 'a' ? 'da' : 'do'} ${v2.primeiro}`);
	const [tit, passos] = OBJETIVOS[h.sonho]; if (naCripta(h)) { const r = jogo.monstros.filter(m => naCripta(m) && m.vida > 0).length; escrever('obj-titulo', `Catacumbas, piso ${cripta.piso}`); escrever('obj-texto', r ? 'Encontra a escada para baixo' : 'O piso está limpo'); escrever('obj-nota', r ? `${r} ${r === 1 ? 'coisa mexe-se' : 'coisas mexem-se'} no escuro` : ''); }
	else if (h === jogo.eu && h.recado) { const o = pessoa(h.recado.para); escrever('obj-titulo', 'Recado'); escrever('obj-texto', `Leva ${h.recado.coisa} ${aoA(o)}`); escrever('obj-nota', o.descricao()); }
	else if (h.objetivo < passos.length) { escrever('obj-titulo', tit); escrever('obj-texto', passos[h.objetivo][0]); escrever('obj-nota', passos[h.objetivo][2](h) || ''); } else { escrever('obj-titulo', tit); escrever('obj-texto', 'Sonho cumprido. Escolhe outro na ficha de vida.'); escrever('obj-nota', ''); }
	desenharMapa(h);
}
const mapaVila = document.createElement('canvas'), corMapa = { [RELVA]: '#2c3520', [ESTRADA]: '#5d564e', [PASSADEIRA]: '#6b645a', [PASSEIO]: '#6e6555', [CALCADA]: '#8a7f6b', [TERRA]: '#4a3422', [AGUA]: '#2a5a6e' };
{ mapaVila.width = LARG * 4; mapaVila.height = ALT * 4; const c = mapaVila.getContext('2d'); for (let y = 0; y < ALT; y++) for (let x = 0; x < LARG; x++) { const e = edif[idx(x, y)]; c.fillStyle = e ? tom(EDIFICIOS[e].cor, 0.12) : corMapa[chaoEm(x, y)] || '#2c3520'; c.fillRect(x * 4, y * 4, 4, 4); } }
function desenharMapa(h) {
	const c = $('mapa').getContext('2d'), w = 380, a = 250, cr = naCripta(h), k = cr ? 9 : 6.5; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, a); c.translate(w / 2, a / 2); c.scale(1, 0.72); c.rotate(Math.PI / 4); c.scale(k, k); c.translate(-h.x / T, -h.y / T); c.imageSmoothingEnabled = false;
	const X = h.x / T, Y = h.y / T; c.globalAlpha = 0.9;
	if (cr) { for (let y = Math.max(CRIPTA_Y, cel(h.y) - 26); y < Math.min(GRELHA, cel(h.y) + 26); y++) for (let x = Math.max(0, cel(h.x) - 26); x < Math.min(LARG, cel(h.x) + 26); x++) if (cripta.visto[idx(x, y)]) { const f = chao[idx(x, y)] === LAJE; if (f) { c.fillStyle = '#6b5f52'; c.fillRect(x, y, 1.03, 1.03); } else { c.fillStyle = '#b39a74'; c.fillRect(x + 0.2, y + 0.2, 0.6, 0.6); } } } else c.drawImage(mapaVila, 0, 0, LARG, ALT);
	c.globalAlpha = 1; const ponto = (p, r, cor) => { c.fillStyle = '#000'; c.beginPath(); c.arc(p.x / T, p.y / T, r + 0.25, 0, 7); c.fill(); c.fillStyle = cor; c.beginPath(); c.arc(p.x / T, p.y / T, r, 0, 7); c.fill(); };
	if (cr) { for (const [p, cor] of [[cripta.saida, '#ff5a3a'], [cripta.entrada, '#8fc4ff']]) if (cripta.visto[idx(cel(p.x), cel(p.y))]) ponto(p, 0.9, cor); for (const b of cripta.baus) if (!b.aberto && cripta.visto[idx(cel(b.x), cel(b.y) + 1)]) ponto(b, 0.5, '#f0cf6a'); for (const m of jogo.monstros) if (m.vida > 0 && naCripta(m) && m.acordado) ponto(m, m.b.chefe ? 1 : 0.5, '#e0402a'); }
	else { for (const o of jogo.gente) if (o !== h && !naCripta(o)) ponto(o, 0.45, h.par === o.id ? '#ff8a7a' : '#d8c9a8'); const d = destinoDoObjetivo(h); if (d) { const dx = d.x - h.x, dy = d.y - h.y, q = Math.hypot(dx, dy) / T, l = Math.min(1, 19 / q); ponto({ x: h.x + dx * l, y: h.y + dy * l }, 1 + Math.sin(performance.now() / 250) * 0.2, '#f0cf6a'); } }
	ponto(h, 0.75, '#fff');
}
function destinoDoObjetivo(h) { if (h === jogo.eu && h.recado) return pessoa(h.recado.para); const [px, py] = portas[{ loja: h.objetivo === 4 ? 'capela' : lojaDe(h) || (lojas.loja1.dono ? 'loja2' : 'loja1'), palco: 'taberna', arena: 'arena', amor: '' }[h.sonho]] || []; return px ? { x: px * T + 16, y: py * T + 16 } : null; }

// --- O concerto: quatro cordas, notas que caem, uma voz que sai certa ou desafinada
const PISTAS = [['KeyA', 'ArrowLeft', 'Digit1'], ['KeyS', 'ArrowDown', 'Digit2'], ['KeyD', 'ArrowUp', 'Digit3'], ['KeyF', 'ArrowRight', 'Digit4']], CORES_P = ['#d2483c', '#e0a43c', '#7fae5a', '#5f93d2'], LETRAS = ['A', 'S', 'D', 'F'];
const CANCOES = ['Fado do Cemitério', 'Lua de Azeite', 'A Rapariga do Correio', 'Deixa a Porta no Trinco', 'Meia Vida, Meio Vinho'];
let concerto = null;
function comecarConcerto(h) {
	const r = semente((Math.random() * 1e9) | 0), nivel = Math.min(4, Math.floor(h.fama / 16)), bpm = 92 + nivel * 7, tp = 60 / bpm, notas = [], acordes = [[57, 60, 64], [50, 57, 65], [52, 56, 64], [57, 60, 64], [53, 57, 65], [48, 55, 64], [52, 56, 62], [57, 60, 64]], esc_ = [57, 59, 60, 62, 64, 65, 68, 69, 71, 72, 74, 76];
	let g = 4, p = 1; const N = 10; for (let c = 1; c < N; c++) { const ac = acordes[c % 8]; for (let b = 0; b < 4;) { if (r() < 0.12 - nivel * 0.02 && b) { b++; continue; } const curta = r() < 0.12 + nivel * 0.11, m = b % 2 === 0 ? esc_.reduce((a, n, i) => ac.some(x => (x - n) % 12 === 0) && Math.abs(i - g) < Math.abs(a - g) + (r() < 0.4 ? 2 : 0) ? i : a, g) : limitar(g + Math.round((r() - 0.5) * 4), 0, 11); const dp = Math.sign(m - g); p = limitar(p + (dp || (r() < 0.5 ? 1 : -1)), 0, 3); if (notas.length > 1 && notas[notas.length - 1].p === p && r() < 0.6) p = (p + 1 + Math.floor(r() * 2)) % 4; g = m; notas.push({ t: (c * 4 + b) * tp, p, n: esc_[g] + 3, d: tp * (curta ? 0.5 : 1), feita: 0 }); b += curta ? 0.5 : 1; } }
	jogo.vel = 0; h.soltar(); const palco = pontos.find(q => q.tipo === 'palco'); h.ocupar(palco); h.fazer(palco); const gente = chamarPublico('taberna', 8).length; jogo.evento = { local: 'taberna' };
	concerto = { h, t: -1.2, notas, tp, acordes, N, batida: 0, certas: 0, perfeitas: 0, falhas: 0, seguidas: 0, luz: [0, 0, 0, 0], nome: escolher(CANCOES), msg: '', msgT: 0, fim: false, gente };
	$('hud').hidden = true; $('concerto').hidden = false; $('pauta').hidden = false; $('c-fim').hidden = true; $('c-sair').hidden = false; escrever('c-nome', concerto.nome); const c = $('pauta'), k = Math.min(2, devicePixelRatio || 1); c.width = c.clientWidth * k; c.height = c.clientHeight * k; c.k = k; ligarSom(); avisar(gente ? `${gente} ${gente === 1 ? 'pessoa' : 'pessoas'} à tua frente. Respira.` : 'Casa vazia. Canta na mesma.');
}
function cantar(i) {
	const c = concerto; if (!c || c.fim) return; c.luz[i] = 1; const n = c.notas.filter(q => q.p === i && !q.feita && Math.abs(q.t - c.t) < 0.19).sort((a, b) => Math.abs(a.t - c.t) - Math.abs(b.t - c.t))[0];
	if (!n) { c.seguidas = 0; som('falha'); return; } const e = Math.abs(n.t - c.t); n.feita = 1; c.certas++; c.seguidas++; if (e < 0.075) c.perfeitas++; c.msg = e < 0.075 ? 'Perfeito' : 'Certo'; c.msgT = 0.4; voz(n.n, Math.max(0.3, n.d * 1.15), c.h.d.g !== 'a'); if (c.seguidas % 8 === 0) flutuar(c.h, c.seguidas + ' seguidas', '#ffd98a', true); efeito('suor', c.h.x, c.h.y);
}
function passoConcerto(dt) {
	const c = concerto; if (c.fim || jogo.pausado) return; c.t += dt; const passo = c.tp / 2;
	while (c.t > c.batida * passo && c.batida < c.N * 8 + 1) { const b = c.batida % 8, ac = c.acordes[Math.floor(c.batida / 8) % 8]; if (c.batida === c.N * 8) ac.forEach(n => viola(n, 0.08)); else { if (b === 0) viola(ac[0] - 12, 0.15); if (b === 4) viola(ac[1] - 12, 0.1); viola([ac[0], ac[1], ac[2], ac[1], ac[2] + 12, ac[2], ac[1], ac[2]][b], 0.05); } c.batida++; }
	for (const n of c.notas) if (!n.feita && c.t > n.t + 0.19) { n.feita = -1; c.falhas++; c.seguidas = 0; c.msg = 'Falhou'; c.msgT = 0.35; } for (let i = 0; i < 4; i++) c.luz[i] = Math.max(0, c.luz[i] - dt * 5); c.msgT -= dt;
	escrever('c-pontos', `${c.certas} de ${c.notas.length}${c.seguidas > 3 ? `, ${c.seguidas} seguidas` : ''}`); desenharPauta(c); if (c.t > c.notas[c.notas.length - 1].t + 1.8) acabarConcerto(false);
}
function desenharPauta(c) {
	const cv = $('pauta'), x = cv.getContext('2d'), w = cv.width / cv.k, h = cv.height / cv.k, q = w / 4, y0 = h - 46, v = (h - 40) / 1.9; x.setTransform(cv.k, 0, 0, cv.k, 0, 0); x.fillStyle = '#0a0709'; x.fillRect(0, 0, w, h);
	for (let i = 0; i < 4; i++) { const cx = q * (i + 0.5); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0000'); g.addColorStop(1, CORES_P[i] + (c.luz[i] > 0 ? '66' : '22')); x.fillStyle = g; x.fillRect(q * i, 0, q, h); x.strokeStyle = '#8a7350'; x.lineWidth = 1 + (c.luz[i] > 0 ? Math.sin(c.t * 90) * 0.8 : 0); x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx, h); x.stroke(); x.strokeStyle = CORES_P[i]; x.lineWidth = 3; x.beginPath(); x.arc(cx, y0, 20 + c.luz[i] * 4, 0, 7); x.fillStyle = c.luz[i] > 0 ? CORES_P[i] : '#120d0f'; x.fill(); x.stroke(); x.fillStyle = '#e6d8bb'; x.font = `700 17px ${F_TXT}`; x.textAlign = 'center'; x.fillText(LETRAS[i], cx, y0 + 6); }
	for (const n of c.notas) { const y = y0 - (n.t - c.t) * v; if (y < -30 || y > h + 20 || n.feita === 1) continue; const cx = q * (n.p + 0.5); x.globalAlpha = n.feita ? 0.25 : 1; x.fillStyle = CORES_P[n.p]; x.beginPath(); x.ellipse(cx, y, 19, 13, -0.3, 0, 7); x.fill(); x.fillStyle = '#fff8'; x.beginPath(); x.ellipse(cx - 5, y - 4, 6, 3, -0.3, 0, 7); x.fill(); x.globalAlpha = 1; }
	if (c.msgT > 0) { x.font = `600 32px ${F_GOT}`; x.textAlign = 'center'; x.fillStyle = c.msg === 'Falhou' ? '#d2604a' : c.msg === 'Perfeito' ? '#ffd98a' : '#e6d8bb'; x.fillText(c.msg, w / 2, h * 0.42); } if (c.t < 0) { x.font = `600 28px ${F_GOT}`; x.textAlign = 'center'; x.fillStyle = '#ffd98a'; x.fillText('Carrega quando a nota tocar no círculo', w / 2, h * 0.4, w - 20); }
}
function acabarConcerto(desistiu) {
	const c = concerto; if (!c) return; if (c.fim || desistiu) { concerto = null; jogo.evento = null; $('concerto').hidden = true; if (jogo.modo === 'controlar') $('hud').hidden = false; if (!c.fim) { c.h.fama = Math.max(0, c.h.fama - 1); avisar('Saíste a meio. A sala ficou calada.'); } c.h.parar(); guardar(); return; }
	c.fim = true; const pct = c.certas / c.notas.length, r = fecharConcerto(c.h, pct); if (pct > 0.45) som('palmas'); $('pauta').hidden = true; $('c-sair').hidden = true;
	$('c-fim').replaceChildren(el('h2', { textContent: pct > 0.9 ? 'A casa veio abaixo' : pct > 0.7 ? 'Bis! Bis!' : pct > 0.45 ? 'Aguentaste-te' : 'Que desastre' }), el('p', { textContent: `Acertaste ${Math.round(pct * 100)}% das notas, ${c.perfeitas} perfeitas. O chapéu trouxe ${r.ganho} € e a fama mudou ${sinal(Math.round(r.fama))}.` }), el('button', { className: 'forte', textContent: 'Descer do palco', onclick: () => acabarConcerto(false) })); $('c-fim').hidden = false; atualizar();
}
$('pauta').addEventListener('pointerdown', e => { e.preventDefault(); const r = $('pauta').getBoundingClientRect(); cantar(limitar(Math.floor((e.clientX - r.left) / r.width * 4), 0, 3)); }); $('c-sair').onclick = () => acabarConcerto(true);

// --- Botões
$('pausa').onclick = pausar; document.querySelectorAll('.vel').forEach((b, i) => b.onclick = () => velocidade(i)); $('som').onclick = () => { mudarSom(); atualizar(); }; $('controlar').onclick = $('largar').onclick = () => { ligarSom(); jogo.alternar(); }; $('sair').onclick = $('sair2').onclick = () => jogo.voltar(); $('poder').onclick = usarPoder; $('ver-vida').onclick = $('abrir-vida').onclick = abrirVida; $('abrir-mochila').onclick = abrirMochila; $('abrir-ajuda').onclick = () => abrirJanela('ajuda');
document.querySelectorAll('.golpe').forEach((b, i) => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'mouse') rato.dentro = false; else rato.toque = true; golpe(i); })); $('pocao').onclick = () => { if (!jogo.janela) { beberCha(jogo.corpo); atualizar(); } };
$('acao').addEventListener('pointerdown', e => { e.preventDefault(); ligarSom(); botaoAcao(); }); $('acao').addEventListener('click', e => { if (e.detail === 0) jogo.interagir(); });
function zonaLivre() { const largo = L > 760; if (jogo.modo === 'controlar') return largo ? { x: concerto ? (L - 450) / 2 : L / 2, y: A * (concerto ? 0.5 : jogo.interior ? 0.42 : 0.46) } : { x: L / 2, y: concerto ? A * 0.26 : A * 0.44 }; if (!$('entrada').hidden) return { x: L / 2, y: A * 0.4 }; const p = $('ficha').getBoundingClientRect(); return largo ? { x: (p.right + L) / 2, y: A / 2 } : { x: L / 2, y: (70 + p.top) / 2 }; }

// --- Entrada: continuar, ou criar quem vais ser
function comecar(novo) {
	$('entrada').hidden = true; ligarSom(); jogo.pausado = false; const eu = jogo.eu, h = !novo && pessoa(jogoGuardado.corpo) || eu;
	if (novo) { const [x, y] = celulaLivre({ x: 33 * T, y: 23.6 * T }); eu.x = x * T + 16; eu.y = y * T + 16; eu.registar('Chegou à vila'); }
	jogo.corpo = h; jogo.modo = 'controlar'; if (h !== eu) h.tomar(); mudou(); mudarDeSitio(); cam.d = 22;
	if (novo) { noticia(`Chegou gente nova: ${eu.nome} alugou o quarto da taberna.`); avisar('Ninguém te conhece. Mete conversa com alguém.'); }
}
const molde = { g: 'a', idade: 26, pele: '', cabelo: '', camisa: '', penteado: '', roupa: '', chapeu: '', rosto: '' };
const pessoaCriada = () => { const a = { cab: molde.penteado, chapeu: molde.chapeu }; if (molde.roupa === 'colete') a.colete = 1; else if (molde.roupa) a.saia = molde.roupa; if (molde.rosto) a[molde.rosto] = 1; const { g, pele, cabelo, camisa } = molde; return { ...RECEM_CHEGADO, nome: $('n-nome').value.trim().replace(/\s+/g, ' ') || $('n-nome').placeholder, idade: +molde.idade, g, pele, cabelo, camisa, aspeto: a }; };
function mostrarMolde() {
	for (const b of $('criar').querySelectorAll('[data-q]')) b.setAttribute('aria-pressed', molde[b.dataset.q] === b.dataset.v);
	$('n-idade').value = molde.idade; escrever('n-anos', molde.idade + ' anos'); $('n-corpo').src = fazerRetrato(pessoaCriada(), 220, 360, true);
}
function sortear() {
	molde.g = escolher(['a', 'o']); molde.idade = 20 + Math.floor(Math.random() * 20); for (const q of ['pele', 'cabelo', 'camisa']) molde[q] = escolher(CRIAR[q]); const m = molde.g === 'a';
	molde.penteado = escolher(m ? ['medio', 'longo', 'ondas', 'rabo', 'coque'] : ['', '', 'medio']); molde.roupa = escolher(m ? ['', 'media', 'comprida'] : ['', 'colete']); molde.chapeu = escolher(['', '', 'boina', 'palha', 'fedora']); molde.rosto = escolher(m ? ['', '', 'oculos'] : ['', 'oculos', 'bigode', 'barba']);
	$('n-nome').placeholder = escolher(CRIAR.nomes[molde.g]); mostrarMolde();
}
function mostrarCriar() { $('volta').hidden = true; $('criar').hidden = false; sortear(); }
{
	const NOMES = { g: 'Corpo', pele: 'Pele', cabelo: 'Cabelo', penteado: 'Penteado', camisa: 'Cor da roupa', roupa: 'Roupa', chapeu: 'Chapéu', rosto: 'Rosto' }, opcoes = { ...CRIAR, g: [['a', 'Mulher'], ['o', 'Homem']] };
	for (const q in NOMES) $('n-campos').append(el('div', { className: 'campo', role: 'group', 'aria-label': NOMES[q] }, el('span', { textContent: NOMES[q] }), el('div', { className: 'chips' }, ...opcoes[q].map((o, i) => {
		const cor = typeof o === 'string', b = el('button', { type: 'button', className: cor ? 'cor' : '', textContent: cor ? '' : o[1], 'aria-label': cor ? `${NOMES[q]} ${i + 1}` : o[1], onclick: () => { molde[q] = b.dataset.v; if (q === 'g') $('n-nome').placeholder = escolher(CRIAR.nomes[molde.g]); mostrarMolde(); } }); b.dataset.q = q; b.dataset.v = cor ? o : o[0]; if (cor) b.style.setProperty('--c', o); return b;
	}))));
	$('n-idade').oninput = e => { molde.idade = e.target.value; escrever('n-anos', molde.idade + ' anos'); }; $('n-sorte').onclick = sortear;
	$('criar').onsubmit = e => { e.preventDefault(); if (jogo.eu) return; const h = criarEu(pessoaCriada()); retratos.eu = fazerRetrato(h.d); document.activeElement.blur(); comecar(true); };
}
const apagarJogo = () => { gravar = false; try { localStorage.removeItem(CHAVE); } catch (e) { /* nada a apagar */ } location.reload(); };
const confirmar = (id, faz) => { let certeza = false; $(id).onclick = () => { if (certeza) return faz(); certeza = true; escrever(id, 'Apaga este jogo. Carrega outra vez'); }; };
confirmar('recomecar', apagarJogo); confirmar('outra', apagarJogo);
if (jogo.eu) { $('criar').hidden = true; $('volta').hidden = false; $('continuar').textContent = `Continuar: ${jogo.eu.primeiro}, dia ${Math.floor(jogo.tempo / 24) + 1}, ${horaTexto()}`; $('continuar').onclick = () => comecar(false); } else mostrarCriar();

// --- Arranque
const medir = () => { porMedir = true; }; addEventListener('resize', medir); new ResizeObserver(medir).observe(tela); document.addEventListener('visibilitychange', () => { if (document.hidden) guardar(); }); addEventListener('pagehide', guardar);
document.fonts.load('600 40px "Grenze Gotisch"').then(() => { for (const id in edificios3d) { const m = edificios3d[id].placa.material; m.map.dispose(); m.map = m.emissiveMap = texPlaca(lojas[id] ? nomeDaLoja(id) : EDIFICIOS[id].nome, lojas[id] && lojas[id].tipo ? TIPOS_LOJA[lojas[id].tipo].cor : EDIFICIOS[id].cor); m.needsUpdate = true; } }).catch(() => {});
// Vila nova: pouco mais de uma hora de vida antes de abrir a porta. Só aqui, com tudo carregado: quem se encontra já solta corações e notícias.
if (!jogoGuardado) { for (let i = 0; i < 700; i++) jogo.passo(0.1); for (const h of jogo.gente) h.fala = ''; noticias.length = flutuantes.length = 0; $('noticia').hidden = true; $('aviso').classList.remove('ver'); }
dimensionar(); mudou(); requestAnimationFrame(quadro);
window.vila = { jogo, pontos, cam, cripta, lojas, rato, pessoa, comecar, criarEu, clicar, irPara, paraEcra, get concerto() { return concerto; } }; // para testes e curiosos
