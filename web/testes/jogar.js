// Joga a vila num browser a sério e confirma que cada vida funciona.
//   node testes/jogar.js            corre tudo
//   node testes/jogar.js amor loja  corre só esses
// Precisa do Playwright. As partes são independentes e correm ao mesmo tempo.
const { chromium } = require('playwright'), path = require('path');
const URL_ = process.env.URLJ || 'file://' + path.resolve(__dirname, '../index.html');
const certo = (c, m) => { if (!c) throw new Error(m); };

const nascer = p => p.click('#criar nav .forte');
// cria a personagem e entra logo na cabeça de alguém, no meio da praça
async function ser(p, id) { await nascer(p); await p.evaluate(id => { const h = pessoa(id), [x, y] = celulaLivre({ x: 33 * T, y: 23.6 * T }); h.parar(); h.x = x * T + 16; h.y = y * T + 16; h.energia = Math.max(h.energia, 70); h.comida = Math.max(h.comida, 65); jogo.eu.poder = true; jogo.possuir(h); jogo.eu.x = 5.5 * T; jogo.eu.y = 11.5 * T; mudarDeSitio(); }, id); }

const TESTES = {
	async criar(p) { // do ecrã inicial ao poder, só com o que um jogador tem à mão
		await p.fill('#n-nome', 'Zeferino'); await p.click('.campo button:text-is("Homem")'); await p.click('.campo button:text-is("Barba")'); await p.click('.campo button:text-is("Fedora")'); await p.fill('#n-idade', '41'); await nascer(p);
		const a = await p.evaluate(() => { const h = jogo.eu; return { n: h.nome, id: h.d.idade, prof: h.d.profissao, meu: jogo.corpo === h, cama: pontos.some(q => q.dono === 'eu'), asp: h.d.aspeto, barra: document.getElementById('largar-sair').hidden }; });
		certo(a.n === 'Zeferino' && a.id === 41 && a.prof === 'sem profissão' && a.meu && a.cama && a.asp.barba && a.asp.chapeu === 'fedora' && a.barra, 'criação: ' + JSON.stringify(a));
		// alguém ao lado: sem poder ainda não há botão nem tecla
		const chamar = () => p.evaluate(() => { const h = jogo.eu, o = pessoa('marta'); o.parar(); o.x = h.x + 26; o.y = h.y; o.pausa = 60; }); await chamar(); await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'pessoa'); await p.keyboard.press('KeyP');
		certo(await p.isHidden('#poder') && await p.evaluate(() => !jogo.possesso), 'o poder não podia funcionar antes da primeira conversa');
		await p.keyboard.press('KeyE'); certo(!await p.locator('#opcoes .poder').count(), 'a opção apareceu cedo demais'); await p.click('#opcoes button:has-text("Conversar")'); await p.click('#opcoes .poder');
		const b = await p.evaluate(() => { const e = jogo.eu, antes = e.energia; for (let i = 0; i < 600; i++) jogo.passo(0.1); return { corpo: jogo.corpo.id, transe: e.transe, igual: e.energia === antes, objetivo: e.objetivo, janela: jogo.janela }; }); certo(b.corpo === 'marta' && b.transe && b.igual && b.objetivo >= 1 && !b.janela, 'posse: ' + JSON.stringify(b));
		await p.click('#sair2'); certo(await p.evaluate(() => jogo.corpo === jogo.eu && !pessoa('marta').controlado), 'não voltou ao corpo');
		// de longe não há poder; de perto o botão aparece e funciona
		await p.evaluate(() => { for (const o of jogo.gente) if (o !== jogo.eu && dist(o, jogo.eu) < 90) { o.parar(); o.x = 5 * T; o.y = 11 * T; } atualizar(); }); certo(await p.isHidden('#poder'), 'o poder chegou longe demais');
		await chamar(); await p.click('#poder'); certo(await p.evaluate(() => jogo.corpo.id === 'marta'), 'o botão do poder não funcionou'); await p.keyboard.press('Escape'); certo(await p.evaluate(() => jogo.corpo === jogo.eu), 'Esc não trouxe de volta');
		// um recado, do pedido à entrega
		await chamar(); await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'pessoa'); await p.evaluate(() => abrirDialogo(pessoa('marta'))); await p.click('#opcoes button:has-text("Precisas")'); const d0 = await p.evaluate(() => jogo.eu.dinheiro); await p.evaluate(() => { fecharJanela(); const o = pessoa(jogo.eu.recado.para); o.x = jogo.eu.x; o.y = jogo.eu.y + 24; o.parar(); abrirDialogo(o); }); await p.click('#opcoes button:has-text("Entregar")');
		certo(await p.evaluate(d => jogo.eu.recados === 1 && !jogo.eu.recado && jogo.eu.dinheiro >= d + 12, d0), 'o recado não foi pago'); await p.evaluate(() => fecharJanela());
		// um biscate paga, e tudo isto sobrevive a fechar o jogo
		const g = await p.evaluate(() => { const h = jogo.eu, w = pontos.find(q => q.tipo === 'trabalho' && !q.ocupante), d = h.dinheiro; h.usar(w); for (let i = 0; i < 1200; i++) jogo.passo(0.1); const r = { ganho: Math.round(h.dinheiro - d), que: h.descricao() }; h.parar(); guardar(); return r; }); certo(g.ganho >= 13 && g.que.includes('biscate'), 'biscate: ' + JSON.stringify(g));
		await p.reload(); await p.waitForFunction(() => typeof vila !== 'undefined'); await p.click('#continuar'); const v = await p.evaluate(() => ({ n: jogo.eu.nome, p: jogo.eu.poder, r: jogo.eu.recados, meu: jogo.corpo === jogo.eu, barba: jogo.eu.d.aspeto.barba })); certo(v.n === 'Zeferino' && v.p && v.r === 1 && v.meu && v.barba, 'gravação: ' + JSON.stringify(v)); return { ...b, ...g };
	},
	async andar(p) {
		await nascer(p); await p.waitForFunction(() => cam.d < 23 && Math.abs(cam.x - jogo.corpo.x) < 9);
		const a = await p.evaluate(() => ({ x: jogo.corpo.x, y: jogo.corpo.y }));
		const alvo = await p.evaluate(() => paraEcra(jogo.corpo.x + 60, jogo.corpo.y - 40)); await p.mouse.move(alvo.x, alvo.y); await p.mouse.down(); await p.mouse.up();
		await p.waitForFunction(a => Math.hypot(jogo.corpo.x - a.x - 60, jogo.corpo.y - a.y + 40) < 14, a, { timeout: 20000 });
		const b = await p.evaluate(() => ({ x: jogo.corpo.x, y: jogo.corpo.y })); await p.keyboard.down('KeyS'); await p.waitForFunction(b => jogo.corpo.x > b.x + 10 && jogo.corpo.y > b.y + 10, b, { timeout: 15000 }); await p.keyboard.up('KeyS');
		await p.keyboard.press('KeyI'); certo(await p.isVisible('#j-mochila'), 'a mochila não abriu'); await p.keyboard.press('Escape'); certo(await p.isHidden('#j-mochila'), 'a mochila não fechou');
		await p.keyboard.press('KeyC'); certo(await p.isVisible('#j-vida'), 'a ficha não abriu'); await p.keyboard.press('Escape');
	},
	async arranque(p) { // um casal junto logo ao abrir: já impediu o jogo de começar
		const n = await p.evaluate(() => { let n = 0; const c = coracoes, r = Math.random; coracoes = (...a) => { n++; c(...a); }; const b = pessoa('beatriz'), u = pessoa('rui'); Math.random = () => 0; b.namoriscar([u], 0.01); Math.random = r; coracoes = c; return n; }); certo(n === 1, 'o casal não se encontrou');
		for (let i = 0; i < 6; i++) { await p.reload(); await p.waitForFunction(() => typeof vila !== 'undefined', null, { timeout: 15000 }); } certo(await p.evaluate(() => jogo.tempo > 17), 'a vila não viveu antes de abrir');
	},
	async imagem(p) { // mudar de resolução ou de tamanho nunca pode deixar um quadro preto
		await ser(p, 'tiago'); await p.waitForFunction(() => cam.d < 23);
		const r = await p.evaluate(() => new Promise(fim => { const g = render.getContext(), px = new Uint8Array(4), luz = []; let i = 0; const ver = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); let s = 0; for (let k = 1; k < 8; k++) { g.readPixels(tela.width * k / 8 | 0, tela.height * k / 8 | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); s += px[0] + px[1] + px[2]; } luz.push(s); if (++i > 8) return fim({ luz, largura: tela.width }); if (i === 2 || i === 4) lento = 9; if (i === 6) dispatchEvent(new Event('resize')); requestAnimationFrame(ver); }; requestAnimationFrame(ver); }));
		certo(r.luz.every(s => s > 60), 'quadro preto: ' + JSON.stringify(r)); certo(r.largura < 960, 'a resolução não baixou'); return r;
	},
	async cozy(p) { // sem barras de vida nem combate: só cansaço e fome, e quem chega ao fim das forças acorda na clínica
		await nascer(p); const a = await p.evaluate(() => { atualizar(); const v = s => { const e = document.querySelector(s); return !!e && e.offsetWidth > 0; }; return { botoes: document.querySelectorAll('#linha button').length, energia: v('#energia2'), comida: v('#comida2'), cha: v('#pocao') }; }); certo(a.botoes === 3 && a.energia && a.comida && a.cha, 'o painel está errado: ' + JSON.stringify(a));
		const r = await p.evaluate(() => {
			const h = jogo.eu, r = {}; h.comida = 60; h.energia = 80; h.necessidades(1); r.cansaco = 80 - h.energia; h.comida = 5; h.energia = 80; h.necessidades(1); r.comFome = 80 - h.energia;
			h.dinheiro = 50; h.energia = 40; beberCha(h); r.cha = h.energia - 40; h.energia = 0.0001; h.parar(); jogo.passo(0.1); r.sitio = edificioEm(h); r.acorda = h.energia; r.dinheiro = h.dinheiro; return r;
		}); certo(r.comFome > r.cansaco && r.cha === 35 && r.sitio === 'clinica' && r.acorda >= 30 && r.dinheiro === 50, JSON.stringify(r));
		// uma noite inteira ao pé das campas: a única gente que se mexe é a da vila
		const n = await p.evaluate(() => { const h = jogo.eu, [x, y] = celulaLivre({ x: 73 * T, y: 33 * T }); h.x = x * T + 16; h.y = y * T + 16; jogo.tempo = 22; const gente = jogo.gente.length; let min = 100; for (let i = 0; i < 4200; i++) { h.energia = h.comida = 90; jogo.passo(0.1); min = Math.min(min, h.energia); } desenharCena(0.016, performance.now()); return { gente: jogo.gente.length === gente, bonecos: [...bonecos.keys()].every(o => jogo.gente.includes(o)), min, sitio: dist(h, { x: x * T + 16, y: y * T + 16 }), hora: jogo.hora }; });
		certo(n.gente && n.bonecos && n.min > 89 && n.sitio < 1 && n.hora > 4, 'a noite não foi sossegada: ' + JSON.stringify(n)); return { ...r, ...n };
	},
	async musica(p) { // temas bem escritos, começa sozinha, muda com o sítio, cala-se no palco e obedece ao botão
		await nascer(p); const r = await p.evaluate(async () => {
			const maus = [], q = async f => { const t = performance.now(); while (!f() && performance.now() - t < 9000) await new Promise(s => setTimeout(s, 60)); return !!f(); };
			for (const n in TEMAS) { const t = TEMAS[n]; for (const k of ['a', 'b']) t[k].forEach((c, i) => { const s = c.split(': ')[1].split(' ').reduce((x, y) => x + +y.split('/')[1], 0); if (Math.abs(s - t.tempos) > 1e-6) maus.push(n + k + i); }); for (const v of [0, 1]) for (const e of arranjar(n, v).ev) if (!(e.t >= 0 && e.d > 0 && e.v > 0 && e.n > 30 && e.n < 100)) maus.push(n + ' nota'); }
			const r = { maus, estado: audio.ctx && audio.ctx.state }; jogo.tempo = 32; r.rua = await q(() => musica.saida && musica.i > 3) && musica.tema; const ir = id => { const [x, y] = portas[id], h = jogo.eu; h.parar(); h.destino = null; h.x = x * T + 16; h.y = (y - 1) * T + 16; };
			ir('cafe'); r.cafe = await q(() => musica.sitio === 'cafe' && musica.i > 3) && musica.tema; $('som').click(); r.semMusica = await q(() => !musica.saida) && !audio.mudo; $('som').click(); r.nada = audio.mudo; $('som').click(); r.volta = !audio.mudo && !audio.semMusica && await q(() => musica.saida && musica.i > 1);
			concerto = { fim: true }; r.palco = await q(() => musica.sitio === 'silencio' && !musica.saida); concerto = null; return r;
		}); certo(!r.maus.length && r.estado === 'running' && ['manha', 'passeio'].includes(r.rua) && ['cafe', 'valsa'].includes(r.cafe) && r.semMusica && r.nada && r.volta && r.palco, JSON.stringify(r)); return r;
	},
	async interiores(p) { // entra e sai de todos os edifícios: sala própria, rua escondida, caminho livre, porta que leva à rua
		await nascer(p); const r = await p.evaluate(async () => {
			const q = n => new Promise(f => { const g = () => n-- ? requestAnimationFrame(g) : f(); g(); }), maus = [], vistos = {}; jogo.velocidade = 1; const h = jogo.eu; let pior = 0;
			for (const id in EDIFICIOS) {
				const [px, py] = portas[id]; h.parar(); h.destino = null; h.x = px * T + 16; h.y = (py - 1) * T + 16; const t = performance.now(); interior(id); pior = Math.max(pior, performance.now() - t); await q(2); const i = interiores[id], fora = vila3d.children.filter(o => o.visible), m = [];
				if (jogo.interior !== id || fora.length !== 1 || fora[0] !== edificios3d[id].g || !i.g.visible) m.push('a rua não desapareceu'); let pts = 0; i.g.traverse(o => { if (o.geometry) { const a = o.geometry.attributes.position; pts += a.count; for (let k = 0; k < a.array.length; k++) if (!isFinite(a.array[k])) { m.push('peça partida'); break; } } }); if (pts < 6000) m.push('sala vazia: ' + pts); if (!i.luzes.length) m.push('sem luzes');
				for (const [o, b] of bonecos) if (b.raiz.visible && edificioEm(o) !== id) m.push('vê-se gente da rua'); const c = paraEcra(px * T + 16, (py + 1) * T, 0); if (c.x < 0 || c.y < 0 || c.x > L || c.y > A) m.push('a porta ficou fora do ecrã');
				for (const a of pontos.filter(a => a.local === id && a.tipo !== 'carta')) if (!caminho(h, a).length) m.push('não se chega a ' + a.tipo); vistos[i.g.children.length + ':' + pts] = 1;
				clicar(c.x, c.y, false); if (!h.destino) m.push('clicar na porta não fez nada'); else { const d = h.destino; if (edificioEm(d)) m.push('a porta não leva à rua'); h.x = d.x; h.y = d.y; h.destino = null; } await q(2); if (jogo.interior || vila3d.children.some(o => !o.visible)) m.push('a rua não voltou'); if (m.length) maus.push(id + ': ' + [...new Set(m)].join(', '));
			}
			lojas.loja1.dono = 'eu'; const chaves = []; for (const t of ['flores', 'discos', 'armas']) { lojas.loja1.tipo = t; chaves.push(interior('loja1').chave); } return { maus, n: Object.keys(interiores).length, diferentes: Object.keys(vistos).length, chaves, pior: Math.round(pior) };
		}); certo(!r.maus.length && r.n === 21 && r.diferentes === 21 && r.chaves.join() === 'flores,discos,armas', JSON.stringify(r)); return r;
	},
	async loja(p) {
		await ser(p, 'beatriz');
		await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.local === 'loja1' && q.tipo === 'compras'); h.x = w.x; h.y = w.y; h.dinheiro = 300; jogo.tempo = 33; });
		await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'loja'); await p.keyboard.press('KeyE'); await p.click('#l-corpo .forte'); certo(await p.evaluate(() => lojas.loja1.dono === 'beatriz' && jogo.corpo.dinheiro === 120), 'a compra falhou');
		await p.click('text=15 por'); certo(await p.evaluate(() => lojas.loja1.stock === 23), 'a encomenda falhou'); await p.click('.fechar >> visible=true');
		const r = await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.local === 'loja1' && q.tipo === 'trabalho'); h.x = w.x; h.y = w.y; const e = h.usar(w), antes = h.dinheiro; lojas.loja1.itens.push(gerarItem(2, 1)); for (const o of jogo.gente) { o.compras = 0; if (o !== h) o.dinheiro = 90; } for (let i = 0; i < 5400; i++) { h.energia = h.comida = 90; jogo.passo(0.1); } return { e, v: lojas.loja1.vendidos, antes, dinheiro: h.dinheiro, hora: jogo.hora, neg: h.pericias.negocio }; });
		certo(!r.e && r.v >= 4 && r.dinheiro > r.antes, 'a loja não vendeu: ' + JSON.stringify(r)); return r;
	},
	async palco(p) {
		await ser(p, 'leonor'); await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.tipo === 'palco'); jogo.tempo = 21; h.x = w.x; h.y = w.y + 4; mudarDeSitio(); });
		await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'palco'); await p.keyboard.press('KeyE'); await p.waitForFunction(() => concerto);
		// um "tocador" perfeito que carrega nas teclas verdadeiras, e o relógio da canção acelerado à mão
		const r = await p.evaluate(() => { const c = concerto, t = ['KeyA', 'KeyS', 'KeyD', 'KeyF']; const n0 = c.notas.length; for (let i = 0; i < 4000 && !c.fim; i++) { passoConcerto(0.016); for (const n of c.notas) if (!n.feita && Math.abs(n.t - c.t) < 0.012) dispatchEvent(new KeyboardEvent('keydown', { code: t[n.p] })); } return { n0, certas: c.certas, fim: c.fim, fama: c.h.fama, gente: c.gente }; });
		certo(r.fim && r.certas === r.n0 && r.fama > 5 && r.gente > 2, 'concerto: ' + JSON.stringify(r)); await p.click('#c-fim button'); certo(await p.evaluate(() => !concerto && !document.getElementById('hud').hidden && jogo.corpo.concertos === 1), 'não desceu do palco'); return r;
	},
	async arena(p) {
		await ser(p, 'tiago');
		const t = await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.tipo === 'treino'); h.x = w.x; h.y = w.y; h.usar(w); for (let i = 0; i < 1500; i++) jogo.passo(0.1); h.parar(); return nivelPericia(h.pericias.forca); }); certo(t >= 1, 'treinar não deu força');
		await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.tipo === 'ringue'); h.x = w.x; h.y = w.y; h.energia = 90; mudarDeSitio(); }); await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'ringue'); await p.keyboard.press('KeyE'); await p.waitForFunction(() => jogo.prova); certo(await p.isVisible('#prova') && await p.isHidden('#hud'), 'o painel não abriu');
		// joga com a tecla verdadeira, a falhar um aperto em cada cinco; ganha aos dois primeiros, e de braços cruzados perde
		const r = await p.evaluate(() => { const h = jogo.corpo, rs = []; const jogar = (sabe) => { if (!jogo.prova) comecarProva(h); const d0 = h.dinheiro, e0 = h.energia; let i = 0, n = 0, pausa = 0; for (; i < 6000 && jogo.prova; i++) { const u = jogo.prova; if (sabe && !u.fim && u.conta <= 0 && (pausa -= 0.02) <= 0 && Math.abs(agulha(u) - u.zona) < u.larga * 0.7) { if (++n % 5 === 0) u.zona = -u.zona + (u.zona > 0 ? -0.3 : 0.3); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); pausa = 0.25; } jogo.passo(0.02); } rs.push({ s: Math.round(i * 0.02), arena: h.arena, ganho: Math.round(h.dinheiro - d0), energia: Math.round(h.energia), n }); }; jogar(true); h.energia = 90; jogar(true); h.energia = 90; jogar(false); return rs; });
		certo(r[0].arena === 1 && r[0].ganho === 40 && r[1].arena === 2 && r[1].ganho === 70 && r[2].arena === 2 && r[2].ganho === 0 && r.every(x => x.s < 60 && x.energia > 60), 'braço de ferro: ' + JSON.stringify(r)); certo(await p.isHidden('#prova') && await p.isVisible('#hud') && await p.evaluate(() => edificioEm(jogo.corpo) === 'arena' && !solidoEm(jogo.corpo.x, jogo.corpo.y)), 'não saiu da mesa');
		// a campeã sai do balcão para a mesa e volta; desistir fecha tudo
		const h = await p.evaluate(() => { const h = jogo.corpo, hel = pessoa('helena'); h.arena = 4; h.energia = 90; comecarProva(h); const a = [hel.escondida, jogo.prova.nome]; dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); return [...a, hel.escondida, !jogo.prova, h.arena]; }); certo(h.join() === 'true,Helena Prado,false,true,4', 'Helena: ' + h); return r;
	},
	async amor(p) {
		await ser(p, 'gil'); await p.evaluate(() => { const h = jogo.corpo, v = pessoa('valentina'); h.dinheiro = 400; h.pericias.charme = 1300; jogo.tempo = 38; v.parar(); v.x = h.x + 24; v.y = h.y; v.pausa = 9; window.acertar = () => { Math.random = () => 0.3; }; acertar(); });
		await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'pessoa'); await p.keyboard.press('KeyE'); const diz = t => p.click(`#opcoes button:has-text("${t}")`);
		await diz('Fazer um elogio'); await diz('Oferecer flores'); await p.evaluate(() => { jogo.tempo += 0.5; }); await diz('Fazer um elogio'); await diz('Convidar para sair'); await p.waitForFunction(() => !jogo.janela);
		const e = await p.evaluate(() => { const h = jogo.corpo, v = pessoa('valentina'), b = pontos.filter(q => q.local === 'praca' && !q.ocupante)[0]; h.x = b.x; h.y = b.y; const erro = h.usar(b); for (let i = 0; i < 900; i++) jogo.passo(0.1); const r = { erro, amor: amorEntre(h, v), sentada: v.estado === FAZER, feito: v.encontro && v.encontro.feito }; h.parar(); return r; }); certo(e.feito && e.amor >= 50, 'o encontro falhou: ' + JSON.stringify(e));
		await p.evaluate(() => { const h = jogo.corpo; apaixonar(h, pessoa('valentina'), 20); abrirDialogo(pessoa('valentina')); }); await diz('Pedir em namoro'); certo(await p.evaluate(() => jogo.corpo.par === 'valentina'), 'não aceitou'); await diz('Dar um beijo'); await p.evaluate(() => apaixonar(jogo.corpo, pessoa('valentina'), 40)); await p.evaluate(() => mostrarDialogo('')); await diz('Pedir em casamento'); certo(await p.evaluate(() => jogo.corpo.casado), 'não casou'); await p.click('.fechar >> visible=true');
		const s = await p.evaluate(() => { const h = jogo.corpo, v = pessoa('valentina'); v.segue = h; irPara({ x: 25 * T, y: 24 * T }); for (let i = 0; i < 300; i++) { andarParaDestino(h, 0.05); jogo.passo(0.05); } return { k: dist(h, v), seguia: v.segue === h }; }); certo(s.seguia && s.k < 70, 'não acompanhou: ' + JSON.stringify(s)); return { ...e, ...s };
	},
	async catacumbas(p) {
		await ser(p, 'tiago'); await p.evaluate(() => { const h = jogo.corpo, w = pontos.find(q => q.tipo === 'cripta'); h.x = w.x; h.y = w.y + 10; const o = pessoa('helena'); o.parar(); o.segue = h; mudarDeSitio(); }); await p.waitForFunction(() => jogo.alvo && jogo.alvo.tipo === 'descer'); await p.keyboard.press('KeyE'); await p.waitForFunction(() => naCripta(jogo.corpo));
		// um passeante automático: abre todas as arcas, apanha o que vê e desce até passar a arca antiga do terceiro piso
		const r = await p.evaluate(() => { const h = jogo.corpo, dt = 0.05, log = [], v0 = h.dinheiro; let i = 0, apanhados = 0, raras = 0, e = h.energia = 100; while (cripta.piso < 4 && i++ < 40000 && naCripta(h)) { const c = cripta.baus.find(b => !b.aberto), it = jogo.chao.find(q => q.item && naCripta(q)), alvo = it || c || cripta.saida; if (dist(alvo, h) < (it ? 26 : c ? 50 : 28)) { if (it) { if (h.mochila.length > 14) h.mochila.shift(); apanhar(h, it); apanhados++; } else if (c) { raras += !!c.rara; abrirBau(c); } else { log.push([cripta.piso, cripta.baus.length, Math.round(i * dt), h.energia | 0]); descer(h, cripta.piso + 1); } h.destino = null; } else if (!h.destino) { irPara(alvo); if (!h.destino) return { preso: true, log }; } andarParaDestino(h, dt); jogo.passo(dt); } return { log, piso: cripta.piso, apanhados, raras, segundos: Math.round(i * dt), dinheiro: Math.round(h.dinheiro - v0), energia: Math.round(h.energia), helena: pessoa('helena').segue === h && naCripta(pessoa('helena')), limpas: h.mochila.every(x => x.nome && x.valor > 0 && !x.slot) }; });
		certo(!r.preso && r.segundos < 1990, 'um caminho ficou fechado: ' + JSON.stringify(r)); certo(r.piso === 4 && r.log.length === 3 && r.apanhados > 2 && r.raras === 1 && r.energia > 50 && r.helena && r.limpas, 'catacumbas: ' + JSON.stringify(r));
		await p.evaluate(() => { jogo.corpo.energia = 5; descer(jogo.corpo, 5); }); certo(await p.evaluate(() => cripta.piso === 4), 'desceu sem forças'); await p.evaluate(() => sairDaCripta(jogo.corpo)); certo(await p.evaluate(() => edificioEm(jogo.corpo) === 'capela' && edificioEm(pessoa('helena')) === 'capela'), 'não voltou à vila');
		// oferecer uma peça a alguém
		const o = await p.evaluate(() => { const h = jogo.corpo, m = pessoa('joaquim'), a = h.mochila.length, f = m.afinidade[h.id], q = opcoesCom(h, m).find(x => x.texto.includes('antiguidade')); q.faz(); return { menos: a - h.mochila.length, mais: m.afinidade[h.id] - f }; }); certo(o.menos === 1 && o.mais >= 8, 'a prenda falhou: ' + JSON.stringify(o)); return { ...r, ...o };
	},
	async dias(p) { // três dias sem ninguém possuído: a vila tem de viver sozinha
		await nascer(p); const r = await p.evaluate(() => { const visto = {}; for (let i = 0; i < 3 * 24 * 60 * 5; i++) { jogo.passo(0.2); if (i % 50 === 0) for (const h of jogo.gente) { if (h === jogo.eu) continue; (visto[h.id] = visto[h.id] || new Set()).add(h.atividade); if (!Number.isFinite(h.x + h.y + h.energia + h.dinheiro + h.fama)) throw new Error('NaN em ' + h.id); if (solidoEm(h.x, h.y)) throw new Error(h.id + ' dentro de uma parede'); } } return { esgotados: jogo.gente.filter(h => h !== jogo.eu && (h.energia < 3 || h.comida < 3)).map(h => h.id), feitas: Object.fromEntries(Object.entries(visto).map(([k, v]) => [k, [...v].join(' ')])), noticias: noticias.map(n => n.t) }; });
		certo(!r.esgotados.length, 'gente esgotada: ' + r.esgotados); certo(Object.values(r.feitas).every(v => v.includes('dormir') && v.includes('comer')), 'alguém não come ou não dorme'); certo(Object.values(r.feitas).some(v => v.includes('cantar')) && Object.values(r.feitas).some(v => v.includes('treinar')), 'ninguém persegue o seu sonho'); return r;
	},
	async gravar(p) {
		await ser(p, 'tiago'); await p.evaluate(() => { const h = jogo.corpo; h.dinheiro = 777; h.fundo = 3; h.mochila.push(gerarItem(3, 2)); comprarLoja(h, 'loja1', 'armas'); descer(h, 1); guardar(); }); await p.reload(); await p.waitForFunction(() => typeof vila !== 'undefined'); await p.click('#continuar');
		const r = await p.evaluate(() => { const h = jogo.corpo; return { id: h.id, d: Math.round(h.dinheiro), n: h.fundo, m: h.mochila.length, l: lojas.loja1.dono, prof: h.d.profissao, modo: jogo.modo, fora: !naCripta(h) }; }); certo(r.id === 'tiago' && r.d === 597 && r.n === 3 && r.m === 1 && r.l === 'tiago' && r.modo === 'controlar' && r.fora, 'gravação: ' + JSON.stringify(r)); return r;
	},
};
(async () => {
	const quais = process.argv.slice(2).filter(q => TESTES[q]), lista = quais.length ? quais : Object.keys(TESTES), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let falhas = 0;
	const correr = async n => { const c = await b.newContext({ viewport: { width: 960, height: 560 } }), p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); const t = Date.now(); try { await p.goto(URL_ + '?q=media'); await p.waitForFunction(() => typeof vila !== 'undefined'); const r = await TESTES[n](p); certo(!erros.length, erros.join(' | ')); console.log(`ok     ${n} (${((Date.now() - t) / 1000).toFixed(1)} s)`, r ? JSON.stringify(r).slice(0, 900) : ''); } catch (e) { falhas++; console.log(`FALHOU ${n}:`, e.message.slice(0, 900), erros.join(' | ').slice(0, 400)); } await c.close(); };
	const fila = [...lista]; await Promise.all([0, 1, 2].map(async () => { while (fila.length) await correr(fila.shift()); })); await b.close(); process.exit(falhas ? 1 : 0);
})();
