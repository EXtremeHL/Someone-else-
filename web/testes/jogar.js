// Joga a vila num browser a sério e confirma que cada vida funciona.
//   node vila/testes/jogar.js            corre tudo
//   node vila/testes/jogar.js amor loja  corre só esses
// Precisa do Playwright. As partes são independentes e correm ao mesmo tempo.
const { chromium } = require('playwright'), path = require('path');
const URL_ = process.env.URLJ || 'file://' + path.resolve(__dirname, '../index.html');
const certo = (c, m) => { if (!c) throw new Error(m); };

const TESTES = {
	async andar(p) {
		await p.click('#vida-gil'); await p.waitForFunction(() => cam.d < 23 && Math.abs(cam.x - jogo.corpo.x) < 9);
		const a = await p.evaluate(() => ({ x: jogo.corpo.x, y: jogo.corpo.y }));
		const alvo = await p.evaluate(() => paraEcra(jogo.corpo.x + 60, jogo.corpo.y - 40)); await p.mouse.move(alvo.x, alvo.y); await p.mouse.down(); await p.mouse.up();
		await p.waitForFunction(a => Math.hypot(jogo.corpo.x - a.x - 60, jogo.corpo.y - a.y + 40) < 14, a, { timeout: 20000 });
		const b = await p.evaluate(() => ({ x: jogo.corpo.x, y: jogo.corpo.y })); await p.keyboard.down('KeyS'); await p.waitForFunction(b => jogo.corpo.x > b.x + 10 && jogo.corpo.y > b.y + 10, b, { timeout: 15000 }); await p.keyboard.up('KeyS');
		await p.keyboard.press('KeyI'); certo(await p.isVisible('#j-mochila'), 'a mochila não abriu'); await p.keyboard.press('Escape'); certo(await p.isHidden('#j-mochila'), 'a mochila não fechou');
		await p.keyboard.press('KeyC'); certo(await p.isVisible('#j-vida'), 'a ficha não abriu'); await p.keyboard.press('Escape');
	},
	async imagem(p) { // mudar de resolução ou de tamanho nunca pode deixar um quadro preto
		await p.click('#vida-tiago'); await p.waitForFunction(() => cam.d < 23);
		const r = await p.evaluate(() => new Promise(fim => { const g = render.getContext(), px = new Uint8Array(4), luz = []; let i = 0; const ver = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); let s = 0; for (let k = 1; k < 8; k++) { g.readPixels(tela.width * k / 8 | 0, tela.height * k / 8 | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); s += px[0] + px[1] + px[2]; } luz.push(s); if (++i > 8) return fim({ luz, largura: tela.width }); if (i === 2 || i === 4) lento = 9; if (i === 6) dispatchEvent(new Event('resize')); requestAnimationFrame(ver); }; requestAnimationFrame(ver); }));
		certo(r.luz.every(s => s > 60), 'quadro preto: ' + JSON.stringify(r)); certo(r.largura < 960, 'a resolução não baixou'); return r;
	},
	async loja(p) {
		await p.click('#vida-beatriz');
		await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.local === 'loja1' && q.tipo === 'compras'); h.x = w.x; h.y = w.y; h.dinheiro = 300; jogo.tempo = 33; });
		await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'loja'); await p.keyboard.press('KeyE'); await p.click('#l-corpo .forte'); certo(await p.evaluate(() => lojas.loja1.dono === 'beatriz' && jogo.corpo.dinheiro === 120), 'a compra falhou');
		await p.click('text=15 por'); certo(await p.evaluate(() => lojas.loja1.stock === 23), 'a encomenda falhou'); await p.click('.fechar >> visible=true');
		const r = await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.local === 'loja1' && q.tipo === 'trabalho'); h.x = w.x; h.y = w.y; const e = h.usar(w), antes = h.dinheiro; lojas.loja1.itens.push(gerarItem(2, 1)); for (const o of jogo.gente) { o.compras = 0; if (o !== h) o.dinheiro = 90; } for (let i = 0; i < 5400; i++) { h.energia = h.comida = 90; jogo.passo(0.1); } return { e, v: lojas.loja1.vendidos, antes, dinheiro: h.dinheiro, hora: jogo.hora, neg: h.pericias.negocio }; });
		certo(!r.e && r.v >= 4 && r.dinheiro > r.antes, 'a loja não vendeu: ' + JSON.stringify(r)); return r;
	},
	async palco(p) {
		await p.click('#vida-leonor'); await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.tipo === 'palco'); jogo.tempo = 21; h.x = w.x; h.y = w.y + 4; mudarDeSitio(); });
		await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'palco'); await p.keyboard.press('KeyE'); await p.waitForFunction(() => concerto);
		// um "tocador" perfeito que carrega nas teclas verdadeiras, e o relógio da canção acelerado à mão
		const r = await p.evaluate(() => { const c = concerto, t = ['KeyA', 'KeyS', 'KeyD', 'KeyF']; const n0 = c.notas.length; for (let i = 0; i < 4000 && !c.fim; i++) { passoConcerto(0.016); for (const n of c.notas) if (!n.feita && Math.abs(n.t - c.t) < 0.012) dispatchEvent(new KeyboardEvent('keydown', { code: t[n.p] })); } return { n0, certas: c.certas, fim: c.fim, fama: c.h.fama, gente: c.gente }; });
		certo(r.fim && r.certas === r.n0 && r.fama > 5 && r.gente > 2, 'concerto: ' + JSON.stringify(r)); await p.click('#c-fim button'); certo(await p.evaluate(() => !concerto && !document.getElementById('hud').hidden && jogo.corpo.concertos === 1), 'não desceu do palco'); return r;
	},
	async arena(p) {
		await p.click('#vida-tiago');
		const t = await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.tipo === 'treino'); h.x = w.x; h.y = w.y; h.usar(w); for (let i = 0; i < 1500; i++) jogo.passo(0.1); h.parar(); return nivelPericia(h.pericias.forca); }); certo(t >= 1, 'treinar não deu força');
		await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.tipo === 'ringue'); h.x = w.x; h.y = w.y; h.energia = 90; mudarDeSitio(); }); await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'ringue'); await p.keyboard.press('KeyE'); await p.waitForFunction(() => jogo.duelo);
		const r = await p.evaluate(() => { const h = jogo.corpo, d0 = h.dinheiro, m = jogo.duelo.m; let i = 0; for (; i < 4000 && jogo.duelo; i++) { h.presa = m; if (jogo.duelo.conta <= 0 && !jogo.duelo.fim) { perseguir(h); andarParaDestino(h, 0.05); } jogo.passo(0.05); } return { s: i * 0.05, arena: h.arena, ganho: h.dinheiro - d0, vida: h.vida }; }); certo(r.s < 199, 'o combate não acabou'); certo(r.arena === 1 && r.ganho === 40, 'esperava ganhar ao primeiro: ' + JSON.stringify(r)); return r;
	},
	async amor(p) {
		await p.click('#vida-gil'); await p.evaluate(() => { const h = jogo.corpo, v = pessoa('valentina'); h.dinheiro = 400; h.pericias.charme = 1300; jogo.tempo = 38; v.parar(); v.x = h.x + 24; v.y = h.y; v.pausa = 9; window.acertar = () => { Math.random = () => 0.3; }; acertar(); });
		await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'pessoa'); await p.keyboard.press('KeyE'); const diz = t => p.click(`#opcoes button:has-text("${t}")`);
		await diz('Fazer um elogio'); await diz('Oferecer flores'); await p.evaluate(() => { jogo.tempo += 0.5; }); await diz('Fazer um elogio'); await diz('Convidar para sair'); await p.waitForFunction(() => !jogo.janela);
		const e = await p.evaluate(() => { const h = jogo.corpo, v = pessoa('valentina'), b = pontos.filter(q => q.local === 'praca' && !q.ocupante)[0]; h.x = b.x; h.y = b.y; const erro = h.usar(b); for (let i = 0; i < 900; i++) jogo.passo(0.1); const r = { erro, amor: amorEntre(h, v), sentada: v.estado === FAZER, feito: v.encontro && v.encontro.feito }; h.parar(); return r; }); certo(e.feito && e.amor >= 50, 'o encontro falhou: ' + JSON.stringify(e));
		await p.evaluate(() => { const h = jogo.corpo; apaixonar(h, pessoa('valentina'), 20); abrirDialogo(pessoa('valentina')); }); await diz('Pedir em namoro'); certo(await p.evaluate(() => jogo.corpo.par === 'valentina'), 'não aceitou'); await diz('Dar um beijo'); await p.evaluate(() => apaixonar(jogo.corpo, pessoa('valentina'), 40)); await p.evaluate(() => mostrarDialogo('')); await diz('Pedir em casamento'); certo(await p.evaluate(() => jogo.corpo.casado), 'não casou'); await p.click('.fechar >> visible=true');
		const s = await p.evaluate(() => { const h = jogo.corpo, v = pessoa('valentina'); v.segue = h; irPara({ x: 25 * T, y: 24 * T }); for (let i = 0; i < 300; i++) { andarParaDestino(h, 0.05); jogo.passo(0.05); } return { k: dist(h, v), seguia: v.segue === h }; }); certo(s.seguia && s.k < 70, 'não acompanhou: ' + JSON.stringify(s)); return { ...e, ...s };
	},
	async catacumbas(p) {
		await p.click('#vida-tiago'); await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.tipo === 'cripta'); h.x = w.x; h.y = w.y + 10; const o = pessoa('helena'); o.parar(); o.segue = h; mudarDeSitio(); }); await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'descer'); await p.keyboard.press('KeyE'); await p.waitForFunction(() => naCripta(jogo.corpo));
		// um jogador automático: ataca o que vê, usa golpes e poções, desce até ao Coveiro
		const r = await p.evaluate(() => { const h = jogo.corpo, dt = 0.05, log = []; let i = 0, apanhados = 0; h.pocoes = 12; h.nivel = 4; h.vida = vidaMax(h); while (cripta.piso < 4 && i++ < 40000 && naCripta(h)) { const m = bestaMaisPerto(h, 300); if (m) { h.presa = m; if (dist(m, h) < 60) usarGolpe(h, 0, m); else usarGolpe(h, 1, m); if (h.vida < vidaMax(h) * 0.45) beberPocao(h); perseguir(h); andarParaDestino(h, dt); } else { h.presa = null; const c = cripta.baus.find(b => !b.aberto), it = jogo.chao.find(q => q.item && naCripta(q)), alvo = it || c || jogo.monstros.find(q => q.vida > 0 && naCripta(q)) || cripta.saida, raio_ = it ? 24 : c ? 48 : 26; if (dist(alvo, h) < raio_ + 2 && !alvo.b) { if (it) { h.mochila.length > 14 && h.mochila.shift(); apanhar(h, it); apanhados++; } else if (c) abrirBau(c); else { log.push([cripta.piso, Math.round(i * dt), h.nivel, h.pocoes, h.vida | 0]); descer(h, cripta.piso + 1); } } else if (!h.destino) { irPara(alvo); if (!h.destino) return { preso: true, log }; } andarParaDestino(h, dt); if (Math.random() < 0.02) for (const s in h.equip) { const x = h.mochila.filter(q => q.slot === s).sort((a, b) => b.valor - a.valor)[0]; if (x && (!h.equip[s] || x.valor > h.equip[s].valor)) equipar(h, x); } } jogo.passo(dt); } return { log, piso: cripta.piso, nivel: h.nivel, apanhados, segundos: Math.round(i * dt), vivo: naCripta(h), dinheiro: Math.round(h.dinheiro) }; });
		certo(!r.preso, 'um caminho ficou fechado: ' + JSON.stringify(r)); certo(r.log.length >= 1 && r.apanhados > 0, 'não passou do primeiro piso: ' + JSON.stringify(r)); await p.evaluate(() => { if (naCripta(jogo.corpo)) sairDaCripta(jogo.corpo); }); certo(await p.evaluate(() => edificioEm(jogo.corpo) === 'capela' || edificioEm(jogo.corpo) === 'clinica'), 'não voltou à vila'); return r;
	},
	async dias(p) { // três dias sem ninguém possuído: a vila tem de viver sozinha
		await p.click('#livre'); const r = await p.evaluate(() => { const visto = {}; for (let i = 0; i < 3 * 24 * 60 * 5; i++) { jogo.passo(0.2); if (i % 50 === 0) for (const h of jogo.gente) { (visto[h.id] = visto[h.id] || new Set()).add(h.atividade); if (!Number.isFinite(h.x + h.y + h.energia + h.dinheiro + h.fama)) throw new Error('NaN em ' + h.id); if (solidoEm(h.x, h.y)) throw new Error(h.id + ' dentro de uma parede'); } } return { esgotados: jogo.gente.filter(h => h.energia < 3 || h.comida < 3).map(h => h.id), feitas: Object.fromEntries(Object.entries(visto).map(([k, v]) => [k, [...v].join(' ')])), noticias: noticias.map(n => n.t) }; });
		certo(!r.esgotados.length, 'gente esgotada: ' + r.esgotados); certo(Object.values(r.feitas).every(v => v.includes('dormir') && v.includes('comer')), 'alguém não come ou não dorme'); certo(Object.values(r.feitas).some(v => v.includes('cantar')) && Object.values(r.feitas).some(v => v.includes('treinar')), 'ninguém persegue o seu sonho'); return r;
	},
	async gravar(p) {
		await p.click('#vida-tiago'); await p.evaluate(() => { const h = jogo.corpo; h.dinheiro = 777; h.nivel = 3; h.mochila.push(gerarItem(3, 2)); comprarLoja(h, 'loja1', 'armas'); descer(h, 1); guardar(); }); await p.reload(); await p.waitForFunction(() => typeof vila !== 'undefined'); await p.click('#continuar');
		const r = await p.evaluate(() => { const h = jogo.corpo; return { id: h.id, d: Math.round(h.dinheiro), n: h.nivel, m: h.mochila.length, l: lojas.loja1.dono, prof: h.d.profissao, modo: jogo.modo, fora: !naCripta(h) }; }); certo(r.id === 'tiago' && r.d === 597 && r.n === 3 && r.m === 1 && r.l === 'tiago' && r.modo === 'controlar' && r.fora, 'gravação: ' + JSON.stringify(r)); return r;
	},
};
(async () => {
	const quais = process.argv.slice(2).filter(q => TESTES[q]), lista = quais.length ? quais : Object.keys(TESTES), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let falhas = 0;
	const correr = async n => { const c = await b.newContext({ viewport: { width: 960, height: 560 } }), p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); const t = Date.now(); try { await p.goto(URL_ + '?q=media'); await p.waitForFunction(() => typeof vila !== 'undefined'); const r = await TESTES[n](p); certo(!erros.length, erros.join(' | ')); console.log(`ok     ${n} (${((Date.now() - t) / 1000).toFixed(1)} s)`, r ? JSON.stringify(r).slice(0, 900) : ''); } catch (e) { falhas++; console.log(`FALHOU ${n}:`, e.message.slice(0, 900), erros.join(' | ').slice(0, 400)); } await c.close(); };
	const fila = [...lista]; await Promise.all([0, 1, 2].map(async () => { while (fila.length) await correr(fila.shift()); })); await b.close(); process.exit(falhas ? 1 : 0);
})();
