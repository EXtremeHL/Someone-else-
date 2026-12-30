"use strict";
// ===== Carros =====
const CC = 44, CL = 22;
// Circuito rectangular de cantos redondos, em pontos de 4 em 4 píxeis.
function circuito(x, y, w, h) {
  const p = [], R = 26, a = x * T, b = y * T, c = a + w * T, d = b + h * T;
  const recta = (x0, y0, x1, y1) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 4); for (let i = 0; i < n; i++) p.push({ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n }); };
  const canto = (cx, cy, t) => { for (let i = 0; i < 10; i++) { const k = t + Math.PI / 2 * i / 10; p.push({ x: cx + Math.cos(k) * R, y: cy + Math.sin(k) * R }); } };
  recta(a + R, b, c - R, b); canto(c - R, b + R, -Math.PI / 2);
  recta(c, b + R, c, d - R); canto(c - R, d - R, 0);
  recta(c - R, d, a + R, d); canto(a + R, d - R, Math.PI / 2);
  recta(a, d - R, a, b + R); canto(a + R, b + R, Math.PI);
  return p;
}
class Carro {
  constructor(cor, o) { Object.assign(this, { cor, x: 0, y: 0, ang: 0, v: 0, condutor: null, rota: null, s: 0, sentido: 1, buzina: 0, fora: 0, marcha: 1, preso: 0, manobra: 0 }, o); this.x0 = this.x; this.y0 = this.y; this.ang0 = this.ang; if (this.rota) { this.s *= this.rota.length * 4; this.colocar(); } }
  local(p, x = this.x, y = this.y, a = this.ang) { const dx = p.x - x, dy = p.y - y, c = Math.cos(a), s = Math.sin(a); return { x: dx * c + dy * s, y: dy * c - dx * s }; }
  global(lx, ly, x = this.x, y = this.y, a = this.ang) { const c = Math.cos(a), s = Math.sin(a); return { x: x + lx * c - ly * s, y: y + lx * s + ly * c }; }
  amostra(s) {
    const n = this.rota.length, k = ((s / 4) % n + n) % n, i = Math.floor(k), a = this.rota[i % n], b = this.rota[(i + 1) % n], f = k - i;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  }
  colocar() { const p = this.amostra(this.s), q = this.amostra(this.s + 6 * this.sentido); this.x = p.x; this.y = p.y; this.ang = Math.atan2(q.y - p.y, q.x - p.x); }
  simular(dt) {
    this.buzina = Math.max(0, this.buzina - dt);
    if (this.rota) {
      const trava = this.obstaculo(), eu = jogo.corpo;
      if (trava && this.v < 5 && eu && eu.controlado && dist(this, eu) < 80) this.buzina = 0.4;
      this.v = aproximar(this.v, trava ? 0 : 95, (trava ? 420 : 90) * dt);
      this.s += this.v * dt * this.sentido;
      this.colocar();
    } else if (!this.condutor) {
      this.v = 0;
      const p0 = { x: this.x0, y: this.y0 };
      if (dist(this, p0) < 40) this.fora = 0;
      else if ((this.fora += dt / 60) > 1 && !jogo.carros.some(c => c !== this && dist(c, p0) < 60)) { this.fora = 0; this.x = this.x0; this.y = this.y0; this.ang = this.ang0; }
    }
  }
  obstaculo() {
    return jogo.gente.some(h => { if (h.carro) return false; const l = this.local(h); return l.x > -10 && l.x < 68 && Math.abs(l.y) < 17; }) ||
      jogo.carros.some(c => { if (c === this || c.rota && c.sentido !== this.sentido) return false; const l = this.local(c); return l.x > 0 && l.x < 80 && Math.abs(l.y) < 26; });
  }
  entrar(h) { h.parar(); this.condutor = h; h.carro = this; this.marcha = 1; this.preso = this.manobra = 0; h.x = this.x; h.y = this.y; }
  sair() {
    const h = this.condutor;
    if (!h) return;
    let p = [[0, -24], [0, 24], [-36, 0], [36, 0]].map(l => this.global(...l)).find(q => cabe(q.x, q.y, RAIO));
    if (!p) { const [x, y] = celulaLivre(this); p = { x: x * T + 16, y: y * T + 16 }; }
    h.x = p.x; h.y = p.y; h.carro = null; this.condutor = null; this.v = 0;
  }
  // Joystick: o carro vira-se para onde o dedo aponta; apontar para trás faz marcha-atrás.
  conduzirPara(vx, vy, dt) {
    const k = Math.min(1, Math.hypot(vx, vy));
    if (k < 0.15) return this.conduzir(0, 0, dt);
    const d = difAng(this.ang, Math.atan2(vy, vx));
    // Encravado contra alguma coisa: recua (ou avança) um instante para ganhar espaço.
    if (this.manobra > 0) this.manobra -= dt;
    else if (this.preso > 0.25) { this.preso = 0; this.manobra = 0.9; this.marcha = -this.marcha; }
    else if (Math.abs(d) > 2.2) this.marcha = -1; else if (Math.abs(d) < 1.5) this.marcha = 1;
    this.conduzir(k * this.marcha, limitar(d * 2, -1, 1) * this.marcha, dt);
  }
  conduzir(ac, vol, dt) {
    const max = eEstrada(cel(this.x), cel(this.y)) ? 230 : 110;
    if (ac > 0) this.v = aproximar(this.v, max * ac, (this.v >= 0 ? 170 : 380) * dt);
    else if (ac < 0) this.v = aproximar(this.v, 80 * ac, (this.v > 0 ? 380 : 120) * dt);
    else this.v = aproximar(this.v, 0, 90 * dt);
    if (this.v > max) this.v = aproximar(this.v, max, 300 * dt);
    const a = this.ang + vol * 2.7 * limitar(this.v / 80, -1, 1) * dt, t = this.v * dt;
    const x = this.x + Math.cos(a) * t, y = this.y + Math.sin(a) * t, x2 = this.x + Math.cos(this.ang) * t, y2 = this.y + Math.sin(this.ang) * t;
    this.afastar(dt);
    const px = this.x, py = this.y, roda = this.ang + vol * 0.9 * dt;
    if (this.cabe(x, y, a)) { this.x = x; this.y = y; this.ang = a; }
    else if (this.cabe(x2, y2, this.ang)) { this.x = x2; this.y = y2; }
    else {
      this.v *= -0.25; if (Math.abs(this.v) < 6) this.v = 0;
      if (this.cabe(this.x, this.y, roda)) this.ang = roda;
    }
    this.preso = ac && Math.hypot(this.x - px, this.y - py) < 6 * dt ? this.preso + dt : Math.max(0, this.preso - dt * 0.5);
    if (this.condutor) { this.condutor.x = this.x; this.condutor.y = this.y; }
  }
  cabe(x, y, a) {
    for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) { const p = this.global(i * CC / 8, j * CL / 4, x, y, a); if (solidoEm(p.x, p.y)) return false; }
    // Chegar mais perto de outro carro ou de alguém não dá; afastar-se dá sempre.
    for (const c of jogo.carros) if (c !== this) for (const i of [-11, 11]) for (const j of [-11, 11]) {
      const o = c.global(j, 0), k = dist(this.global(i, 0, x, y, a), o);
      if (k < 22 && k < dist(this.global(i, 0), o)) return false;
    }
    return !jogo.gente.some(h => { if (h.carro) return false; const l = this.local(h, x, y, a); return Math.abs(l.x) < 26 && Math.abs(l.y) < 14 && dist({ x, y }, h) < dist(this, h); });
  }
  afastar(dt) {
    if (Math.abs(this.v) < 12) return;
    for (const h of jogo.gente) {
      if (h.carro || edificioEm(h)) continue;
      const l = this.local(h);
      if (l.x * Math.sign(this.v) > -20 && Math.abs(l.x) < 30 + Math.abs(this.v) * 0.35 && Math.abs(l.y) < 21) {
        const k = this.ang + Math.PI / 2 * (l.y >= 0 ? 1 : -1);
        h.desviar(Math.cos(k) * 190 * dt, Math.sin(k) * 190 * dt);
      }
    }
  }
}
