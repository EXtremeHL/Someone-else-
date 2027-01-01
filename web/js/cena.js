"use strict";
// ===== A cena 3D: chão, edifícios, luz, catacumbas, câmara e efeitos =====
const tela = $('tela'), sobre = $('sobre'), g2 = sobre.getContext('2d');
const render = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' });
render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap; render.toneMapping = THREE.NoToneMapping;
const cena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(27, 1, 1, 160);
cena.fog = new THREE.Fog('#0b0a10', 30, 90); cena.background = new THREE.Color('#0b0a10');
let L = 0, A = 0, dpr = 1;
// o que se vê refletido no metal, no vidro e no chão encerado: um céu e umas janelas inventadas
const AMBIENTE = (() => { const s = new THREE.Scene(), M = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }), cx = (m, x, y, z, a, b, c) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.position.set(x, y, z); s.add(o); }; cx(M('#5a5048', 0.5), 0, 0, 0, 20, 12, 20); cx(M('#2a1c12', 0.5), 0, -5.5, 0, 19, 0.5, 19); cx(M('#ffe8c8', 5), -9, 2, -3, 0.3, 4, 3); cx(M('#ffe8c8', 5), 3, 2, -9, 3, 4, 0.3); cx(M('#ffb868', 4), 4, 5, 5, 3, 0.3, 3); cx(M('#9ab8e0', 2), 9, 2, 6, 0.3, 4, 4); const g = new THREE.PMREMGenerator(render), t = g.fromScene(s, 0.03).texture; g.dispose(); render.setRenderTarget(null); return t; })();
MAT.metal.envMap = AMBIENTE; MAT.metal.envMapIntensity = 0.9;
const vila3d = new THREE.Group(), cripta3d = new THREE.Group(), vivos = new THREE.Group(); cena.add(vila3d, cripta3d, vivos); cripta3d.visible = false;

// --- Chão pintado em lajes de textura
{
	const PX = ALTA ? 60 : 36, CL_ = 22, tons = ['#3b4727', '#414d2b', '#36421f', '#4a5230', '#2f3a20'];
	const pedra = (c, r, x, y, w, h, base, var_) => { const v = base + (r() - 0.5) * var_; c.fillStyle = `rgb(${v},${v * 0.95 | 0},${v * 0.87 | 0})`; c.beginPath(); c.roundRect(x, y, w, h, Math.min(w, h) * 0.32); c.fill(); c.fillStyle = 'rgba(255,240,210,.09)'; c.beginPath(); c.roundRect(x + 1, y + 1, w - 2, h * 0.4, Math.min(w, h) * 0.3); c.fill(); };
	const celula = (c, x, y) => {
		const t = chaoEm(x, y), q = PX, a = x * q, b = y * q, r = semente(idx(x, y) * 77 + 5);
		if (t === RELVA || t === AGUA || t === PAREDE && !edif[idx(x, y)]) {
			c.fillStyle = tons[Math.floor(r() * 2)]; c.fillRect(a - 0.5, b - 0.5, q + 1, q + 1);
			for (let i = 0; i < 5; i++) { c.globalAlpha = 0.16; c.fillStyle = r() < 0.4 ? '#6b5a36' : tons[Math.floor(r() * 5)]; c.beginPath(); c.ellipse(a + r() * q, b + r() * q, q * (0.1 + r() * 0.4), q * (0.06 + r() * 0.24), r() * 3, 0, 7); c.fill(); }
			c.globalAlpha = 0.75; for (let i = 0; i < 34; i++) { const u = a + r() * q, v = b + r() * q; c.strokeStyle = ['#56652f', '#2a341a', '#4b5a2a', '#6b7038'][Math.floor(r() * 4)]; c.lineWidth = q / 50; c.beginPath(); c.moveTo(u, v); c.lineTo(u + (r() - 0.5) * q * 0.1, v - q * (0.05 + r() * 0.1)); c.stroke(); }
			c.globalAlpha = 1;
		} else if (t === ESTRADA || t === PASSADEIRA) {
			c.fillStyle = '#1d1a1a'; c.fillRect(a - 0.5, b - 0.5, q + 1, q + 1);
			const n = 5, s = q / n, faixa = t === PASSADEIRA;
			for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const clara = faixa && (LIN_E.includes(y) ? j % 3 !== 2 : i % 3 !== 2); pedra(c, r, a + i * s + r() * 1.5 + (j % 2) * s * 0.18, b + j * s + r() * 1.5, s * (0.84 + r() * 0.1), s * (0.82 + r() * 0.1), clara ? 142 : 78, 30); }
		} else if (t === PASSEIO) {
			c.fillStyle = '#3a342d'; c.fillRect(a - 0.5, b - 0.5, q + 1, q + 1);
			for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) pedra(c, r, a + i * q / 2 + 1, b + j * q / 2 + 1, q / 2 - 2, q / 2 - 2, 122, 22);
		} else if (t === CALCADA) { // calçada portuguesa, com ondas
			c.fillStyle = '#4a443b'; c.fillRect(a - 0.5, b - 0.5, q + 1, q + 1); const n = 8, s = q / n;
			for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = x + i / n, Y = y + j / n, onda = ((Y + Math.sin(X * 2.1) * 0.35) % 1.5 + 1.5) % 1.5 < 0.5; pedra(c, r, a + i * s + 0.6, b + j * s + 0.6, s - 1.2, s - 1.2, onda ? 58 : 168, 26); }
		} else if (t === TERRA) {
			c.fillStyle = '#4a3422'; c.fillRect(a - 0.5, b - 0.5, q + 1, q + 1);
			for (let j = 0; j < 3; j++) { c.fillStyle = '#33220f'; c.fillRect(a, b + j * q / 3 + q * 0.2, q, q * 0.09); c.fillStyle = 'rgba(150,105,65,.35)'; c.fillRect(a, b + j * q / 3 + q * 0.03, q, q * 0.08); }
			for (let i = 0; i < 24; i++) { c.fillStyle = r() < 0.5 ? '#2c1d10' : '#6b4d31'; c.fillRect(a + r() * q, b + r() * q, 2, 2); }
		} else { // soalho dos interiores
			c.fillStyle = '#1b120b'; c.fillRect(a - 0.5, b - 0.5, q + 1, q + 1); const cap = edif[idx(x, y)] === 'capela';
			for (let i = 0; i < 3; i++) { if (cap) { pedra(c, r, a + 1, b + i * q / 3 + 1, q - 2, q / 3 - 2, 92, 22); continue; } const v = r() * 22; c.fillStyle = `rgb(${112 + v},${74 + v * 0.7 | 0},${44 + v * 0.5 | 0})`; c.fillRect(a, b + i * q / 3 + 0.7, q, q / 3 - 1.4); c.fillStyle = 'rgba(30,15,5,.25)'; c.fillRect(a + r() * q * 0.6, b + i * q / 3 + r() * q / 4, q * 0.5, 1); }
		}
	};
	for (let cy = 0; cy < ALT; cy += CL_) for (let cx = 0; cx < LARG; cx += CL_) {
		const w = Math.min(CL_, LARG - cx), h = Math.min(CL_, ALT - cy);
		const tex = telaTextura(w * PX, h * PX, c => {
			c.translate(-cx * PX, -cy * PX);
			for (let y = cy - 1; y <= cy + h; y++) for (let x = cx - 1; x <= cx + w; x++) if (x >= 0 && y >= 0 && x < LARG && y < ALT) celula(c, x, y);
			// relva que invade as bordas e lama junto às paredes
			for (let y = cy - 1; y <= cy + h; y++) for (let x = cx - 1; x <= cx + w; x++) if (x >= 0 && y >= 0 && x < LARG && y < ALT && chaoEm(x, y) === RELVA) {
				const r = semente(idx(x, y) * 13 + 1);
				for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = chaoEm(x + dx, y + dy); if (y + dy >= ALT || t === RELVA || t === PAREDE) continue; for (let i = 0; i < 16; i++) { const s = r(), f = r() * 0.16, u = (x + 0.5 + dx * (0.5 + f) + (dx ? 0 : s - 0.5)) * PX, v = (y + 0.5 + dy * (0.5 + f) + (dy ? 0 : s - 0.5)) * PX; c.fillStyle = tons[Math.floor(r() * 5)]; c.beginPath(); c.ellipse(u, v, PX * 0.07 * (1.2 - f * 5), PX * 0.05, r() * 3, 0, 7); c.fill(); } }
			}
			for (const id in EDIFICIOS) { const [x, y, ew, eh] = EDIFICIOS[id].rect; c.strokeStyle = 'rgba(12,9,8,.34)'; for (let i = 1; i < 5; i++) { c.lineWidth = i * PX * 0.12; c.strokeRect(x * PX, y * PX, ew * PX, eh * PX); } }
		}, false);
		const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, bumpMap: ALTA ? tex : null, bumpScale: 2.4, roughness: 0.8 }));
		m.position.set(cx + w / 2, 0, cy + h / 2); m.receiveShadow = true; vila3d.add(m);
	}
	const fora = telaTextura(256, 256, (c, w, h) => { const r = semente(8); c.fillStyle = '#38431f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.globalAlpha = 0.5; c.fillStyle = tons[Math.floor(r() * 5)]; c.fillRect(r() * w, r() * h, 2, 5); } });
	fora.repeat.set(50, 40); const p = new THREE.Mesh(new THREE.PlaneGeometry(260, 210).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: fora, roughness: 1 })); p.position.set(LARG / 2, -0.03, ALT / 2); vila3d.add(p);
}

// --- Lago
const agua = (() => {
	const tex = telaTextura(256, 256, (c, w, h) => { const r = semente(4); c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { c.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.22)'; c.lineWidth = 2 + r() * 4; const x = r() * w, y = r() * h, k = 10 + r() * 34; for (const ox of [0, -w]) { c.beginPath(); c.ellipse(x + ox, y, k, k * 0.3, 0, 0, 3.4); c.stroke(); } } });
	tex.colorSpace = THREE.NoColorSpace; tex.repeat.set(2, 2);
	const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#16323d', roughness: 0.16, metalness: 0.25, bumpMap: tex, bumpScale: 5 })); m.scale.set(3.02, 1, 2.14); m.position.set(25.5, 0.03, 19.5); m.receiveShadow = true;
	const M = new Molde(), r = semente(6); for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2; M.rocha(tom('#8a8375', -r() * 0.4), 25.5 + Math.cos(a) * 3.12, 0.02, 19.5 + Math.sin(a) * 2.24, 0.14 + r() * 0.13, { ry: r() * 6, ey: 0.75 }); }
	for (let i = 0; i < 16; i++) { const a = 2.2 + r() * 1.4; M.cil('#5d6b32', 25.5 + Math.cos(a) * 2.85, 0, 19.5 + Math.sin(a) * 2, 0.012, 0.012, 0.5 + r() * 0.4, { rz: (r() - 0.5) * 0.3 }, 4); }
	vila3d.add(m, M.malha(MAT.liso)); return { m, tex };
})();
const patos = [0, 1, 2].map(() => { const g = new Molde().bola('#ece6d6', 0, 0.08, 0, 0.14, { ez: 1.45, ey: 0.8 }).bola('#2f5a3b', 0, 0.26, 0.17, 0.07).cil('#ece6d6', 0, 0.12, 0.14, 0.035, 0.03, 0.12).caixa('#d98a2b', 0, 0.23, 0.26, 0.05, 0.025, 0.08).malha(MAT.liso); vila3d.add(g); return g; });

// --- Fonte, bancos, campas, candeeiros e outras peças da rua
const brilhos = []; // { x, y, z, r, cor, noite } halos e luzes
{
	const M = new Molde(), P = new Molde(), W = new Molde(), F = new Molde(), pd = '#8d8678';
	P.cil(pd, 35, 0, 20, 1.14, 1.08, 0.42, {}, 20).cil('#5b564d', 35, 0.42, 20, 1.16, 1.16, 0.07, {}, 20).cil(pd, 35, 0.3, 20, 0.2, 0.15, 0.95, {}, 10).cil(pd, 35, 1.2, 20, 0.2, 0.52, 0.16, {}, 16).cil(pd, 35, 1.3, 20, 0.1, 0.08, 0.35, {}, 8);
	P.cil('#a39c8c', 35, 1.6, 20, 0.17, 0.09, 0.5, { ez: 0.8 }).bola('#a39c8c', 35, 2.2, 20, 0.09).caixa('#a39c8c', 34.8, 1.8, 19.93, 0.32, 0.36, 0.03, { rz: 0.6 }).caixa('#a39c8c', 35.2, 1.8, 19.93, 0.32, 0.36, 0.03, { rz: -0.6 });
	F.cil('#173a46', 35, 0.36, 20, 1.0, 1.0, 0.06, {}, 20).cil('#235160', 35, 1.33, 20, 0.44, 0.44, 0.04, {}, 14);
	for (const p of pontos) {
		const x = p.x * U, z = p.y * U;
		if (p.tipo === 'convivio' && p.local === 'praca') { for (const k of [-0.13, 0, 0.13]) W.caixa('#7a5534', x, 0.4, z + k, 0.98, 0.04, 0.1); for (const k of [0.55, 0.7]) W.caixa('#7a5534', x, k, z - 0.24, 0.98, 0.09, 0.03); for (const k of [-0.42, 0.42]) M.caixa('#1c1c20', x + k, 0, z, 0.05, 0.4, 0.34).caixa('#1c1c20', x + k, 0.4, z - 0.22, 0.04, 0.4, 0.04); }
		if (p.tipo === 'carta') M.caixa('#2b2018', x + 0.4, 0, z - 0.2, 0.07, 0.8, 0.07).caixa('#8c1f1c', x + 0.4, 0.75, z - 0.2, 0.26, 0.2, 0.2).caixa('#5c1412', x + 0.4, 0.95, z - 0.2, 0.3, 0.04, 0.24);
	}
	for (const l of candeeiros) {
		const x = l.x * U, z = l.y * U; M.cil('#1b1d22', x, 0, z, 0.11, 0.07, 0.24, {}, 8).cil('#1b1d22', x, 0.2, z, 0.036, 0.03, 1.8, {}, 8).caixa('#1b1d22', x, 1.88, z, 0.42, 0.03, 0.03).cil('#1b1d22', x, 1.98, z, 0.07, 0.1, 0.05, {}, 6).cil('#1b1d22', x, 2.3, z, 0.17, 0.03, 0.14, {}, 6);
		brilhos.push({ x, y: 2.16, z, r: 7, f: 9, cor: '#ffb561', noite: true });
	}
	const r = semente(13);
	for (const c of campas) {
		const x = c.x + 0.5, z = c.y + 0.45, t = r(), v = tom('#77736c', -r() * 0.3), i = { rz: (r() - 0.5) * 0.22, rx: (r() - 0.5) * 0.14 };
		P.caixa('#3a3029', x, 0, z + 0.32, 0.6, 0.08, 0.72);
		if (t < 0.45) P.caixa(v, x, 0, z - 0.12, 0.5, 0.58, 0.13, i).cil(v, x, 0.44, z - 0.12, 0.25, 0.25, 0.13, { rx: Math.PI / 2 }, 14); else if (t < 0.8) P.caixa(v, x, 0, z - 0.12, 0.13, 0.95, 0.12, i).caixa(v, x, 0.58, z - 0.12, 0.5, 0.13, 0.12, i); else P.caixa(v, x, 0, z - 0.1, 0.42, 0.2, 0.36).cil(v, x, 0.2, z - 0.1, 0.12, 0.07, 0.8, {}, 6);
		if (r() < 0.4) brilhos.push({ x: x + 0.2, y: 0.24, z: z + 0.35, r: 2, f: 1, cor: '#ff6a3a', noite: true, pequeno: true });
	}
	for (let x = 51; x < 58; x++) for (let z = 30; z < 36; z++) for (const k of [0.25, 0.75]) { const v = r(); F.cil('#3f2c18', x + k, 0, z + 0.2 + v * 0.1, 0.012, 0.012, 0.5, {}, 4).rocha(tom('#3f6b2c', -v * 0.3), x + k, 0.24, z + 0.2 + v * 0.1, 0.13, { ey: 1.4 }); if (v < 0.5) F.bola('#a82a1c', x + k + 0.09, 0.26, z + 0.3, 0.045, {}, 6); }
	vila3d.add(M.malha(MAT.metal), P.malha(MAT.pedra), W.malha(MAT.madeira), F.malha(MAT.liso));
	const vidro = new THREE.MeshBasicMaterial({ color: '#ffffff' }), iv = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.07, 0.24, 6), vidro, candeeiros.length); candeeiros.forEach((l, i) => iv.setMatrixAt(i, _m4.makeTranslation(l.x * U, 2.14, l.y * U))); vila3d.add(iv); MAT.candeeiro = vidro;
}

// --- Árvores e ervas, em instâncias
{
	const r = semente(31), folhas = ['#4a5a26', '#3d4f22', '#5b5f28', '#6b5a26'];
	const carvalho = n => { const q = semente(n), M = new Molde(); M.cil('#4a3626', 0, 0, 0, 0.17, 0.1, 1.2, {}, 9).cil('#4a3626', 0, 0, 0, 0.26, 0.15, 0.16, {}, 9).cil('#4a3626', 0.15, 0.9, 0, 0.07, 0.04, 0.7, { rz: -0.6 }, 6).cil('#4a3626', -0.15, 0.85, 0.05, 0.07, 0.04, 0.7, { rz: 0.6 }, 6);
		const cs = Array.from({ length: 6 }, (_, i) => { const a = i * 1.1 + q(), d = i ? 0.3 + q() * 0.3 : 0; return [Math.cos(a) * d, 1.55 + q() * 0.75, Math.sin(a) * d, 0.36 + q() * 0.18]; }); for (const [x, y, z, r] of cs) M.rocha('#3c4a22', x, y, z, r * 0.74, { ry: q() * 6 }); M.liso_(0);
		for (const [x, y, z, r] of cs) for (let i = 0; i < (ALTA ? 30 : 18); i++) { const a = q() * 6.283, e = Math.asin(q() * 1.7 - 0.7), nx = Math.cos(a) * Math.cos(e), ny = Math.sin(e), nz = Math.sin(a) * Math.cos(e); M.ramo(tom(folhas[Math.floor(q() * 3)], (q() - 0.5) * 0.3 + ny * 0.2 + 0.12), x + nx * r * 0.92, y + ny * r * 0.85, z + nz * r * 0.92, 0.2 + q() * 0.08, [nx * 0.7, ny * 0.7 + 0.5, nz * 0.7], q); } return M.geo(); };
	const cipreste = () => { const q = semente(3), M = new Molde().cil('#3a2a1c', 0, 0, 0, 0.09, 0.07, 0.5, {}, 6); for (let i = 0; i < 9; i++) M.rocha('#24331c', 0, 0.6 + i * 0.3, 0, 0.23 - i * 0.022, { ey: 1.2 }); M.liso_(0); for (let i = 0; i < (ALTA ? 110 : 70); i++) { const t = q(), a = q() * 6.283, r = 0.36 * (1 - t * 0.86) * Math.min(1, t * 7 + 0.5); M.ramo(tom('#3c5630', (q() - 0.5) * 0.4), Math.cos(a) * r, 0.34 + t * 2.95, Math.sin(a) * r, 0.17, [Math.cos(a) * 0.85, 0.45, Math.sin(a) * 0.85], q); } return M.geo(); };
	const morta = () => { const q = semente(12), M = new Molde().cil('#2b2320', 0, 0, 0, 0.15, 0.07, 1.5, { rz: 0.06 }, 6); for (let i = 0; i < 8; i++) { const a = q() * 7, h = 0.8 + q() * 0.9; M.cil('#2b2320', Math.cos(a) * 0.24, h, Math.sin(a) * 0.24, 0.045, 0.012, 0.75, { rz: -Math.cos(a) * 0.95, rx: Math.sin(a) * 0.95 }, 5); } return M.geo(); };
	const listas = [[], [], [], []], perto = (x, y) => x > 64 && y > 28;
	for (const t of arvores) listas[perto(t.x, t.y) ? (r() < 0.5 ? 2 : 3) : r() < 0.14 ? 2 : r() < 0.5 ? 0 : 1].push([t.x + 0.5, t.y + 0.5, 0.9 + r() * 0.4]);
	for (let i = 0; i < (ALTA ? 620 : 300); i++) { const a = r() * 4, d = 1 + Math.pow(r(), 1.5) * 20; let x, y; if (a < 1) { x = r() * (LARG + 36) - 18; y = -d; } else if (a < 2) { x = r() * (LARG + 36) - 18; y = ALT + d; } else if (a < 3) { x = -d; y = r() * ALT; } else { x = LARG + d; y = r() * ALT; } listas[r() < 0.3 ? 2 : r() < 0.55 ? 0 : 1].push([x, y, 1 + r() * 0.7]); }
	[carvalho(1), carvalho(7), cipreste(), morta()].forEach((geo, k) => { const im = new THREE.InstancedMesh(geo, k === 3 ? MAT.liso : MAT.folha, listas[k].length); im.castShadow = im.receiveShadow = true; listas[k].forEach(([x, z, s], i) => { _m4.compose(_v.set(x, 0, z), _q.setFromEuler(_e.set(0, r() * 7, 0)), _s.set(s, s * (0.9 + r() * 0.25), s)); im.setMatrixAt(i, _m4); im.setColorAt(i, _c.setHSL(0.1 + r() * 0.08, 0.1, 0.72 + r() * 0.25)); }); im.frustumCulled = false; vila3d.add(im); });
	const M = new Molde(), q = semente(2); for (let i = 0; i < 6; i++) { const a = q() * 7, x = Math.cos(a) * 0.06, z = Math.sin(a) * 0.06, dx = Math.cos(a) * 0.12, h = 0.14 + q() * 0.14; M.face('#5c6a30', [[x - 0.018, 0, z], [x + 0.018, 0, z], [x + dx, h, z + Math.sin(a) * 0.1]], [[0, 0], [1, 0], [0, 1]]); }
	const ervas = new THREE.InstancedMesh(M.geo(), vento(mat({ side: THREE.DoubleSide, roughness: 1 }), 0.35), ALTA ? 9000 : 2600); let n = 0;
	for (let i = 0; i < 40000 && n < ervas.count; i++) { const x = r() * LARG, z = r() * ALT; if (chaoEm(Math.floor(x), Math.floor(z)) !== RELVA) continue; const s = 0.7 + r() * 0.9; ervas.setMatrixAt(n, _m4.compose(_v.set(x, 0, z), _q.setFromEuler(_e.set(0, r() * 7, 0)), _s.set(s, s, s))); ervas.setColorAt(n++, _c.setHSL(0.14 + r() * 0.1, 0.35, 0.45 + r() * 0.4)); }
	ervas.count = n; ervas.receiveShadow = true; ervas.frustumCulled = false; vila3d.add(ervas);
	// flores do campo, em manchas
	const F = new Molde(); for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * 0.07 * i, z = Math.sin(a) * 0.07 * i, y = 0.13 + i * 0.03; F.cil('#4f6a2c', x, 0, z, 0.006, 0.006, y, {}, 3); for (let k = 0; k < 5; k++) F.face('#ffffff', [[x, y, z], [x + Math.cos(k * 1.257) * 0.045, y + 0.012, z + Math.sin(k * 1.257) * 0.045], [x + Math.cos(k * 1.257 + 0.9) * 0.045, y + 0.012, z + Math.sin(k * 1.257 + 0.9) * 0.045]].reverse(), [[0, 0], [1, 0], [0, 1]]); F.bola('#e0b030', x, y + 0.01, z, 0.014, {}, 5); }
	const flores = new THREE.InstancedMesh(F.geo(), vento(mat({ side: THREE.DoubleSide }), 0.3), ALTA ? 620 : 260); let m = 0; for (let i = 0; i < 9000 && m < flores.count; i++) { const cx = r() * LARG, cz = r() * ALT, cor = ['#e8e4dc', '#e0c050', '#c86a8a', '#8a7ad0', '#d8583a'][Math.floor(r() * 5)]; for (let k = 0; k < 9 && m < flores.count; k++) { const x = cx + (r() - 0.5) * 2.2, z = cz + (r() - 0.5) * 2.2; if (x < 0 || z < 0 || x >= LARG || z >= ALT || chaoEm(Math.floor(x), Math.floor(z)) !== RELVA) continue; const s = 0.8 + r() * 0.6; flores.setMatrixAt(m, _m4.compose(_v.set(x, 0, z), _q.setFromEuler(_e.set(0, r() * 7, 0)), _s.set(s, s, s))); flores.setColorAt(m++, _c.set(cor)); } } flores.count = m; flores.frustumCulled = false; flores.receiveShadow = true; vila3d.add(flores);
}

// --- Edifícios
const edificios3d = {};
const texPlaca = (t, cor) => telaTextura(512, 112, (c, w, h) => { c.fillStyle = tom(cor, -0.62); c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a65a'; c.lineWidth = 5; c.strokeRect(9, 9, w - 18, h - 18); c.fillStyle = '#efd9a0'; c.textAlign = 'center'; c.textBaseline = 'middle'; let k = 62; do c.font = `600 ${k}px "Grenze Gotisch", Georgia, serif`; while (c.measureText(t).width > w - 60 && --k > 20); c.fillText(t, w / 2, h / 2 + 3); }, false);
function criarEdificio(id) {
	const e = EDIFICIOS[id], [x0, z0, w, h] = e.rect, g = new THREE.Group(), x1 = x0 + w, z1 = z0 + h, H = { taberna: 2.5, arena: 2.6, capela: 2.9 }[e.tipo] || 2.15, sagrado = e.tipo === 'capela', cor = e.cor, r = semente(hash(id)), [px] = portas[id];
	const base = new Molde(), topo = new Molde(), telh = new Molde(), ferro = new Molde(), vid = new Molde(), pare = sagrado ? '#8f897e' : tom(['#d8c9a8', '#cdbb9b', '#d9d0bd', '#c4b08c'][hash(id) % 4], -0.06), barra = tom(cor, -0.25), G = 0.26, B = 0.42, madeira = '#4a3020';
	const mp = sagrado ? MAT.pedra : MAT.parede;
	// paredes de trás (norte e poente) ficam; as da frente (sul e nascente) recortam-se quando se entra
	const parede = (M, x, z, lw, ld, y, a, c = pare) => M.caixa(c, x, y, z, lw, a, ld, { uv: 0.4 });
	parede(base, (x0 + x1) / 2, z0 + G / 2, w, G, 0, H); parede(base, x0 + G / 2, (z0 + z1) / 2, G, h, 0, H);
	const segS = [[x0, px], [px + 1, x1]];
	for (const [a, b] of segS) { parede(base, (a + b) / 2, z1 - G / 2, b - a, G, 0, B, barra); parede(topo, (a + b) / 2, z1 - G / 2, b - a, G, B, H - B); }
	parede(base, x1 - G / 2, (z0 + z1) / 2, G, h, 0, B, barra); parede(topo, x1 - G / 2, (z0 + z1) / 2, G, h, B, H - B); parede(topo, px + 0.5, z1 - G / 2, 1, G, 1.75, H - 1.75);
	base.caixa(barra, (x0 + x1) / 2, 0, z0 - 0.01, w + 0.04, B, 0.05).caixa(barra, x0 - 0.01, 0, (z0 + z1) / 2, 0.05, B, h);
	// traves de madeira ou cunhais de pedra
	const viga = (M, x, y, z, a, b, c) => M.caixa(sagrado ? '#6d685f' : madeira, x, y, z, a, b, c);
	for (const x of [x0 + 0.1, x1 - 0.1]) viga(topo, x, B, z1 + 0.01, 0.22, H - B, 0.07);
	for (const z of [z0 + 0.1, z1 - 0.1]) viga(topo, x1 + 0.01, B, z, 0.07, H - B, 0.22);
	if (!sagrado) { viga(topo, (x0 + x1) / 2, H - 0.14, z1 + 0.02, w, 0.14, 0.08); viga(topo, x1 + 0.02, H - 0.14, (z0 + z1) / 2, 0.08, 0.14, h); }
	// porta
	for (const k of [0.04, 0.96]) viga(topo, px + k, 0, z1 + 0.02, 0.12, 1.8, 0.12); viga(topo, px + 0.5, 1.75, z1 + 0.02, 1.16, 0.14, 0.14); base.caixa('#6b6358', px + 0.5, 0, z1 + 0.12, 1.1, 0.06, 0.36); topo.caixa(tom(cor, -0.35), px + 0.1, 0.03, z1 + 0.3, 0.07, 1.68, 0.72);
	// janelas a sul e a nascente
	const janela = (x, z, sul) => { const [a, d] = sul ? [0.62, 0.06] : [0.06, 0.62], y = 0.78, hh = sagrado ? 1.35 : 0.78; topo.caixa(madeira, x, y - 0.06, z, a + (sul ? 0.14 : 0.02), 0.06, d + (sul ? 0.08 : 0.14)).caixa(madeira, x, y + hh, z, a + (sul ? 0.12 : 0), 0.06, d + (sul ? 0 : 0.12)); for (const k of [-1, 1]) topo.caixa(madeira, x + (sul ? k * 0.34 : 0), y, z + (sul ? 0 : k * 0.34), sul ? 0.06 : d === 0.62 ? 0.06 : 0.06, hh, 0.06); vid.caixa(sagrado ? (r() < 0.5 ? '#a33a4a' : '#3a5aa3') : '#ffffff', x + (sul ? 0 : 0.0), y, z, sul ? 0.6 : 0.05, hh, sul ? 0.05 : 0.6); topo.caixa(madeira, x + (sul ? 0 : 0.02), y, z + (sul ? 0.02 : 0), sul ? 0.035 : 0.05, hh, sul ? 0.05 : 0.035).caixa(madeira, x + (sul ? 0 : 0.02), y + hh * 0.5, z + (sul ? 0.02 : 0), sul ? 0.6 : 0.05, 0.035, sul ? 0.05 : 0.6);
		if (!sagrado) { for (const k of [-1, 1]) topo.caixa(tom(cor, -0.3), x + (sul ? k * 0.5 : 0.02), y - 0.02, z + (sul ? 0.02 : k * 0.5), sul ? 0.26 : 0.05, hh + 0.05, sul ? 0.05 : 0.26); if (r() < 0.55) for (let i = 0; i < 5; i++) topo.rocha(['#a83a4a', '#d8b35a', '#c26a8a'][i % 3], x + (sul ? (i - 2) * 0.12 : 0.1), y - 0.0, z + (sul ? 0.1 : (i - 2) * 0.12), 0.055); } };
	for (let i = 0; i < w; i++) if (Math.abs(x0 + i - px) % 2 === 0 && x0 + i !== px && i > 0 && i < w - 1 || w > 8 && (i === 1 || i === w - 2)) janela(x0 + i + 0.5, z1 + 0.01, true);
	for (let i = 1; i < h - 1; i += 2) janela(x1 + 0.01, z0 + i + 0.5, false);
	// telhado de quatro águas (duas na capela)
	const o = 0.34, a = x0 - o, b = x1 + o, c = z0 - o, d = z1 + o, y = H - 0.04, W = b - a, D = d - c, deitado = W >= D, alt = Math.min(W, D) * (sagrado ? 0.62 : 0.36), rec = sagrado ? 0 : Math.min(W, D) * 0.4;
	const T1 = deitado ? [a + rec, y + alt, (c + d) / 2] : [(a + b) / 2, y + alt, c + rec], T2 = deitado ? [b - rec, y + alt, (c + d) / 2] : [(a + b) / 2, y + alt, d - rec], ct = tom(cor, 0.12), e2 = 0.45;
	const agua_ = (p, larg, comp) => telh.face(ct, p, p.length === 4 ? [[0, 0], [larg * e2, 0], [(larg - rec) * e2, comp * e2], [rec * e2, comp * e2]] : [[0, 0], [larg * e2, 0], [larg / 2 * e2, comp * e2]]);
	const cS = Math.hypot(D / 2, alt), cE = Math.hypot(rec || 0.01, alt), P1 = [a, y, d], P2 = [b, y, d], P3 = [b, y, c], P4 = [a, y, c];
	if (deitado) { agua_([P1, P2, T2, T1], W, cS); agua_([P3, P4, T1, T2], W, cS); agua_([P2, P3, T2], D, cE); agua_([P4, P1, T1], D, cE); }
	else { const c2 = Math.hypot(W / 2, alt); agua_([P2, P3, T1, T2], D, c2); agua_([P4, P1, T2, T1], D, c2); agua_([P1, P2, T2], W, cE); agua_([P3, P4, T1], W, cE); }
	telh.caixa(tom(cor, -0.4), (a + b) / 2, y - 0.1, (c + d) / 2, W - 0.04, 0.1, D - 0.04); telh.caixa(tom(cor, -0.25), (T1[0] + T2[0]) / 2, y + alt - 0.05, (T1[2] + T2[2]) / 2, Math.abs(T2[0] - T1[0]) + 0.14, 0.12, Math.abs(T2[2] - T1[2]) + 0.14);
	const cham = [x0 + w * 0.76, y + alt * 0.4, z0 + h * 0.3];
	if (sagrado) { // campanário
		const cx = (x0 + x1) / 2, cz = z1 - 0.9; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) topo.caixa('#7d776c', cx + i * 0.5, y + 1, cz + j * 0.5, 0.26, 2.6, 0.26); topo.caixa('#7d776c', cx, y + 0.9, cz, 1.3, 1, 1.3).caixa('#7d776c', cx, y + 3.4, cz, 1.4, 0.18, 1.4); ferro.cil('#6b5426', cx, y + 2.3, cz, 0.32, 0.12, 0.45, {}, 12).caixa('#22242a', cx, y + 4.8, cz, 0.06, 0.8, 0.06).caixa('#22242a', cx, y + 5.25, cz, 0.42, 0.06, 0.06); telh.cil(ct, cx, y + 3.58, cz, 1.05, 0.02, 1.4, { ry: Math.PI / 4 }, 4);
	} else topo.caixa('#7a6a58', cham[0], y + alt * 0.1, cham[2], 0.5, alt * 0.75 + 0.55, 0.5).caixa('#4a4038', cham[0], y + alt * 0.85 + 0.5, cham[2], 0.62, 0.1, 0.62);
	if (e.tipo === 'arena') for (const k of [-3.2, 3.2]) topo.caixa('#7a1f1c', px + 0.5 + k, 0.9, z1 + 0.1, 0.6, 1.3, 0.03).caixa('#c9a24a', px + 0.5 + k, 1.4, z1 + 0.12, 0.26, 0.26, 0.03, { rz: 0.78 });
	if (e.abre !== undefined || e.tipo === 'venda') for (let i = 0; i < 6; i++) topo.caixa(i % 2 ? '#d9cdb2' : tom(cor, 0.05), px - 0.75 + i * 0.5, 1.72, z1 + 0.42, 0.5, 0.04, 0.82, { rx: 0.38 });
	const hera = new Molde(); if (e.tipo === 'casa' || sagrado || ['biblioteca', 'taberna', 'escola'].includes(id)) { const q = semente(hash(id) + 3), lado = (x, z, nx, nz) => { for (let i = 0; i < 46; i++) { const t = q(), u = (q() - 0.5) * (0.35 + t * 1.5), y = t * (H - 0.1), g = 0.07 + q() * 0.05; hera.ramo(tom(['#3f5a26', '#4f6a2c', '#5a5a24'][i % 3], (q() - 0.5) * 0.3), x + (nz ? u : g), y + 0.08, z + (nx ? u : g), 0.13 + q() * 0.06, [nx * 0.9 + 0.1, 0.45, nz * 0.9 + 0.1], q); } }; lado(x1 - 0.5, z1, 0, 1); lado(x1, z1 - 0.7, 1, 0); }
	const mats = { topo: mp.clone(), telha: MAT.telha.clone(), ferro: MAT.metal.clone(), vidro: new THREE.MeshStandardMaterial({ color: '#1b2630', emissive: '#ffb04a', emissiveIntensity: 0, roughness: 0.12, envMap: AMBIENTE, envMapIntensity: 0.8, vertexColors: sagrado }), hera: vento(MAT.folha.clone(), 0.01) };
	const pesas = [topo.malha(mats.topo), telh.malha(mats.telha), vid.malha(mats.vidro, false)]; if (!ferro.vazio) pesas.push(ferro.malha(mats.ferro)); if (!hera.vazio) pesas.push(hera.malha(mats.hera));
	const placa = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.5), new THREE.MeshStandardMaterial({ map: texPlaca(e.nome, cor), roughness: 0.7, emissive: '#ffffff', emissiveIntensity: 0.12 })); placa.material.emissiveMap = placa.material.map; placa.position.set(px + 0.5, H + 0.2, z1 + 0.4); placa.rotation.x = -0.22; placa.visible = e.tipo !== 'casa'; pesas.push(placa); mats.placa = placa.material;
	for (const m of Object.values(mats)) m.transparent = false;
	g.add(base.malha(mp), ...pesas); vila3d.add(g);
	edificios3d[id] = { g, pesas, mats, placa, cham: sagrado || ['arena', 'venda'].includes(e.tipo) ? null : { x: cham[0], y: y + alt * 0.85 + 0.65, z: cham[2] }, centro: { x: (x0 + x1) / 2, z: (z0 + z1) / 2 }, porta: { x: px + 0.5, z: z1 + 0.6 }, H, op: 1 };
	if (e.tipo === 'taberna') brilhos.push({ x: px - 0.5, y: 1.5, z: z1 + 0.4, r: 5, f: 6, cor: '#ff5a3a', noite: true }, { x: px + 1.5, y: 1.5, z: z1 + 0.4, r: 5, f: 0, cor: '#ff5a3a', noite: true });
	if (sagrado) brilhos.push({ x: px - 0.3, y: 1.2, z: z1 + 0.3, r: 5, f: 5, cor: '#7dffa0', noite: true });
}
for (const id in EDIFICIOS) criarEdificio(id);
function mudarPlaca(id) { const e = edificios3d[id], t = nomeDaLoja(id); if (e.nome === t) return; e.nome = t; const m = e.placa.material; m.map.dispose(); m.map = m.emissiveMap = texPlaca(t, lojas[id].tipo ? TIPOS_LOJA[lojas[id].tipo].cor : EDIFICIOS[id].cor); m.needsUpdate = true; }

// --- Catacumbas: refaz-se a malha de cada vez que se desce
let criptaFeita = 0, brilhosCripta = [], baus3d = [];
function montarCripta() {
	if (criptaFeita === cripta.versao) return; criptaFeita = cripta.versao;
	cripta3d.traverse(o => o.geometry && !Object.values(PECAS).includes(o.geometry) && o.geometry.dispose()); cripta3d.clear(); brilhosCripta = []; baus3d = [];
	const C = new Molde(), P = new Molde(), S = new Molde(), F = new Molde(), W = new Molde(), chaoC = (x, y) => chaoEm(x, y) === LAJE, r = semente(cripta.versao * 99 + 1), UV = [[0, 0], [0, 0.25], [0.25, 0.25], [0.25, 0]];
	const tinta = ['#8d8790', '#8a7f74', '#76858a', '#8c7078'][(cripta.piso - 1) % 4];
	for (let y = CRIPTA_Y - 1; y < GRELHA; y++) for (let x = 0; x < CRIPTA_L + 4; x++) {
		if (chaoC(x, y)) { const a = Math.floor(r() * 4) / 4, b = Math.floor(r() * 4) / 4; C.face(tom(tinta, -r() * 0.22), [[x, 0, y], [x, 0, y + 1], [x + 1, 0, y + 1], [x + 1, 0, y]], UV.map(([u, v]) => [u + a, v + b])); continue; }
		let junto = false, tapa = false; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (chaoC(x + i, y + j)) { junto = true; if (i <= 0 && j <= 0) tapa = true; }
		if (!junto) continue;
		const h = tapa ? 0.34 : 1.9 + r() * 0.12; P.caixa(tom(tinta, -0.12 - r() * 0.15), x + 0.5, 0, y + 0.5, 1, h, 1, { uv: 0.5 }); P.caixa(tapa ? '#2a262c' : '#141217', x + 0.5, h, y + 0.5, 1.02, 0.05, 1.02);
	}
	for (const d of cripta.decor) {
		const x = d.x + 0.5, z = d.y + 0.5;
		if (d.t === 'pilar') P.caixa(tinta, x, 0, z, 0.8, 0.22, 0.8).cil(tinta, x, 0.2, z, 0.28, 0.25, 1.5, {}, 10).caixa(tinta, x, 1.65, z, 0.74, 0.2, 0.74);
		if (d.t === 'caixao') P.caixa(tom(tinta, 0.05), x, 0, z, 0.72, 0.5, 0.98).caixa(tom(tinta, 0.2), x + 0.08, 0.5, z, 0.78, 0.12, 1.02, { ry: 0.14 }).caixa(tom(tinta, -0.2), x + 0.08, 0.62, z, 0.08, 0.04, 0.6, { ry: 0.14 }).caixa(tom(tinta, -0.2), x + 0.08, 0.62, z - 0.12, 0.34, 0.04, 0.08, { ry: 0.14 });
		if (d.t === 'ossos') { for (let i = 0; i < 6; i++) S.cil('#b8ae92', x + (r() - 0.5) * 0.6, 0.02, z + (r() - 0.5) * 0.6, 0.022, 0.022, 0.3, { rx: Math.PI / 2, ry: r() * 6 }, 5); S.bola('#c9bfa2', x + 0.1, 0.09, z, 0.09, {}, 8).bola('#0c0808', x + 0.07, 0.1, z + 0.08, 0.022, {}, 6).bola('#0c0808', x + 0.13, 0.1, z + 0.08, 0.022, {}, 6); }
		if (d.t === 'velas') { for (let i = 0; i < 5; i++) S.cil('#d8ccb0', x + (r() - 0.5) * 0.4, 0, z + (r() - 0.5) * 0.4, 0.04, 0.035, 0.08 + r() * 0.2, {}, 7); brilhosCripta.push({ x, y: 0.35, z, r: 4, f: 3, cor: '#ff9a3a', chama: 0.5 }); }
	}
	for (const t of cripta.tochas) { const x = t.x * U + (t.lado === 'o' ? 0.12 : 0), z = t.y * U + (t.lado === 'n' ? 0.12 : 0); F.cil('#2a2420', x, 1.0, z, 0.03, 0.055, 0.42, {}, 6).cil('#5a4a3a', x, 1.36, z, 0.06, 0.09, 0.09, {}, 8); brilhosCripta.push({ x, y: 1.55, z, r: 6.5, f: 7, cor: '#ffa45a', chama: 1 }); }
	const esc = (p, desce) => { const x = p.x * U, z = p.y * U; if (desce) { P.caixa(tinta, x, 0, z - 0.72, 1.7, 0.2, 0.2).caixa(tinta, x - 0.8, 0, z, 0.2, 0.2, 1.5).caixa(tinta, x + 0.8, 0, z, 0.2, 0.2, 1.5); S.caixa('#010101', x, 0.004, z, 1.4, 0.02, 1.3); for (let i = 0; i < 4; i++) P.caixa(tom(tinta, -0.2 - i * 0.2), x, 0.012, z + 0.52 - i * 0.26, 1.38, 0.03, 0.2); brilhosCripta.push({ x, y: 0.5, z, r: 5, f: 5, cor: '#ff4a2a' }); } else { for (let i = 0; i < 4; i++) P.caixa(tom(tinta, 0.1), x, i * 0.17, z - 0.1 - i * 0.24, 1.2, 0.17, 0.26); brilhosCripta.push({ x, y: 1.4, z: z - 0.7, r: 6, f: 7, cor: '#8fc4ff' }); } };
	esc(cripta.entrada, false); esc(cripta.saida, true);
	for (const [M, m] of [[C, MAT.laje], [P, MAT.pedra], [S, MAT.liso], [F, MAT.metal], [W, MAT.madeira]]) if (!M.vazio) cripta3d.add(M.malha(m));
	for (const b of cripta.baus) { const g = grupo(cripta3d, b.x * U, 0, b.y * U), t = grupo(g, 0, 0.36, -0.22); g.add(new Molde().caixa('#5a3820', 0, 0, 0, 0.72, 0.36, 0.44).caixa('#b8923f', 0, 0.1, 0.225, 0.12, 0.16, 0.02).caixa('#3a3c42', -0.28, 0, 0, 0.06, 0.37, 0.46).caixa('#3a3c42', 0.28, 0, 0, 0.06, 0.37, 0.46).malha(MAT.liso)); t.add(new Molde().cil('#6b4528', 0, -0.36, 0.22, 0.22, 0.22, 0.72, { rz: Math.PI / 2, ex: 1 }, 14).malha(MAT.liso)); baus3d.push({ b, t }); }
}

// --- Luzes: sol/lua, céu, um punhado de lâmpadas que saltam para as fontes mais próximas e a tocha de quem controlas
const ceu = new THREE.HemisphereLight('#ffffff', '#443322', 1), sol = new THREE.DirectionalLight('#fff', 2); cena.add(ceu, sol, sol.target);
sol.castShadow = true; sol.shadow.mapSize.set(ALTA ? 2048 : 1024, ALTA ? 2048 : 1024); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.035;
const lampadas = Array.from({ length: ALTA ? 8 : 4 }, () => { const l = new THREE.PointLight('#ffb561', 0, 8, 1.6); cena.add(l); return l; });
const tocha = new THREE.PointLight('#ffc79a', 0, 9, 1.3); cena.add(tocha); if (ALTA) { tocha.castShadow = true; tocha.shadow.mapSize.set(512, 512); tocha.shadow.bias = -0.004; tocha.shadow.normalBias = 0.05; tocha.shadow.camera.near = 0.2; tocha.shadow.camera.far = 10; tocha.shadow.autoUpdate = false; }
const fatorNoite = h => h < 12 ? 1 - suave(5, 7.5, h) : suave(18, 20.5, h), fatorOuro = h => Math.max(0, 1 - Math.abs(h - 18.3) / 2.1, 1 - Math.abs(h - 7) / 1.6);
const mistura = (a, b, t) => _c.set(a).lerp(new THREE.Color(b), t);
const cam = { x: 35 * T, y: 21 * T, d: 46, alvoH: 17, giro: 0, treme: 0, dx: 0, dy: 0 };

// --- Partículas e halos
const NP = 900, part = { i: 0, v: new Float32Array(NP * 3), t: new Float32Array(NP), t0: new Float32Array(NP), gr: new Float32Array(NP), tm: new Float32Array(NP), al: new Float32Array(NP) };
const matPontos = extra => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { esc: { value: 600 } }, vertexShader: 'attribute float tam;attribute vec4 cor4;varying vec4 c;uniform float esc;void main(){c=cor4;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=tam*esc/-p.z;}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.);gl_FragColor=vec4(c.rgb*c.a*a,a*c.a);}', ...extra });
const nuvem = (n, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('cor4', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('tam', new THREE.BufferAttribute(new Float32Array(n), 1)); const p = new THREE.Points(g, m); p.frustumCulled = false; cena.add(p); return p; };
const pPart = nuvem(NP, matPontos()), pHalo = nuvem(160, matPontos());
const pEscuro = nuvem(200, matPontos({ blending: THREE.NormalBlending, fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.2,d);gl_FragColor=vec4(c.rgb,a*c.a);}' })); // sangue, fumo, pó
const esc_ = { i: 0, v: new Float32Array(600), t: new Float32Array(200), t0: new Float32Array(200), gr: new Float32Array(200), tm: new Float32Array(200), al: new Float32Array(200) };
function emitir(escuro, x, y, z, vx, vy, vz, vida, tam, cor, gr = 0, alfa = 1) {
	const p = escuro ? pEscuro : pPart, s = escuro ? esc_ : part, n = s.t.length, i = s.i = (s.i + 1) % n, a = p.geometry.attributes; a.position.setXYZ(i, x, y, z); _c.set(cor); a.cor4.setXYZW(i, _c.r, _c.g, _c.b, alfa); s.v.set([vx, vy, vz], i * 3); s.t[i] = s.t0[i] = vida; s.gr[i] = gr; s.tm[i] = tam; s.al[i] = alfa;
}
function moverParticulas(dt) {
	for (const [p, s] of [[pPart, part], [pEscuro, esc_]]) { const a = p.geometry.attributes, P = a.position.array, C = a.cor4.array, Z = a.tam.array; for (let i = 0; i < s.t.length; i++) { if (s.t[i] <= 0) { Z[i] = 0; continue; } s.t[i] -= dt; const k = Math.max(0, s.t[i] / s.t0[i]); s.v[i * 3 + 1] -= s.gr[i] * dt; for (let j = 0; j < 3; j++) P[i * 3 + j] += s.v[i * 3 + j] * dt; if (P[i * 3 + 1] < 0.03 && s.gr[i] > 0) { P[i * 3 + 1] = 0.03; s.v[i * 3] *= 0.8; s.v[i * 3 + 2] *= 0.8; } C[i * 4 + 3] = s.al[i] * Math.min(1, k * 1.6); Z[i] = s.tm[i] * (s.gr[i] < 0 ? 1.6 - k * 0.8 : 0.5 + k * 0.5); } for (const n in a) a[n].needsUpdate = true; }
}
const aneis = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.t = 0; cena.add(m); return m; });
function anel(x, z, r, cor, dur = 0.45, f = 2) { const a = aneis.find(q => q.t <= 0) || aneis[0]; a.t = a.t0 = dur; a.r = r; a.material.color.set(cor).multiplyScalar(f); a.position.set(x, 0.08, z); a.visible = true; }
let clarao = { t: 0, x: 0, z: 0, cor: '#fff', f: 0 };
function efeito(nome, sx, sy) {
	const x = sx * U, z = sy * U, R = Math.random, muitos = (n, f) => { for (let i = 0; i < n; i++) f(R() * 6.28, R()); };
	switch (nome) {
		case 'sangue': return muitos(9, (a, k) => emitir(true, x, 0.95, z, Math.cos(a) * (0.6 + k * 1.6), 1 + R() * 1.8, Math.sin(a) * (0.6 + k * 1.6), 0.6 + k * 0.5, 0.09 + R() * 0.09, '#4a0606', 8, 0.95));
		case 'suor': return muitos(6, (a, k) => emitir(false, x, 1.35, z, Math.cos(a) * 1.5, 1 + k * 2, Math.sin(a) * 1.5, 0.4, 0.07, '#cfe6ff', 7));
		case 'cinza': return muitos(22, (a, k) => emitir(true, x + Math.cos(a) * k * 0.3, 0.2 + R(), z + Math.sin(a) * k * 0.3, Math.cos(a) * 0.4, 0.4 + R() * 0.8, Math.sin(a) * 0.4, 0.9 + k * 0.6, 0.3, '#2a2326', -0.2, 0.5)), muitos(8, (a, k) => emitir(false, x, 0.7, z, Math.cos(a), 1 + k * 2, Math.sin(a), 0.8, 0.09, '#ff6a2a', 1));
		case 'explosao': clarao = { t: 0.3, x, z, cor: '#ff8a34', f: 26 }; anel(x, z, 1.5, '#ff7a2a', 0.35); return muitos(26, (a, k) => emitir(false, x, 0.8, z, Math.cos(a) * (1 + k * 3.4), (R() - 0.2) * 3.4, Math.sin(a) * (1 + k * 3.4), 0.3 + k * 0.4, 0.16 + R() * 0.24, R() < 0.5 ? '#ff7a1c' : '#ffc04a', 2));
		case 'rodopio': anel(x, z, 2.1, '#ffd9a0', 0.32, 1.6); return muitos(26, a => emitir(false, x + Math.cos(a) * 1.5, 0.8, z + Math.sin(a) * 1.5, -Math.sin(a) * 4, 0.3, Math.cos(a) * 4, 0.32, 0.13, '#ffd9a0'));
		case 'gelo': clarao = { t: 0.5, x, z, cor: '#6ac0ff', f: 30 }; anel(x, z, 3.7, '#6ac8ff', 0.6); anel(x, z, 2.4, '#b8ecff', 0.45); return muitos(60, (a, k) => emitir(false, x, 0.3, z, Math.cos(a) * (2 + k * 5), R() * 1.4, Math.sin(a) * (2 + k * 5), 0.5 + R() * 0.4, 0.2, '#8fd8ff', 1));
		case 'nivel': clarao = { t: 0.9, x, z, cor: '#ffd36a', f: 34 }; anel(x, z, 2.4, '#ffd36a', 0.9); return muitos(70, (a, k) => emitir(false, x + Math.cos(a) * 0.6, k * 0.4, z + Math.sin(a) * 0.6, 0, 1.5 + R() * 3, 0, 0.8 + R() * 0.7, 0.13, '#ffd36a'));
		case 'cura': return muitos(26, (a, k) => emitir(false, x + Math.cos(a) * 0.4, k, z + Math.sin(a) * 0.4, 0, 1 + R(), 0, 0.8, 0.12, '#ff4a3a'));
		case 'sombra': return muitos(20, (a, k) => emitir(true, x + Math.cos(a) * 0.3, 0.05, z + Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0.6 + k * 1.4, Math.sin(a) * 0.3, 1, 0.34, '#120a16', -0.2, 0.7)), muitos(8, (a, k) => emitir(false, x, 0.2, z, Math.cos(a) * 0.5, 1 + k * 2, Math.sin(a) * 0.5, 0.8, 0.1, '#7dff9a'));
		case 'impacto': anel(x, z, 1.9, '#ffb06a', 0.35); return muitos(20, (a, k) => emitir(true, x, 0.1, z, Math.cos(a) * (1 + k * 2), 0.5 + R(), Math.sin(a) * (1 + k * 2), 0.7, 0.34, '#4a4038', 0.6, 0.6));
		case 'ouro': return muitos(26, (a, k) => emitir(false, x, 0.5, z, Math.cos(a) * 1.2, 1.5 + k * 2.2, Math.sin(a) * 1.2, 0.8, 0.1, '#ffd36a', 5));
		case 'rasto': return muitos(4, () => emitir(true, x + (R() - 0.5) * 0.3, 0.1 + R() * 0.5, z + (R() - 0.5) * 0.3, 0, 0.3, 0, 0.45, 0.32, '#6b5f54', -0.2, 0.4));
	}
}
const tremer = n => { cam.treme = Math.max(cam.treme, n); };

// --- Gente, bestas, saque e carros
const bonecos = new Map(), saque3d = new Map(), tiros3d = [], carros3d = jogoCarros => jogoCarros.map(c => { const g = criarCarro(c.cor); vila3d.add(g); return g; });
let carros = [];
const pose = { };
function arranjarBoneco(e, tipo, d) { let b = bonecos.get(e); if (!b) { b = criarBoneco(d, tipo); bonecos.set(e, b); vivos.add(b.raiz); } b.visto = true; return b; }
function rodar(b, dir, dt) { const a = Math.atan2(dir.x, dir.y); if (b.ang === undefined) b.ang = a; b.ang += difAng(b.ang, a) * Math.min(1, dt * 14); b.raiz.rotation.y = b.ang; }
function desenharGente(dt, t, zonaCripta) {
	for (const b of bonecos.values()) b.visto = false;
	for (const h of jogo.gente) {
		if (h.escondida || h.carro || naCripta(h) !== zonaCripta) { const b = bonecos.get(h); if (b) { b.visto = true; b.raiz.visible = false; } continue; }
		const b = arranjarBoneco(h, 'gente', h.d), tp = h.estado === FAZER && h.ponto ? h.ponto.tipo : '', luta = emCombate(h) || zonaCripta || jogo.duelo && h === jogo.corpo, ed = edificioEm(h);
		b.raiz.visible = jogo.interior ? ed === jogo.interior : !(ed && edificios3d[ed].op > 0.97);
		const pal = ['palco', 'danca'].includes(tp) || ed === 'taberna' && 'PpD'.includes((moveis.find(m => m.x === cel(h.x) && m.y === cel(h.y)) || { l: '.' }).l) ? 0.16 : ed === 'arena' && noRingue(h) ? 0.05 : 0;
		b.raiz.position.set(h.x * U, pal, h.y * U + (tp === 'cama' ? 0.12 : 0)); rodar(b, tp === 'treino' ? { x: 0, y: 1 } : h.dir, dt);
		const arma = h.equip.arma, chave = arma && luta && !jogo.duelo ? arma.forma + arma.rar : '';
		if (b.chave !== chave) { b.chave = chave; if (b.arma) b.mao.remove(b.arma); b.arma = chave ? criarArma(arma.forma, ['#9aa0a8', '#8fa4e0', '#e0c866', '#ff9a4a'][arma.rar]) : null; if (b.arma) b.mao.add(b.arma); if (b.bengala) b.bengala.visible = !chave; }
		h.giro = Math.max(0, (h.giro || 0) - dt * 2.8);
		Object.assign(pose, { anda: h.anda, passo: h.passo, corre: h.corre || h.investida, dorme: tp === 'cama', sentado: ['convivio', 'comer', 'lazer', 'aula'].includes(tp), come: tp === 'comer', palmas: jogo.evento && jogo.evento.local === ed && tp === 'convivio', trabalha: tp === 'trabalho', rega: ['horta', 'jardim'].includes(tp), canta: tp === 'palco', danca: tp === 'danca', treina: tp === 'treino', guarda: luta && !chave, golpe: h.golpe, lado: h.golpeLado, arma: !!chave, morto: jogo.duelo && jogo.duelo.fim && h.vida <= 0 && h === jogo.corpo ? 1 : 0, giro: h.giro, dorido: h.dorido, carga: 0, fala: h.falaT > 0 && !h.anda });
		b.luz = h === rato.alvo ? 0.09 : 0; animarBoneco(b, pose, t);
	}
	for (const m of jogo.monstros) {
		if (naCripta(m) !== zonaCripta) continue;
		const b = arranjarBoneco(m, m.tipo, m.d || { nome: m.id }); b.raiz.visible = zonaCripta ? cripta.visto[idx(cel(m.x), cel(m.y))] === 1 : !jogo.interior || edificioEm(m) === jogo.interior; b.raiz.position.set(m.x * U, m.ringue ? 0.05 : 0, m.y * U); rodar(b, m.dir, dt);
		Object.assign(pose, { anda: m.anda, passo: m.passo, corre: m.tipo === 'carnical', dorme: false, sentado: false, come: false, palmas: false, trabalha: false, rega: false, canta: false, danca: false, treina: false, guarda: m.ringue, golpe: m.golpe, lado: 1, arma: !m.ringue, morto: m.vida <= 0 ? Math.max(0.01, m.ringue ? 1 - Math.max(0, (jogo.duelo && jogo.duelo.fim || 0) - 1.6) / 0.8 : m.morto) : 0, giro: 0, dorido: m.dorido + (m.gelo > 0 ? 0 : 0), carga: m.carga, fala: false });
		b.luz = m === rato.alvo ? 0.12 : 0; animarBoneco(b, pose, t); if (m.gelo > 0) b.m.emissive.setRGB(0.05, 0.2, 0.4);
	}
	for (const [e, b] of bonecos) if (!b.visto) { vivos.remove(b.raiz); b.raiz.traverse(o => { if (o.geometry && !Object.values(PECAS).includes(o.geometry)) o.geometry.dispose(); }); b.m.dispose(); bonecos.delete(e); }
	// saque no chão
	for (const i of jogo.chao) if (!saque3d.has(i)) { const M = new Molde(), g = new THREE.Group(); if (i.ouro) for (let k = 0; k < 7; k++) M.cil('#d8a83a', (Math.random() - 0.5) * 0.22, k * 0.014, (Math.random() - 0.5) * 0.2, 0.05, 0.05, 0.016, {}, 10); else if (i.pocao) M.bola('#b01c1c', 0, 0.09, 0, 0.085).cil('#d8ccb0', 0, 0.15, 0, 0.03, 0.03, 0.08, {}, 8); else if (i.item.slot === 'arma') { g.add(criarArma(i.item.forma)); g.children[0].position.y = 0.05; } else if (i.item.slot === 'corpo') M.caixa('#5a4030', 0, 0, 0, 0.36, 0.1, 0.3).caixa('#8a6a4a', 0, 0.1, 0, 0.2, 0.05, 0.2); else M.juntar(peca('anel3', () => new THREE.TorusGeometry(1, 0.3, 6, 14)), '#d8b35a', 0, 0.09, 0, { sx: 0.07, sy: 0.07, sz: 0.07 }); if (!M.vazio) g.add(M.malha(MAT.metal)); g.position.set(i.x * U, 0.02, i.y * U); g.rotation.y = Math.random() * 6; cena.add(g); saque3d.set(i, g); }
	for (const [i, g] of saque3d) { if (!jogo.chao.includes(i)) { cena.remove(g); saque3d.delete(i); continue; } g.visible = !jogo.interior || edificioEm(i) === jogo.interior; g.position.y = 0.03 + Math.max(0, Math.sin(Math.min(1, i.t * 2.5) * Math.PI)) * 0.7; if (i.item && i.item.rar > 1 && Math.random() < dt * 14) emitir(false, i.x * U + (Math.random() - 0.5) * 0.2, 0.1, i.y * U, 0, 1.4, 0, 1, 0.14, RARIDADES[i.item.rar].cor); }
}

// --- Pós-processamento: brilho, cor, vinheta
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), cenaQ = new THREE.Scene(); quad.frustumCulled = false; cenaQ.add(quad);
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', passo_ = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;' + fs, uniforms: u, depthTest: false, depthWrite: false });
const alvoRT = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, ...o }), rtC = alvoRT({ samples: ALTA ? 4 : 2 }), rtO = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), rtA = alvoRT({ depthBuffer: false }), rtB = alvoRT({ depthBuffer: false }), rtD = alvoRT({ depthBuffer: false }), rtE = alvoRT({ depthBuffer: false });
const mBrilho = passo_('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2)c+=min(texture2D(t,v+p*vec2(i,j)).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.7,l),1.);}', { t: { value: null }, p: { value: new THREE.Vector2() } });
const mBorra = passo_('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+p*1.385).rgb+texture2D(t,v-p*1.385).rgb)*.316;c+=(texture2D(t,v+p*3.231).rgb+texture2D(t,v-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, p: { value: new THREE.Vector2() } });
const mFim = passo_('uniform sampler2D t,b,e,o;uniform vec2 po;uniform float ex,vin,dor,cor,tempo,som;uniform vec3 tinta;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec3 c=texture2D(t,v).rgb;if(som>0.){float a=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)a+=texture2D(o,v+(vec2(i,j)-1.5)*po).r;a/=16.;c*=mix(vec3(1.),mix(vec3(.10,.07,.09),vec3(1.),a),som*(1.-smoothstep(.9,2.2,max(c.r,c.g))));}c+=texture2D(b,v).rgb*.55+texture2D(e,v).rgb*.6;c*=ex*tinta;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,cor);c=aces(c);c=mix(c,c*c*(3.-2.*c),.16);vec2 q=v-.5;float r=dot(q,q);c*=1.-vin*smoothstep(.12,.62,r*1.3);c=mix(c,vec3(.45,.01,.01),dor*smoothstep(.08,.5,r));c=mix(c*12.92,1.055*pow(max(c,vec3(1e-4)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(v*913.+tempo,vec2(12.98,78.2)))*43758.5)-.5)*.018;gl_FragColor=vec4(c,1.);}', { t: { value: null }, b: { value: null }, e: { value: null }, o: { value: rtO.texture }, po: { value: new THREE.Vector2() }, som: { value: ALTA ? 1 : 0 }, ex: { value: 1 }, vin: { value: 0.7 }, dor: { value: 0 }, cor: { value: 1.05 }, tempo: { value: 0 }, tinta: { value: new THREE.Color(1, 1, 1) } });
// sombras de contacto: cantos, pés dos móveis e tudo o que encosta fica mais escuro
if (ALTA) rtC.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
const mSombra = passo_(`uniform sampler2D d;uniform mat4 inv;uniform vec2 k;
vec3 pos(vec2 u){vec4 p=inv*vec4(vec3(u,texture2D(d,u).r)*2.-1.,1.);return p.xyz/p.w;}
void main(){vec3 P=pos(v),n=normalize(cross(dFdx(P),dFdy(P)));float R=.55,o=0.,g=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))*6.283;
for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,a=g+float(i)*2.4;vec3 q=pos(v+vec2(cos(a),sin(a))*k*R*sqrt(f)/-P.z)-P;float l=length(q)+1e-4;o+=max(0.,dot(n,q)/l-.14)*smoothstep(R*1.5,R*.15,l);}
gl_FragColor=vec4(vec3(clamp(1.-o/12.*2.5,0.,1.)),1.);}`, { d: { value: rtC.depthTexture }, inv: { value: camara.projectionMatrixInverse }, k: { value: new THREE.Vector2() } });
const passar = (m, para) => { quad.material = m; render.setRenderTarget(para); render.render(cenaQ, cq); };
function borrar(a, b, w, h) { mBorra.uniforms.t.value = a.texture; mBorra.uniforms.p.value.set(1 / w, 0); passar(mBorra, b); mBorra.uniforms.t.value = b.texture; mBorra.uniforms.p.value.set(0, 1 / h); passar(mBorra, a); }
let escalaRes = 1, porMedir = true; // mudar o tamanho apaga a imagem: só se faz mesmo antes de desenhar
function dimensionar() {
	L = Math.max(1, tela.clientWidth); A = Math.max(1, tela.clientHeight); dpr = Math.min(ALTA ? 1.75 : 1.4, devicePixelRatio || 1) * escalaRes;
	const w = Math.round(L * dpr), h = Math.round(A * dpr); render.setPixelRatio(1); render.setSize(w, h, false); rtC.setSize(w, h); rtO.setSize(w >> 1, h >> 1); for (const r of [rtA, rtB]) r.setSize(w >> 2, h >> 2); for (const r of [rtD, rtE]) r.setSize(w >> 3, h >> 3);
	const k = Math.min(2, devicePixelRatio || 1); sobre.width = Math.round(L * k); sobre.height = Math.round(A * k); g2.k = k;
	camara.aspect = L / A; camara.updateProjectionMatrix(); for (const p of [pPart, pHalo, pEscuro]) p.material.uniforms.esc.value = h / (2 * Math.tan(camara.fov * Math.PI / 360));
}

// --- Câmara isométrica
const DIR = new THREE.Vector3(1, 1.32, 1).normalize(), foco = new THREE.Vector3(), raio = new THREE.Raycaster(), planoChao = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _p = new THREE.Vector3();
function porCamara(dt) {
	const estreito = L / A < 0.8 ? 1.22 : 1, d = cam.d * estreito; cam.treme = Math.max(0, cam.treme - dt * 1.4);
	const q = cam.treme * cam.treme * 0.6; foco.set(cam.x * U, 0.6, cam.y * U); camara.position.copy(DIR).multiplyScalar(d).add(foco); camara.position.x += (Math.random() - 0.5) * q; camara.position.y += (Math.random() - 0.5) * q; camara.lookAt(foco);
	// desloca a imagem para a zona livre entre os painéis
	camara.setViewOffset(L, A, -cam.dx, -cam.dy, L, A); camara.updateMatrixWorld();
}
const paraEcra = (x, y, alt = 0) => { _p.set(x * U, alt, y * U).project(camara); return { x: (_p.x + 1) / 2 * L, y: (1 - _p.y) / 2 * A, z: _p.z }; };
function paraMundo(x, y) { raio.setFromCamera({ x: x / L * 2 - 1, y: 1 - y / A * 2 }, camara); const p = raio.ray.intersectPlane(planoChao, _p); return p ? { x: p.x * T, y: p.z * T } : null; }

// --- Um quadro
const alvo3d = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.43, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })), eu3d = alvo3d.clone(); eu3d.material = alvo3d.material.clone(); cena.add(alvo3d, eu3d);
const bola3d = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial()); m.visible = false; cena.add(m); return m; });
const aprendizes = {};
let acesos = new Set(), acesosT = 0, quadroN = 0;
function desenharCena(dt, agora) {
	const t = agora / 1000, h = jogo.corpo, dentroCripta = !!h && naCripta(h), casa = jogo.interior, hora = jogo.hora, n = fatorNoite(hora), ouro = fatorOuro(hora); quadroN++;
	vila3d.visible = !dentroCripta; cripta3d.visible = dentroCripta; if (dentroCripta) montarCripta(); mostrarSo(casa); horaNosInteriores(n, ouro); VENTO.value = t;
	porCamara(dt); desenharGente(dt, t, dentroCripta);
	// luz do dia
	if (dentroCripta) { ceu.color.set('#6a7098'); ceu.groundColor.set('#221a1c'); ceu.intensity = 0.62; sol.color.set('#5b6aa8'); sol.intensity = 0.16; cena.fog.color.set('#040306'); cena.fog.near = cam.d - 2; cena.fog.far = cam.d + 13; mFim.uniforms.ex.value = 1.1; mFim.uniforms.vin.value = 1.05; mFim.uniforms.tinta.value.setRGB(1.04, 0.98, 0.95); }
	else if (casa) { // debaixo de telha: luz branda, as janelas e os candeeiros fazem o resto
		const igreja = casa === 'capela' ? 0.6 : 1; ceu.color.copy(mistura('#cfd0d8', '#5a5878', n)); ceu.groundColor.copy(mistura('#7a5a40', '#2a1c18', n)); ceu.intensity = (1.25 - n * 0.35) * igreja; sol.color.copy(mistura(mistura('#ffe6c4', '#ffb070', ouro).getStyle(), '#b0a0c0', n)); sol.intensity = (1.7 * (1 - n) + 0.95 * n) * igreja;
		cena.fog.color.set('#040304'); cena.fog.near = 200; cena.fog.far = 400; mFim.uniforms.ex.value = 1.08 + n * 0.16; mFim.uniforms.vin.value = 0.85; mFim.uniforms.tinta.value.setRGB(1.04, 1, 0.95);
	} else {
		ceu.color.copy(mistura('#b9c4d6', '#4a5888', n)); ceu.groundColor.copy(mistura('#5e5038', '#14131f', n)); ceu.intensity = 1.7 - n * 0.3; sol.color.copy(mistura(mistura('#ffeccb', '#ffb070', ouro).getStyle(), '#7f9be8', n)); sol.intensity = 3.1 * (1 - n) + 1.35 * n;
		cena.fog.color.copy(mistura(mistura('#8e98a0', '#a8734a', ouro).getStyle(), '#090b16', n)); cena.fog.near = cam.d + 9; cena.fog.far = cam.d + 48; mFim.uniforms.ex.value = 1.12 + n * 0.3; mFim.uniforms.vin.value = 0.7 + n * 0.25; mFim.uniforms.tinta.value.setRGB(1.03, 1, 0.96);
	}
	cena.background.copy(cena.fog.color);
	const ang = n > 0.5 ? 0.9 : (hora - 13) / 7 * 1.25, alturaSol = n > 0.5 ? 1.5 : 1.75 - Math.abs(hora - 13) / 7 * 1.15; sol.target.position.copy(foco); sol.position.set(foco.x - Math.sin(ang) * 1.6 * 14, alturaSol * 15, foco.z + 0.55 * 14 + (n > 0.5 ? -14 : 0)); if (casa) sol.position.set(foco.x + 2, 12, foco.z + 8);
	const s = casa ? 8.5 : Math.min(34, cam.d * 0.62), sc = sol.shadow.camera; if (Math.abs(sc.right - s) > 0.5) { sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.near = 1; sc.far = 80; sc.updateProjectionMatrix(); }
	MAT.candeeiro.color.setRGB(1, 0.78, 0.45).multiplyScalar(0.35 + n * 5); agua.tex.offset.set(t * 0.012, t * 0.02);
	patos.forEach((p, i) => { const q = t / 2.6 + i * 2; p.position.set(25.5 + [-0.95, 0.6, 1.1][i] + Math.sin(q) * 0.45, 0.02 + Math.sin(t * 2 + i) * 0.01, 19.5 + [0.25, -0.55, 0.55][i] + Math.cos(t / 3.1 + i) * 0.16); p.rotation.y = Math.cos(q) >= 0 ? Math.PI / 2 : -Math.PI / 2; });
	// telhados e janelas
	if ((acesosT -= dt) <= 0) { acesosT = 0.5; acesos = new Set(jogo.gente.filter(o => !o.dorme && !o.carro && !naCripta(o)).map(edificioEm)); for (const id in lojas) { mudarPlaca(id); const l = lojas[id]; if (l.aprendiz && lojaAberta(id)) acesos.add(id); } }
	const fontes = []; let fumo = Math.random() < dt * 9;
	if (!dentroCripta) for (const id in edificios3d) {
		if (casa && id !== casa) continue; const e = edificios3d[id], a = jogo.alfa[id], i = a < 0.99 ? interior(id) : interiores[id]; if (i) { i.g.visible = a < 0.99; i.escuro.visible = !!casa; }
		if (e.op !== a) { e.op = a; for (const m of Object.values(e.mats)) { const tr = a < 0.99; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = a; m.depthWrite = a > 0.5; } for (const p of e.pesas) { p.visible = a > 0.02 && (p !== e.placa || EDIFICIOS[id].tipo !== 'casa'); p.castShadow = a > 0.5; } }
		const luz = acesos.has(id) || id === 'capela'; e.mats.vidro.emissiveIntensity = luz ? 0.15 + n * 2.6 : 0; e.mats.placa.emissiveIntensity = 0.05 + n * 0.35;
		if (a < 0.5) fontes.push({ x: e.centro.x, y: e.H - 0.2, z: e.centro.z, r: 10, f: id === 'capela' ? 3 : 2.5 + n * 4, cor: '#ffc88a', p: -50 }); else if (luz && n > 0.2) fontes.push({ x: e.porta.x, y: 1.4, z: e.porta.z, r: 5, f: 4 * n, cor: '#ffb050', p: 2 });
		if (fumo && !casa && e.cham && Math.random() < 0.2 && (luz || n > 0.5)) emitir(true, e.cham.x, e.cham.y, e.cham.z, 0.2, 0.5, -0.1, 3.4, 0.55, n > 0.5 ? '#23242c' : '#77736e', -0.02, 0.28);
	}
	// lâmpadas nas fontes mais próximas do centro
	const H = pHalo.geometry.attributes; let nh = 0; const halo = (x, y, z, r, cor, f) => { if (nh >= 160 || f < 0.02) return; H.position.setXYZ(nh, x, y, z); _c.set(cor); H.cor4.setXYZW(nh, _c.r, _c.g, _c.b, f); H.tam.setX(nh++, r); };
	const acesas = dentroCripta ? brilhosCripta : casa ? interior(casa).luzes : brilhos.concat(...Object.keys(interiores).filter(id => jogo.alfa[id] < 0.5).map(id => interior(id).luzes));
	for (const b of acesas) {
		if (dentroCripta && !cripta.visto[idx(Math.floor(b.x), Math.min(GRELHA - 1, Math.floor(b.z + 0.3)))]) continue;
		const f = b.noite ? n : 1, dd = Math.hypot(b.x - foco.x, b.z - foco.z); if (f < 0.02 || dd > cam.d * 1.1) continue; const tr = 0.88 + Math.sin(t * 11 + b.x * 7) * 0.05 + Math.sin(t * 17 + b.z * 5) * 0.05;
		b.dentro ? halo(b.x, b.y, b.z, b.pequeno ? 0.5 : 1.25, b.cor, 0.3 * tr) : halo(b.x, b.y, b.z, b.pequeno ? 0.7 : 2.1, b.cor, 0.34 * f * tr); if (b.f) fontes.push({ ...b, y: b.y + (b.sobe || 0), f: b.f * f * tr * (b.dentro && !b.chama ? forcaCandeeiros : 1), p: dd * (b.pequeno ? 2 : 1) });
		if (b.chama && Math.random() < dt * 26 * b.chama) emitir(false, b.x + (Math.random() - 0.5) * 0.08, b.y - 0.08, b.z + (Math.random() - 0.5) * 0.08, 0, 0.8 + Math.random() * 0.5, 0, 0.4 + Math.random() * 0.25, 0.26 * (0.5 + b.chama * 0.5), Math.random() < 0.6 ? '#ff6a14' : '#ffb03a');
	}
	bola3d.forEach((m, i) => { const p = jogo.projeteis[i]; m.visible = !!p; if (!p) return; const fg = p.tipo === 'fogo', x = p.x * U, z = p.y * U; m.position.set(x, 0.85, z); m.material.color.set(fg ? '#ffb04a' : '#a04aff').multiplyScalar(5); halo(x, 0.85, z, fg ? 1.8 : 1.3, fg ? '#ff7a1c' : '#8a2aff', 0.9); fontes.push({ x, y: 1, z, r: 6, f: fg ? 14 : 7, cor: fg ? '#ff8a34' : '#9a4aff', p: -10 }); emitir(false, x, 0.85, z, (Math.random() - 0.5) * 0.6, 0.3, (Math.random() - 0.5) * 0.6, 0.35, 0.28, fg ? '#ff6a14' : '#7a2aff'); });
	if (clarao.t > 0) { clarao.t -= dt; fontes.push({ x: clarao.x, y: 1.2, z: clarao.z, r: 9, f: clarao.f * Math.max(0, clarao.t * 3), cor: clarao.cor, p: -40 }); }
	for (const [i, c] of jogo.carros.entries()) { const g = carros[i]; g.position.set(c.x * U, 0, c.y * U); g.rotation.y = -c.ang; const liga = c.rota || c.condutor; g.farol.color.setRGB(1, 0.9, 0.6).multiplyScalar(liga ? 0.5 + n * 5 : 0.3); if (liga && n > 0.2 && !dentroCripta && !casa) fontes.push({ x: c.x * U + Math.cos(c.ang) * 1.8, y: 0.8, z: c.y * U + Math.sin(c.ang) * 1.8, r: 5, f: 6 * n, cor: '#ffe0a0', p: Math.hypot(c.x * U - foco.x, c.y * U - foco.z) }); }
	H.position.needsUpdate = H.cor4.needsUpdate = H.tam.needsUpdate = true; pHalo.geometry.setDrawRange(0, nh);
	fontes.sort((a, b) => a.p - b.p); lampadas.forEach((l, i) => { const f = fontes[i]; if (!f) { l.intensity = 0; return; } l.position.set(f.x, f.y, f.z); l.color.set(f.cor); l.distance = f.r; l.intensity = f.f; });
	if (h && !h.carro) { tocha.position.set(h.x * U + 0.75, 2.9, h.y * U + 1.05); tocha.intensity = dentroCripta ? 17 + Math.sin(t * 9) * 0.8 + Math.sin(t * 23) * 0.5 : casa ? 2 + n * 2 : n * (h.controlado ? 7 : 4); tocha.distance = dentroCripta ? 12 : 7; if (ALTA) { tocha.castShadow = true; tocha.shadow.needsUpdate = dentroCripta || quadroN < 3; tocha.shadow.intensity = 1; } } else tocha.intensity = 0;
	// aprendizes ao balcão
	for (const id in lojas) { const l = lojas[id], p = pontos.find(q => q.local === id && q.tipo === 'trabalho'), ver = l.aprendiz && lojaAberta(id) && !p.ocupante && !dentroCripta && (casa ? casa === id : jogo.alfa[id] < 0.97); if (ver && !aprendizes[id]) { aprendizes[id] = criarBoneco({ nome: id, g: 'o', camisa: '#8a7a5a', pele: '#e0b08c', cabelo: '#6b3a1e' }); vivos.add(aprendizes[id].raiz); } const b = aprendizes[id]; if (b) { b.raiz.visible = ver; if (ver) { b.raiz.position.set(p.x * U, 0, p.y * U); animarBoneco(b, { passo: 0, trabalha: true, morto: 0, golpe: 0, dorido: 0, carga: 0 }, t); } } }
	for (const a of aneis) if (a.t > 0) { a.t -= dt; const k = 1 - Math.max(0, a.t / a.t0), q = 0.2 + a.r * (1 - Math.pow(1 - k, 3)); a.scale.set(q, 1, q); a.material.opacity = 1 - k; a.visible = a.t > 0; }
	for (const b of baus3d) b.t.rotation.x += ((b.b.aberto ? -1.7 : 0) - b.t.rotation.x) * Math.min(1, dt * 8);
	// anéis debaixo de quem controlas e do alvo
	eu3d.visible = !!h && !h.dorme && !h.carro; if (eu3d.visible) { eu3d.position.set(h.x * U, 0.07, h.y * U); eu3d.material.color.set(h === jogo.eu ? '#e0402a' : h.controlado ? '#8a4aff' : '#5ad0c0').multiplyScalar(1.4); eu3d.material.opacity = 0.75; }
	const al = rato.alvo || jogo.alvo && jogo.alvo.o, mk = !al && jogo.modo === 'controlar' && h.destino; alvo3d.visible = !!(al || mk); if (al || mk) { const p = al || h.destino, q = al ? (al.b ? al.b.raio / 9 : 1.1) : 0.6 + Math.sin(t * 8) * 0.08; alvo3d.position.set(p.x * U, 0.08, p.y * U); alvo3d.scale.set(q, 1, q); alvo3d.material.color.set(al && al.b ? '#ff3a24' : '#e8c566').multiplyScalar(1.5); alvo3d.material.opacity = 0.85; }
	if (dentroCripta && Math.random() < dt * 6) emitir(false, foco.x + (Math.random() - 0.5) * 14, Math.random() * 1.5, foco.z + (Math.random() - 0.5) * 14, 0.1, 0.12, 0.05, 4, 0.05, '#a89a80', 0, 0.5);
	else if (casa) { // pó na luz da janela, vapor das panelas e do café
		const i = interior(casa); if (n < 0.6) for (const s of i.sol) if (Math.random() < dt * 5) emitir(false, s.x + (Math.random() - 0.5) * 0.9, s.y + (Math.random() - 0.5) * 1.2, s.z + (Math.random() - 0.5) * 0.9, 0.03, -0.02, 0.04, 4, 0.032, '#ffe6c0', 0, 0.55); for (const v of i.vapor) if (Math.random() < dt * 7) emitir(true, v.x + (Math.random() - 0.5) * 0.06, v.y, v.z, 0.02, 0.32, 0.02, 1.5, 0.17, '#d8d4cc', -0.02, 0.13);
	} else if (n > 0.5 && !dentroCripta && Math.random() < dt * 7) emitir(false, foco.x + (Math.random() - 0.5) * 22, 0.4 + Math.random(), foco.z + (Math.random() - 0.5) * 22, (Math.random() - 0.5) * 0.4, 0.1, (Math.random() - 0.5) * 0.4, 3, 0.075, '#c8ff6a', 0, 0.9);
	moverParticulas(dt);
	render.setRenderTarget(rtC); render.render(cena, camara);
	mBrilho.uniforms.t.value = rtC.texture; mBrilho.uniforms.p.value.set(1 / rtC.width, 1 / rtC.height); passar(mBrilho, rtA); borrar(rtA, rtB, rtA.width, rtA.height); mBorra.uniforms.t.value = rtA.texture; mBorra.uniforms.p.value.set(0, 0); passar(mBorra, rtD); borrar(rtD, rtE, rtD.width, rtD.height); borrar(rtD, rtE, rtD.width, rtD.height);
	if (ALTA) { mSombra.uniforms.k.value.set(camara.projectionMatrix.elements[0] / 2, camara.projectionMatrix.elements[5] / 2); passar(mSombra, rtO); mFim.uniforms.po.value.set(1 / rtO.width, 1 / rtO.height); }
	const u = mFim.uniforms; u.t.value = rtC.texture; u.b.value = rtA.texture; u.e.value = rtD.texture; u.tempo.value = t % 10; const fv = h && h.controlado ? h.vida / vidaMax(h) : 1; u.dor.value = h && h.controlado ? Math.max(h.dorido * 0.35, (1 - suave(0.12, 0.4, fv)) * (0.4 + Math.sin(t * 5) * 0.1)) : 0; passar(mFim, null);
}

// --- Retratos: cada cara é desenhada uma vez e guardada
function fazerRetrato(d, w = 96, h = 112, inteiro = false) {
	const c = document.createElement('canvas'), k = 2; c.width = w; c.height = h; const b = criarBoneco(d), sc = new THREE.Scene(), cm = new THREE.PerspectiveCamera(24, w / h, 0.1, 10), rt = new THREE.WebGLRenderTarget(w * k, h * k, { type: THREE.UnsignedByteType, samples: 4 });
	animarBoneco(b, { passo: 0, morto: 0, golpe: 0, dorido: 0, carga: 0 }, 0); b.raiz.rotation.y = 0.35; b.cabeca.rotation.y = -0.05; sc.add(b.raiz); sc.background = new THREE.Color('#1a1210'); const l1 = new THREE.DirectionalLight('#ffd9a8', 3.4), l2 = new THREE.DirectionalLight('#5a7ac0', 1.8); l1.position.set(1.5, 1.6, 2); l2.position.set(-2, 1.4, -0.6); sc.add(l1, l2, new THREE.HemisphereLight('#8a8aa0', '#3a2a20', 1.1));
	const y = 1.33 * b.raiz.scale.y; cm.position.set(0, y + 0.06, 1.75); cm.lookAt(0, y, 0); if (inteiro) { cm.position.set(0, 1.1, 4.7); cm.lookAt(0, 0.9, 0); } render.setRenderTarget(rt); render.render(sc, cm); const px = new Uint8Array(w * k * h * k * 4); render.readRenderTargetPixels(rt, 0, 0, w * k, h * k, px); render.setRenderTarget(null);
	const g = c.getContext('2d'), im = g.createImageData(w, h), srgb = v => { v /= 255; return 255 * (v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); };
	for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let q = 0; q < 3; q++) { let s = 0; for (let a = 0; a < k; a++) for (let e = 0; e < k; e++) s += px[(((h - 1 - j) * k + a) * w * k + i * k + e) * 4 + q]; im.data[(j * w + i) * 4 + q] = srgb(s / k / k); im.data[(j * w + i) * 4 + 3] = 255; }
	g.putImageData(im, 0, 0); rt.dispose(); b.raiz.traverse(o => o.geometry && o.geometry.dispose()); return c.toDataURL('image/jpeg', 0.86);
}
