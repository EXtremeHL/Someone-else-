"use strict";
// ===== Utilitários =====
// A grelha guarda a vila em cima (linhas 0 a 39) e as catacumbas em baixo (a partir da linha CRIPTA_Y).
const T = 32, LARG = 86, ALT = 40, CRIPTA_Y = 44, CRIPTA_L = 64, CRIPTA_A = 46, GRELHA = CRIPTA_Y + CRIPTA_A + 2;
const $ = id => document.getElementById(id);
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
const entre = (h, a, b) => a <= b ? h >= a && h < b : h >= a || h < b;
const acaso = (a, b) => a + Math.random() * (b - a);
const escolher = l => l[Math.floor(Math.random() * l.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const aproximar = (v, alvo, d) => Math.abs(alvo - v) <= d ? alvo : v + Math.sign(alvo - v) * d;
const suave = (a, b, x) => { x = limitar((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const difAng = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return (h ^ h >>> 16) >>> 0; };
const semente = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const tom = (cor, f) => { // f < 0 escurece, f > 0 clareia
  const n = parseInt(cor.slice(1), 16), m = v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f);
  return `rgb(${m(n >> 16)},${m(n >> 8 & 255)},${m(n & 255)})`;
};

// ===== Mapa =====
const [RELVA, ESTRADA, PASSADEIRA, PASSEIO, CALCADA, TERRA, AGUA, PISO, PAREDE] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const COL_E = [18, 19, 40, 41, 62, 63], LIN_E = [12, 13, 26, 27], COL_P = [17, 20, 39, 42, 61, 64], LIN_P = [11, 14, 25, 28, 37];
const chao = new Uint8Array(LARG * GRELHA).fill(8), solidos = new Uint8Array(LARG * GRELHA).fill(1), peso = new Float32Array(LARG * GRELHA).fill(1);
const edif = new Array(LARG * GRELHA).fill('');
const pontos = [], moveis = [], arvores = [], candeeiros = [], campas = [], portas = {};
const idx = (x, y) => y * LARG + x;
const dentro = (x, y) => x >= 0 && y >= 0 && x < LARG && y < GRELHA;
const chaoEm = (x, y) => dentro(x, y) ? chao[idx(x, y)] : PAREDE;
const solido = (x, y) => !dentro(x, y) || solidos[idx(x, y)] === 1;
const cel = v => Math.floor(v / T);
const solidoEm = (px, py) => solido(cel(px), cel(py));
const eEstrada = (x, y) => { const t = chaoEm(x, y); return t === ESTRADA || t === PASSADEIRA; };
const cabe = (x, y, r) => !solidoEm(x - r, y - r) && !solidoEm(x + r, y - r) && !solidoEm(x - r, y + r) && !solidoEm(x + r, y + r);
const edificioEm = p => dentro(cel(p.x), cel(p.y)) ? edif[idx(cel(p.x), cel(p.y))] : '';
const nomeLocal = id => (EDIFICIOS[id] || ZONAS[id] || { nome: 'Rua' }).nome;
const aberto = (id, h) => { const e = EDIFICIOS[id]; if (e && e.tipo === 'venda') return lojaAberta(id); return !e || e.abre === undefined || entre(h, e.abre, e.fecha); };
function localEm(p) {
  const e = edificioEm(p);
  if (e) return e;
  for (const id in ZONAS) {
    const [x, y, w, h] = ZONAS[id].rect;
    if (cel(p.x) >= x && cel(p.y) >= y && cel(p.x) < x + w && cel(p.y) < y + h) return id;
  }
  return '';
}
function novoPonto(tipo, local, cx, cy) {
  pontos.push({ tipo, local, cx, cy, x: cx * T + 16, y: cy * T + 16, dono: '', ocupante: null });
}

{ // Construção do mapa
  for (let y = 0; y < ALT; y++) for (let x = 0; x < LARG; x++) {
    const rua = COL_E.includes(x) || LIN_E.includes(y), pas = COL_P.includes(x) || LIN_P.includes(y);
    solidos[idx(x, y)] = 0;
    chao[idx(x, y)] = rua ? (pas ? PASSADEIRA : ESTRADA) : pas ? PASSEIO : RELVA;
  }
  for (const x of [17, 20, 39, 42, 61, 64, 30, 8, 51, 75]) for (const y of [11, 14, 25, 28]) candeeiros.push({ x: x * T + 16, y: y * T + 16 });
  for (const id in ZONAS) {
    const z = ZONAS[id], [zx, zy, w, h] = z.rect;
    for (let y = zy; y < zy + h; y++) for (let x = zx; x < zx + w; x++) {
      if (id === 'praca') chao[idx(x, y)] = CALCADA;
      else if (id === 'horta') chao[idx(x, y)] = TERRA;
      else if (Math.hypot((x - 25) / 3.1, (y - 19) / 2.2) < 1) { chao[idx(x, y)] = AGUA; solidos[idx(x, y)] = 1; }
    }
    for (const tipo in z.pontos) for (const [x, y] of z.pontos[tipo]) novoPonto(tipo, id, x, y);
  }
  for (const x of [34, 35]) for (const y of [19, 20]) solidos[idx(x, y)] = 1; // fonte
  const TIPOS = { B: 'cama', c: 'comer', w: 'trabalho', a: 'aula', q: 'convivio', s: 'lazer', m: 'compras', p: 'palco', D: 'danca', t: 'treino', r: 'ringue', X: 'cripta' };
  for (const id in EDIFICIOS) {
    const e = EDIFICIOS[id], [ex, ey, w, h] = e.rect, planta = e.planta || PLANTA_CASA;
    const px = ex + Math.floor(w / 2), py = ey + h - 1;
    portas[id] = [px, py];
    for (let y = ey; y < ey + h; y++) for (let x = ex; x < ex + w; x++) {
      const i = idx(x, y), ix = x - ex - 1, iy = y - ey - 1, porta = x === px && y === py;
      edif[i] = id;
      if (ix < 0 || iy < 0 || ix >= w - 2 || iy >= h - 2) { chao[i] = porta ? PISO : PAREDE; solidos[i] = porta ? 0 : 1; continue; }
      chao[i] = PISO;
      const l = planta[iy][ix];
      if (l === '.') continue;
      moveis.push({ l, x, y });
      if (TIPOS[l] && !(l === 'r' && id !== 'arena')) novoPonto(TIPOS[l], id, x, y); else if (l !== 'P' && l !== 'R') solidos[i] = 1;
    }
    for (let y = py + 1; dentro(px, y) && chaoEm(px, y) === RELVA; y++) chao[idx(px, y)] = PASSEIO;
    if (e.tipo === 'casa' || id === 'correios') novoPonto('carta', id, px + 1, py + 1);
  }
  for (const h of HABITANTES) pontos.find(p => p.tipo === 'cama' && p.local === h.casa && !p.dono).dono = h.id;
  for (const [x, y] of [[65, 29], [74, 30], [76, 30], [74, 32], [76, 32], [74, 34], [76, 34], [74, 36], [76, 36], [65, 32], [65, 34], [65, 36]]) { campas.push({ x, y }); solidos[idx(x, y)] = 1; }
  const r = semente(20), longe = new Set();
  for (const p of pontos) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) longe.add(idx(p.cx + a, p.cy + b));
  for (let i = 0; i < 1100 && arvores.length < 84; i++) {
    const x = Math.floor(r() * LARG), y = Math.floor(r() * ALT);
    let bom = chaoEm(x, y) === RELVA && !longe.has(idx(x, y));
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++)
      if (arvores.some(t => t.x === x + a && t.y === y + b) || (dentro(x + a, y + b) && [PISO, PAREDE, AGUA].includes(chaoEm(x + a, y + b)))) bom = false;
    if (bom) { arvores.push({ x, y }); solidos[idx(x, y)] = 1; }
  }
  for (let i = 0; i < chao.length; i++) peso[i] = { [ESTRADA]: 4, [RELVA]: 1.7, [TERRA]: 1.5 }[chao[i]] || 1;
}

function celulaLivre(p) {
  const cx = cel(p.x), cy = cel(p.y);
  for (let r = 0; r < 12; r++) {
    let m = null, d = Infinity;
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      const k = Math.hypot(x * T + 16 - p.x, y * T + 16 - p.y);
      if (!solido(x, y) && k < d) { d = k; m = [x, y]; }
    }
    if (m) return m;
  }
  return [17, 14];
}

// A* em grelha, 8 direcções, sem cortar esquinas. Devolve os centros das células.
const custo = new Float32Array(LARG * GRELHA), veio = new Int16Array(LARG * GRELHA);
function caminho(de, para) {
  const [ax, ay] = celulaLivre(de), [bx, by] = celulaLivre(para), fim = idx(bx, by), ini = idx(ax, ay);
  custo.fill(Infinity); veio.fill(-1); custo[ini] = 0;
  const est = (x, y) => { const a = Math.abs(x - bx), b = Math.abs(y - by); return Math.max(a, b) + 0.4142 * Math.min(a, b); };
  const monte = [[est(ax, ay), ini, 0]];
  const por = n => { let i = monte.push(n) - 1; while (i) { const p = i - 1 >> 1; if (monte[p][0] <= n[0]) break; monte[i] = monte[p]; i = p; } monte[i] = n; };
  const tirar = () => {
    const topo = monte[0], n = monte.pop();
    if (monte.length) {
      let i = 0;
      for (;;) { let f = 2 * i + 1; if (f >= monte.length) break; if (f + 1 < monte.length && monte[f + 1][0] < monte[f][0]) f++; if (monte[f][0] >= n[0]) break; monte[i] = monte[f]; i = f; }
      monte[i] = n;
    }
    return topo;
  };
  while (monte.length) {
    const [, i, g] = tirar();
    if (i === fim) break;
    if (g > custo[i] + 1e-3) continue;
    const x = i % LARG, y = (i - x) / LARG;
    for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
      if (!dx && !dy || solido(x + dx, y + dy) || (dx && dy && (solido(x + dx, y) || solido(x, y + dy)))) continue;
      const j = idx(x + dx, y + dy), n = custo[i] + (dx && dy ? 1.4142 : 1) * peso[j];
      if (n < custo[j] - 1e-4) { custo[j] = n; veio[j] = i; por([n + est(x + dx, y + dy), j, custo[j]]); }
    }
  }
  if (custo[fim] === Infinity) return [];
  const r = [];
  for (let i = fim; i >= 0; i = veio[i]) r.push({ x: i % LARG * T + 16, y: Math.floor(i / LARG) * T + 16 });
  return r.reverse();
}
