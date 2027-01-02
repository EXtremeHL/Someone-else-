"use strict";
// ===== Música: temas calmos, escritos aqui e tocados por instrumentos sintetizados =====
// Cada tema: batidas por minuto, tempos por compasso, acompanhamento, instrumentos da melodia e duas partes (a, b).
// Um compasso é "acorde: nota/duração ...", em tempos; "-" é silêncio.
const TEMAS = {
	manha: { bpm: 78, tempos: 4, ac: 'dedilhado', mel: ['flauta', 'piano'],
		a: ['G: B4/1.5 D5/.5 G5/2', 'Em7: F#5/1 E5/1 D5/2', 'C: C5/1.5 D5/.5 E5/1 G5/1', 'D: A5/1 F#5/1 D5/2', 'G: B4/1.5 D5/.5 G5/2', 'Em7: B5/1 A5/.5 G5/.5 E5/2', 'Am7 D: C5/1 E5/1 D5/1 F#5/1', 'G: G5/3 -/1'],
		b: ['C: E5/1 G5/1 E5/1 C5/1', 'Bm7: D5/1.5 F#5/.5 D5/2', 'Am7: C5/1 E5/1 A5/1 G5/1', 'G: D5/3 -/1', 'C: E5/1 G5/1 C6/1 B5/1', 'G: B5/1 A5/.5 G5/.5 D5/2', 'Am7: E5/1 C5/1 A4/1 C5/1', 'D: D5/1 F#5/1 A5/2'] },
	passeio: { bpm: 86, tempos: 4, ac: 'dedilhado', mel: ['piano', 'flauta'],
		a: ['D: F#5/1 A5/1 F#5/1 D5/1', 'A/C#: E5/1.5 C#5/.5 A4/2', 'Bm7: D5/1 F#5/1 B5/1 A5/1', 'Gmaj7: G5/1 F#5/1 D5/2', 'D: F#5/1 A5/1 D6/1 A5/1', 'Em7: G5/1 B5/1 G5/1 E5/1', 'A7: E5/1 G5/1 F#5/.5 E5/.5 C#5/1', 'D: D5/3 -/1'],
		b: ['G: B5/1.5 A5/.5 G5/2', 'D/F#: A5/1.5 G5/.5 F#5/2', 'Em7: G5/1 E5/1 B4/1 E5/1', 'A7: C#5/1 E5/1 A5/2', 'G: B5/1 D6/1 B5/1 G5/1', 'D/F#: A5/2 F#5/1 D5/1', 'Em7: E5/1 G5/1 B5/1 G5/1', 'A7: A5/1 G5/1 E5/2'] },
	valsa: { bpm: 96, tempos: 3, ac: 'valsa', mel: ['flauta', 'caixa'],
		a: ['C: E5/2 G5/1', 'G/B: D5/2 G5/1', 'Am: C5/2 E5/1', 'Em: B4/3', 'F: A4/1 C5/1 F5/1', 'C: E5/2 C5/1', 'Dm7: D5/1 F5/1 A5/1', 'G7: G5/3', 'C: E5/2 G5/1', 'G/B: D5/2 B4/1', 'Am: C5/1 E5/1 A5/1', 'Em: G5/2 E5/1', 'F: F5/1 A5/1 C6/1', 'G7: B5/2 G5/1', 'C: C6/3', 'C: -/3'],
		b: ['Am: A5/2 E5/1', 'Em: G5/2 E5/1', 'F: F5/1 E5/.5 F5/.5 A5/1', 'C: G5/3', 'Am: E5/1 A5/1 C6/1', 'Em: B5/2 G5/1', 'Dm7: A5/1 F5/1 D5/1', 'G7: G5/2 F5/1'] },
	cafe: { bpm: 100, tempos: 4, ac: 'bossa', mel: ['piano', 'flauta'],
		a: ['Cmaj7: E5/1 G5/.5 E5/.5 B4/2', 'A7: C#5/1 E5/1 G5/1 E5/1', 'Dm7: F5/1.5 E5/.5 D5/2', 'G7: B4/1 D5/1 F5/1 D5/1', 'Em7: E5/1.5 D5/.5 B4/2', 'A7: C#5/1 E5/1 A5/1 G5/1', 'Dm7 G7: F5/1 A5/1 G5/1 B4/1', 'C6: C5/3 -/1'],
		b: ['Fmaj7: A5/1.5 G5/.5 F5/1 C5/1', 'Em7: G5/1.5 E5/.5 D5/2', 'Dm7: F5/1 D5/1 A4/1 C5/1', 'Cmaj7: E5/3 -/1', 'Fmaj7: A5/1 C6/1 A5/1 F5/1', 'Em7: G5/1 B5/1 G5/1 E5/1', 'Dm7: F5/1 A5/1 F5/1 D5/1', 'G7: G5/2 B4/2'] },
	noite: { bpm: 64, tempos: 4, ac: 'acordes', mel: ['caixa', 'piano'],
		a: ['Fmaj7: C5/2 A4/1 C5/1', 'Am7: E5/3 -/1', 'Dm7: F5/1 E5/1 D5/1 A4/1', 'Bbmaj7: D5/3 -/1', 'Gm7: Bb4/1 D5/1 F5/1 D5/1', 'C7: E5/2 C5/2', 'Fmaj7: A4/3 -/1', 'C7: -/4'],
		b: ['Bbmaj7: D5/1 F5/1 A5/2', 'Am7: G5/1 E5/1 C5/2', 'Gm7: D5/1 F5/1 G5/1 F5/1', 'Fmaj7: A5/3 -/1', 'Bbmaj7: F5/1.5 D5/.5 Bb4/2', 'Am7: C5/1 E5/1 A4/2', 'Gm7: Bb4/1 D5/1 G5/1 F5/1', 'C7: C5/3 -/1'] },
	embalar: { bpm: 82, tempos: 3, ac: 'valsa', mel: ['caixa', 'piano'],
		a: ['F: A4/2 C5/1', 'Bb: D5/2 Bb4/1', 'C7: C5/1 E5/1 G5/1', 'F: F5/3', 'Dm: F5/2 A5/1', 'Gm: G5/2 D5/1', 'C7: E5/1 D5/1 C5/1', 'F: A4/3'],
		b: ['Bb: D5/1 F5/1 Bb5/1', 'F: A5/2 F5/1', 'Gm: G5/1 Bb5/1 G5/1', 'C7: E5/3', 'Bb: F5/1 D5/1 Bb4/1', 'F: C5/2 A4/1', 'C7: Bb4/1 C5/1 E5/1', 'F: F5/3'] },
	cave: { bpm: 72, tempos: 3, ac: 'valsa', mel: ['caixa', 'caixa'],
		a: ['Am: A4/1 C5/1 E5/1', 'F: F5/2 C5/1', 'C: E5/1 G5/1 E5/1', 'E7: E5/1 D5/1 B4/1', 'Am: C5/1 E5/1 A5/1', 'Dm: F5/2 D5/1', 'E7: E5/1 G#4/1 B4/1', 'Am: A4/3'],
		b: ['F: A4/1 C5/1 F5/1', 'C: E5/3', 'Dm: D5/1 F5/1 A5/1', 'Am: E5/3', 'F: F5/1 C5/1 A4/1', 'C: G4/1 C5/1 E5/1', 'E7: D5/1 B4/1 G#4/1', 'Am: A4/3'] },
};
const MEIOS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, TIPOS_AC = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9] };
const classe = s => (MEIOS[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? 11 : 0)) % 12, alturaDe = s => { const m = /^([A-G][#b]?)(\d)$/.exec(s); return classe(m[1]) + 12 * (+m[2] + 1); };
function acordeDe(s) { const m = /^([A-G][#b]?)(m7|maj7|m|7|6)?(?:\/([A-G][#b]?))?$/.exec(s), raiz = classe(m[1]); return { classes: TIPOS_AC[m[2] || ''].map(i => (raiz + i) % 12), b: classe(m[3] || m[1]) }; }
// notas do acorde na zona média da viola, da mais grave para a mais aguda; o baixo fica uma oitava e meia abaixo
function abrirAcorde(s) { const a = acordeDe(s); a.notas = a.classes.map(c => 52 + (c - 52 % 12 + 12) % 12).sort((x, y) => x - y); a.baixo = 40 + (a.b - 40 % 12 + 12) % 12; return a; }

// Um tema inteiro, já arranjado: lista de { t, q (instrumento), n, d, v } por ordem de tempo
function arranjar(nome, volta = 0) {
	const T_ = TEMAS[nome], seg = 60 / T_.bpm, N = T_.tempos, ev = [], h = () => (Math.random() - 0.5) * 0.02, por = (t, q, n, d, v) => ev.push({ t: Math.max(0, t * seg + h()), q, n, d: d * seg, v: v * (0.9 + Math.random() * 0.2) });
	const partes = [[T_.a.slice(0, 2), ''], [T_.a, T_.mel[volta % 2]], [T_.b, T_.mel[(volta + 1) % 2]], [T_.a, T_.mel[volta % 2]]]; let t = 0, bal = T_.ac === 'bossa' ? 0.08 : 0.03;
	partes.forEach(([compassos, mel], k) => compassos.forEach((txt, c) => {
		const [cab, corpo] = txt.split(': '), acs = cab.split(' ').map(abrirAcorde), parte = N / acs.length, fecho = k === 3 && c === compassos.length - 1;
		if (fecho) { const a = acs[0]; por(t, 'baixo', a.baixo, N, 0.5); a.notas.forEach((n, i) => por(t + i * 0.07, 'viola', n, N, 0.4)); por(t + 0.3, 'viola', a.notas[0] + 12, N, 0.35); }
		else acs.forEach((a, i) => {
			const o = t + i * parte, x = a.notas, y = [...x, x[0] + 12, x[1] + 12];
			if (T_.ac === 'dedilhado') { por(o, 'baixo', a.baixo, parte * 0.9, 0.5); if (parte > 2) por(o + 2, 'baixo', a.baixo + 7 > 52 ? a.baixo : a.baixo + (a.classes[2] - a.b + 12) % 12, 1.8, 0.32); const d = [0, 2, 1, 3, 2, 4, 3, 2]; for (let j = 0; j < parte * 2; j++) por(o + j / 2 + (j % 2 ? bal : 0), 'viola', y[Math.min(d[j % 8], y.length - 1)], 1.4, j % 4 ? 0.3 : 0.4); }
			if (T_.ac === 'valsa') { por(o, 'baixo', a.baixo, 2, 0.5); for (const j of [1, 2]) x.slice(-3).forEach((n, m) => por(o + j + m * 0.025, 'viola', n, 0.9, j === 1 ? 0.27 : 0.22)); }
			if (T_.ac === 'bossa') { por(o, 'baixo', a.baixo, 1.4, 0.5); por(o + 1.5 + bal, 'baixo', a.baixo, 0.5, 0.26); for (const j of parte > 2 ? [0, 1.5, 2.5, 3.5] : [0, 1.5]) x.forEach(n => por(o + j + (j % 1 ? bal : 0), 'viola', n, 0.8, j ? 0.2 : 0.26)); if (parte > 2) por(o + 2, 'baixo', a.baixo + (a.classes[2] - a.b + 12) % 12, 1.6, 0.42); }
			if (T_.ac === 'acordes') { por(o, 'baixo', a.baixo, parte, 0.45); x.forEach((n, m) => por(o + m * 0.04, 'eletrico', n, parte, 0.3)); por(o + 2.5, 'eletrico', x[x.length - 1], 1.5, 0.2); por(o + 3, 'eletrico', x[1], 1, 0.18); }
			if (k === 2) x.slice(0, 3).forEach(n => por(o, 'cordas', n, parte, 0.3));
		});
		if (mel) { let u = t; corpo.split(' ').forEach((s, i) => { const [n, d] = s.split('/'); if (n !== '-') por(u + (u % 1 ? bal : 0), mel, alturaDe(n) + (mel === 'caixa' ? 12 : 0), +d, i ? 0.5 : 0.58); u += +d; }); }
		t += N;
	}));
	return { ev: ev.sort((a, b) => a.t - b.t), dura: t * seg + 1.5 };
}

// --- Instrumentos: cada nota é calculada uma vez e guardada
const amostras = new Map();
function amostra(q, n) {
	const chave = q + n; if (amostras.has(chave)) return amostras.get(chave); const c = audio.ctx, sr = c.sampleRate, f = midi(n), dur = { viola: 2, baixo: 1.8, caixa: 2.2, piano: 2.8, eletrico: 3.2 }[q], b = c.createBuffer(1, Math.floor(sr * dur), sr), x = b.getChannelData(0); let passo = 1;
	if (q === 'viola') { // corda dedilhada: um sopro de ruído a dar voltas num anel que o amacia
		const N = Math.round(sr / f + 0.5), anel = new Float32Array(N); let p = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { p += ((k ? anel[i] : Math.random() * 2 - 1) - p) * 0.32; anel[i] = p; } let m = 0; for (const v of anel) m += v / N; for (let i = 0; i < N; i++) anel[i] -= m;
		const perde = Math.pow(0.001, 1 / (f * 2.4)); for (let i = 0, j = 0; i < x.length; i++) { const k = j + 1 === N ? 0 : j + 1; x[i] = anel[j]; anel[j] = (anel[j] + anel[k]) * 0.5 * perde; j = k; } passo = f * (N - 0.5) / sr;
	} else for (const [r, v, tempo] of { baixo: [[1, 1, 0.7], [2, 0.32, 0.4], [3, 0.1, 0.2]], caixa: [[1, 1, 0.75], [2.01, 0.12, 0.5], [4.03, 0.22, 0.2], [9.1, 0.05, 0.06]], piano: [[1, 1, 1], [2.002, 0.42, 0.7], [3.005, 0.17, 0.45], [4.01, 0.09, 0.3], [5.02, 0.04, 0.2]], eletrico: [[1, 1, 1.3], [2, 0.16, 0.7], [3, 0.07, 0.4], [14, 0.02, 0.08]] }[q]) {
		if (f * r > sr * 0.4) continue; const w = 6.28318 * f * r / sr, k = Math.exp(-1 / (sr * tempo * Math.min(1.5, Math.pow(260 / f, 0.35)))), c1 = 2 * k * Math.cos(w), c2 = k * k; let y1 = v * Math.sin(w), y2 = 0; for (let i = 1; i < x.length; i++) { x[i] += y1; const y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; } // ressoador: barato e afinado
	}
	let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); const at = sr * ({ piano: 0.007, eletrico: 0.012, baixo: 0.01 }[q] || 0.002), fim = sr * 0.12; for (let i = 0; i < x.length; i++) x[i] *= Math.min(1, i / at, (x.length - i) / fim) / m;
	const r = { b, passo }; amostras.set(chave, r); return r;
}
const VOLUME = { viola: 0.3, baixo: 0.34, caixa: 0.13, piano: 0.26, eletrico: 0.2, flauta: 0.13, cordas: 0.05 };
function tocar({ q, n, d, v }, t, destino) {
	const c = audio.ctx, g = c.createGain(), vol = VOLUME[q] * v; g.connect(destino);
	if (q === 'flauta' || q === 'cordas') { // sons sustidos
		const mole = q === 'cordas', at = mole ? 0.7 : 0.07, sai = mole ? 1 : 0.16, f = c.createBiquadFilter(); f.frequency.value = mole ? 900 : 1900; f.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(at, d * 0.5)); g.gain.setValueAtTime(vol, t + d * 0.9); g.gain.linearRampToValueAtTime(0, t + d * 0.9 + sai);
		const fim = t + d * 0.9 + sai + 0.05, vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = mole ? 3.1 : 4.7; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(mole ? 2 : 9, t + 0.5); vib.connect(vg); vib.start(t); vib.stop(fim);
		for (const [tipo, des] of mole ? [['sawtooth', -5], ['sawtooth', 6]] : [['triangle', 0], ['sine', 3]]) { const o = c.createOscillator(); o.type = tipo; o.frequency.value = midi(n); o.detune.value = des; vg.connect(o.detune); o.connect(f); o.start(t); o.stop(fim); } return;
	}
	const a = amostra(q, n), s = c.createBufferSource(), larga = t + d + (q === 'caixa' || q === 'viola' ? 0.9 : 0.25); s.buffer = a.b; s.playbackRate.value = a.passo; s.connect(g); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, larga, 0.16); s.start(t); s.stop(Math.min(larga + 0.9, t + a.b.duration / a.passo));
}

// --- Quem escolhe o que se ouve
const musica = { tema: '', saida: null, ev: [], i: 0, t0: 0, fim: 0, volta: 0, sitio: '', desde: 0 };
function mesaDaMusica() {
	if (audio.musica) return audio.musica; const c = audio.ctx, m = audio.musica = c.createGain(), quente = c.createBiquadFilter(), sala = c.createConvolver(), molhado = c.createGain(); m.gain.value = 0.8; quente.frequency.value = 5200; quente.Q.value = 0.3; molhado.gain.value = 0.5;
	const n = Math.floor(c.sampleRate * 1.9), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const x = b.getChannelData(k); let p = 0; for (let i = 0; i < n; i++) { p += (Math.random() * 2 - 1 - p) * 0.35; x[i] = p * Math.pow(1 - i / n, 3.2); } } sala.buffer = b;
	m.connect(quente); quente.connect(audio.saida); quente.connect(sala); sala.connect(molhado); molhado.connect(audio.saida); return m;
}
// sítio → temas possíveis; '' é silêncio (no palco e no braço de ferro o som é outro)
function temasDoSitio() {
	const h = jogo.corpo; if (concerto || jogo.prova) return ['silencio', []]; if (h && naCripta(h)) return ['cave', ['cave']]; if (['cafe', 'taberna', 'padaria'].includes(jogo.interior)) return ['cafe', ['cafe', 'valsa']];
	return ['vila', entre(jogo.hora, 6, 12) ? ['manha', 'passeio'] : entre(jogo.hora, 12, 19) ? ['passeio', 'valsa', 'manha'] : ['noite', 'embalar']];
}
function calarMusica() { const s = musica.saida; if (s) { const t = audio.ctx.currentTime; s.gain.setTargetAtTime(0, t, 0.5); setTimeout(() => s.disconnect(), 4000); } musica.saida = null; musica.tema = ''; musica.ev = []; musica.i = 0; }
function passoMusica() {
	const c = audio.ctx; if (!c || c.state !== 'running') return; if (audio.mudo || audio.semMusica) { if (musica.saida) calarMusica(); return; }
	const agora = c.currentTime, [sitio, temas] = temasDoSitio(), m = musica;
	if (sitio !== m.sitio) { if (!m.desde) m.desde = agora; if (agora - m.desde > (sitio === 'silencio' ? 0 : 1.5)) { m.sitio = sitio; m.desde = 0; calarMusica(); m.fim = agora + 0.9; } } else m.desde = 0; // entrar e sair a correr não troca a música
	if (!m.saida) { if (!temas.length || agora < m.fim || sitio !== m.sitio) return; const livres = temas.filter(x => x !== m.ultimo); m.tema = m.ultimo = escolher(livres.length ? livres : temas); const a = arranjar(m.tema, m.volta++); m.ev = a.ev; m.i = 0; m.t0 = agora + 0.3; m.dura = a.dura; m.saida = c.createGain(); m.saida.connect(mesaDaMusica()); }
	if (m.i < m.ev.length && m.t0 + m.ev[m.i].t < agora - 0.25) m.t0 = agora + 0.1 - m.ev[m.i].t; // o separador esteve escondido: retoma onde ia
	for (let k = 0; k < 12 && m.i < m.ev.length && m.t0 + m.ev[m.i].t < agora + 0.7; k++) { const e = m.ev[m.i++]; tocar(e, Math.max(agora, m.t0 + e.t), m.saida); }
	if (m.i >= m.ev.length && agora > m.t0 + m.dura) { const s = m.saida; setTimeout(() => s.disconnect(), 4000); m.saida = null; m.fim = agora + acaso(4, 9); } // um respiro entre temas
}
// o botão do som dá a volta: tudo, só os sons, nada
function mudarSom() {
	ligarSom(); if (audio.mudo) { audio.semMusica = false; mudarMudo(); } else if (!audio.semMusica) audio.semMusica = true; else mudarMudo();
	try { localStorage.setItem('vila-sem-musica', audio.semMusica ? '1' : '0'); } catch (e) { /* sem armazenamento */ }
	avisar(audio.mudo ? 'Silêncio' : audio.semMusica ? 'Sem música, só os sons da vila' : 'Com música');
}
try { audio.semMusica = localStorage.getItem('vila-sem-musica') === '1'; } catch (e) { /* sem armazenamento */ }
