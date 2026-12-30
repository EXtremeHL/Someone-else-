"use strict";
// ===== Som: tudo sintetizado, sem ficheiros =====
const audio = { ctx: null, saida: null, mudo: false, ambiente: null };
try { audio.mudo = localStorage.getItem('vila-mudo') === '1'; } catch (e) { /* sem armazenamento */ }
function ligarSom() {
	if (audio.ctx) { if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {}); return; }
	const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
	const c = audio.ctx = new C(), comp = c.createDynamicsCompressor(); audio.saida = c.createGain(); audio.saida.gain.value = audio.mudo ? 0 : 0.5; audio.saida.connect(comp); comp.connect(c.destination);
	const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; audio.ruido = n;
	const eco = c.createDelay(1), fb = c.createGain(), m = c.createGain(); eco.delayTime.value = 0.23; fb.gain.value = 0.36; m.gain.value = 0.3; eco.connect(fb); fb.connect(eco); eco.connect(m); m.connect(audio.saida); audio.eco = eco;
	// vento e bordão, que mudam entre a vila e as catacumbas
	const v = c.createBufferSource(); v.buffer = n; v.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 0.7; const g = c.createGain(); g.gain.value = 0.018; v.connect(f); f.connect(g); g.connect(audio.saida); v.start();
	const b = c.createGain(); b.gain.value = 0; for (const h of [55, 55.4, 82.5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; const lf = c.createBiquadFilter(); lf.frequency.value = 170; o.connect(lf); lf.connect(b); o.start(); } b.connect(audio.saida); audio.ambiente = { vento: g, filtro: f, bordao: b };
}
function mudarMudo() { ligarSom(); audio.mudo = !audio.mudo; if (audio.saida) audio.saida.gain.setTargetAtTime(audio.mudo ? 0 : 0.5, audio.ctx.currentTime, 0.05); try { localStorage.setItem('vila-mudo', audio.mudo ? '1' : '0'); } catch (e) { /* sem armazenamento */ } }
function ajustarAmbiente(cripta_, noite) { const a = audio.ambiente; if (!a) return; const t = audio.ctx.currentTime; a.bordao.gain.setTargetAtTime(cripta_ ? 0.075 : noite * 0.014, t, 1.2); a.vento.gain.setTargetAtTime(cripta_ ? 0.011 : 0.014 + noite * 0.012, t, 1.2); a.filtro.frequency.setTargetAtTime(cripta_ ? 160 : 340, t, 1.2); }
function nota(freq, dur, { tipo = 'triangle', vol = 0.2, ate = 0, quando = 0, ataque = 0.005, corte = 0, eco = false, vib = 0 } = {}) {
	const c = audio.ctx; if (!c) return; const t = c.currentTime + quando, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(freq, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
	if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.6; lg.gain.value = freq * vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
	g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
	let s = o; if (corte) { const f = c.createBiquadFilter(); f.frequency.value = corte; f.Q.value = 1.4; o.connect(f); s = f; } s.connect(g); g.connect(audio.saida); if (eco) g.connect(audio.eco); o.start(t); o.stop(t + dur + 0.02);
}
function sopro(dur, freq, { ate = freq, vol = 0.25, q = 1, tipo = 'bandpass', quando = 0 } = {}) { const c = audio.ctx; if (!c) return; const t = c.currentTime + quando, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = audio.ruido; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(audio.saida); s.start(t, Math.random() * 0.4); s.stop(t + dur); }
const SONS = {
	ar: () => sopro(0.14, 900, { ate: 2600, vol: 0.12 }), corte: () => { sopro(0.12, 2400, { ate: 500, vol: 0.3 }); nota(150, 0.1, { ate: 60, vol: 0.3 }); }, soco: () => { nota(170, 0.12, { ate: 48, vol: 0.55, tipo: 'sine' }); sopro(0.06, 700, { vol: 0.3 }); },
	dor: () => { nota(240, 0.16, { ate: 110, vol: 0.16, tipo: 'sawtooth', corte: 900 }); sopro(0.08, 500, { vol: 0.2 }); }, morte: () => { nota(190, 0.5, { ate: 40, vol: 0.2, tipo: 'sawtooth', corte: 700 }); sopro(0.5, 900, { ate: 120, vol: 0.2 }); },
	fogo: () => { sopro(0.35, 500, { ate: 1700, vol: 0.26 }); nota(120, 0.3, { ate: 340, vol: 0.1, tipo: 'sawtooth', corte: 800 }); }, explosao: () => { sopro(0.45, 1300, { ate: 90, vol: 0.5, tipo: 'lowpass' }); nota(95, 0.4, { ate: 32, vol: 0.5, tipo: 'sine' }); },
	gelo: () => { for (let i = 0; i < 6; i++) nota(1500 + Math.random() * 1700, 0.4, { vol: 0.05, quando: i * 0.03, eco: true }); sopro(0.7, 3200, { ate: 500, vol: 0.2 }); }, rodopio: () => sopro(0.38, 500, { ate: 2100, vol: 0.3 }), sombra: () => nota(420, 0.35, { ate: 90, vol: 0.12, tipo: 'sawtooth', corte: 1100, eco: true }),
	moeda: () => { nota(1240, 0.12, { vol: 0.1, tipo: 'square', corte: 4000 }); nota(1660, 0.22, { vol: 0.1, tipo: 'square', corte: 4000, quando: 0.06 }); }, pocao: () => { for (let i = 0; i < 4; i++) nota(300 + i * 90, 0.1, { vol: 0.12, quando: i * 0.07, tipo: 'sine' }); }, equipar: () => { nota(520, 0.08, { vol: 0.1, tipo: 'square', corte: 2200 }); nota(330, 0.16, { vol: 0.12, quando: 0.05 }); },
	subir: () => [440, 554, 659, 880].forEach((f, i) => nota(f, 0.4, { vol: 0.12, quando: i * 0.08, eco: true })), nivel: () => [220, 277, 330, 440, 554, 659].forEach((f, i) => nota(f, 0.9, { vol: 0.12, quando: i * 0.07, eco: true, tipo: 'sawtooth', corte: 1800 })), amor: () => [523, 659, 784, 1046].forEach((f, i) => nota(f, 0.8, { vol: 0.09, quando: i * 0.12, eco: true, tipo: 'sine' })),
	bau: () => { sopro(0.3, 300, { ate: 700, vol: 0.2, q: 6 }); nota(660, 0.5, { vol: 0.1, quando: 0.22, eco: true }); nota(990, 0.6, { vol: 0.1, quando: 0.3, eco: true }); }, porta: () => { sopro(0.8, 180, { ate: 420, vol: 0.4, q: 9 }); nota(62, 0.9, { vol: 0.4, ate: 40, tipo: 'sine', quando: 0.5 }); },
	rugido: () => { nota(85, 1.1, { ate: 42, vol: 0.5, tipo: 'sawtooth', corte: 620, vib: 0.06 }); sopro(1, 420, { ate: 140, vol: 0.4 }); }, gongo: () => [720, 1083, 1610].forEach((f, i) => nota(f, 1.3, { vol: 0.16 / (i + 1), tipo: 'sine', eco: true })), nao: () => nota(140, 0.16, { vol: 0.14, tipo: 'square', corte: 700 }), botao: () => nota(520, 0.05, { vol: 0.05 }),
	falha: () => nota(170, 0.25, { ate: 120, vol: 0.14, tipo: 'sawtooth', corte: 700 }),
	palmas: () => { for (let i = 0; i < 46; i++) sopro(0.035, 1300 + Math.random() * 900, { vol: 0.09, q: 2, quando: Math.random() * 2.2 }); },
};
function som(n) { if (audio.ctx && !audio.mudo && SONS[n]) SONS[n](); }
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const voz = (n, dur, grave) => { if (audio.mudo) return; const f = midi(n - (grave ? 12 : 0)); nota(f, dur, { tipo: 'sawtooth', vol: 0.13, corte: grave ? 1100 : 1700, ataque: 0.05, vib: 0.011, eco: true }); nota(f, dur, { tipo: 'sine', vol: 0.12, ataque: 0.05, vib: 0.011 }); };
const viola = (n, vol = 0.07) => { if (!audio.mudo) nota(midi(n), 0.7, { tipo: 'triangle', vol, corte: 2400, eco: true }); };
