"use strict";
// ===== Modelos e texturas: tudo é gerado por código, não há ficheiros de imagem =====
const U = 1 / T; // píxeis da simulação -> unidades do mundo 3D (1 casa = 1 unidade)
const QUALIDADE = (() => { const q = new URLSearchParams(location.search).get('q'); if (q) return q; return matchMedia('(pointer:coarse)').matches ? 'media' : 'alta'; })();
const ALTA = QUALIDADE === 'alta';

// --- Texturas
function telaTextura(w, h, pintar, repetir = true) {
	const c = document.createElement('canvas'); c.width = w; c.height = h; pintar(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
	if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
	return t;
}
const cinza = v => `rgb(${v | 0},${v | 0},${v | 0})`;
const TEX = {
	reboco: telaTextura(256, 256, (c, w, h) => {
		const r = semente(3); c.fillStyle = cinza(228); c.fillRect(0, 0, w, h);
		for (let i = 0; i < 900; i++) { c.globalAlpha = 0.05 + r() * 0.07; c.fillStyle = r() < 0.6 ? '#6b5d49' : '#fff'; c.beginPath(); c.ellipse(r() * w, r() * h, 2 + r() * 22, 2 + r() * 9, r() * 3, 0, 7); c.fill(); }
		c.globalAlpha = 0.35; c.strokeStyle = '#5d5142'; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * h; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) c.lineTo(x += (r() - 0.5) * 20, y += r() * 13); c.stroke(); }
	}),
	telha: telaTextura(256, 256, (c, w, h) => {
		const r = semente(9); c.fillStyle = cinza(70); c.fillRect(0, 0, w, h);
		for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) {
			const v = 165 + r() * 80, a = x * w / 12, b = y * h / 8, lw = w / 12, lh = h / 8, g = c.createLinearGradient(a, 0, a + lw, 0);
			g.addColorStop(0, cinza(v * 0.45)); g.addColorStop(0.45, cinza(v)); g.addColorStop(1, cinza(v * 0.5));
			c.fillStyle = g; c.fillRect(a, b, lw, lh - 2); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(a, b + lh - 5, lw, 5);
			if (r() < 0.14) { c.fillStyle = 'rgba(70,90,40,.4)'; c.fillRect(a + 2, b + 3, lw - 5, lh - 9); }
		}
	}),
	pedra: telaTextura(256, 256, (c, w, h) => {
		const r = semente(21); c.fillStyle = cinza(52); c.fillRect(0, 0, w, h);
		for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) {
			const lw = w / 3 * 1, a = x * w / 2.99 + (y % 2) * w / 6, b = y * h / 4, v = 130 + r() * 85;
			for (const o of [0, w]) { c.fillStyle = cinza(v); c.beginPath(); c.roundRect(a + 2 + o * (x < 0 ? 1 : 0), b + 2, lw - 4, h / 4 - 4, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(a + 5 + o * (x < 0 ? 1 : 0), b + 3, lw - 10, 3); }
		}
		for (let i = 0; i < 1500; i++) { c.globalAlpha = 0.12; c.fillStyle = r() < 0.6 ? '#000' : '#fff'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
	}),
	madeira: telaTextura(256, 256, (c, w, h) => {
		const r = semente(5); for (let i = 0; i < 6; i++) { const v = 170 + r() * 60; c.fillStyle = cinza(v); c.fillRect(0, i * h / 6, w, h / 6); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, i * h / 6, w, 2); c.fillRect(r() * w, i * h / 6, 2, h / 6); }
		for (let i = 0; i < 260; i++) { c.globalAlpha = 0.13; c.fillStyle = '#2b1a0c'; c.fillRect(r() * w, r() * h, 20 + r() * 80, 1); }
	}),
	laje: telaTextura(512, 512, (c, w, h) => {
		const r = semente(77); c.fillStyle = '#17151a'; c.fillRect(0, 0, w, h);
		for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
			const q = w / 4, partes = r() < 0.35 ? 2 : 1;
			for (let k = 0; k < partes; k++) { const v = 88 + r() * 52; c.fillStyle = `rgb(${v},${v * 0.95 | 0},${v * 0.92 | 0})`; c.beginPath(); c.roundRect(x * q + 3 + k * q / 2, y * q + 3, q / partes - 6, q - 6, 7); c.fill(); }
		}
		for (let i = 0; i < 5000; i++) { c.globalAlpha = 0.13; c.fillStyle = r() < 0.65 ? '#000' : '#fff'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
		c.globalAlpha = 0.6; c.strokeStyle = '#0d0b0f'; for (let i = 0; i < 12; i++) { let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) c.lineTo(x += (r() - 0.5) * 46, y += (r() - 0.5) * 46); c.stroke(); }
	}),
};
const mat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, ...o });
const MAT = {
	liso: mat(), metal: mat({ roughness: 0.38, metalness: 0.75 }),
	parede: mat({ map: TEX.reboco, bumpMap: TEX.reboco, bumpScale: 1.2 }), telha: mat({ map: TEX.telha, bumpMap: TEX.telha, bumpScale: 3 }),
	pedra: mat({ map: TEX.pedra, bumpMap: TEX.pedra, bumpScale: 3 }), madeira: mat({ map: TEX.madeira, bumpMap: TEX.madeira, bumpScale: 1.5 }), laje: mat({ map: TEX.laje, bumpMap: TEX.laje, bumpScale: 2.5, roughness: 0.72 }),
	folha: mat({ roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.5, map: telaTextura(256, 256, (c, w, h) => { // ramo de folhas; o canto branco serve o tronco
		const r = semente(61); c.fillStyle = 'rgba(200,200,200,.06)'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(0, h - 36, 36, 36);
		for (let i = 0; i < 130; i++) { const a = r() * 6.283, d = Math.pow(r(), 0.7) * 96, x = 146 + Math.cos(a) * d, y = 112 + Math.sin(a) * d; c.save(); c.translate(x, y); c.rotate(a + (r() - 0.5) * 1.6); c.fillStyle = cinza(165 + r() * 90); c.beginPath(); c.ellipse(0, 0, 13 + r() * 7, 5.5 + r() * 3, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-16, 0); c.lineTo(16, 0); c.stroke(); c.restore(); }
	}, false) }),
};
// folhas e ervas mexem-se com o vento
const VENTO = { value: 0 };
const vento = (m, f = 0.06) => { m.onBeforeCompile = s => { s.uniforms.vento = VENTO; s.vertexShader = 'uniform float vento;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
	#ifdef USE_INSTANCING
	float fase = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .9;
	#else
	float fase = position.x + position.z;
	#endif
	transformed.x += sin(vento * 1.7 + fase + position.y * 2.) * ${f.toFixed(3)} * position.y; transformed.z += cos(vento * 1.3 + fase * 1.3 + position.x * 3.) * ${(f * 0.6).toFixed(3)} * position.y;`);
	s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; return m; }; // as duas faces da folha apanham a mesma luz
vento(MAT.folha, 0.02);

// --- Molde: junta muitas peças numa só geometria com cor por vértice
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _n3 = new THREE.Matrix3();
const PECAS = {};
const peca = (k, f) => PECAS[k] || (PECAS[k] = (g => g.index ? g.toNonIndexed() : g)(f()));
class Molde {
	constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.b = null; } // b: sítio em relação ao qual as peças são postas
	juntar(g, cor, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}, uv) {
		_m4.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); if (this.b) _m4.premultiply(this.b); _n3.getNormalMatrix(_m4);
		const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv; _c.set(cor); const { r, g: gr, b } = _c;
		for (let i = 0; i < P.count; i++) {
			_v.fromBufferAttribute(P, i).applyMatrix4(_m4); this.p.push(_v.x, _v.y, _v.z);
			_v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
			this.c.push(r, gr, b); const k = uv ? uv(i) : [1, 1]; this.u.push(UV.getX(i) * k[0], UV.getY(i) * k[1]);
		}
		return this;
	}
	// x, z ao centro; y na base
	caixa(cor, x, y, z, w, h, d, o = {}) { const F = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; return this.juntar(peca('cx', () => new THREE.BoxGeometry(1, 1, 1)), cor, x, y + h / 2, z, { ...o, sx: w, sy: h, sz: d }, i => { const f = F[Math.floor(i / 6)], e = o.uv || 0.5; return [f[0] * e, f[1] * e]; }); }
	cil(cor, x, y, z, r0, r1, h, o = {}, lados = 10) { const k = (r1 / r0).toFixed(2); return this.juntar(peca('ci' + k + lados, () => new THREE.CylinderGeometry(r1 / r0, 1, 1, lados)), cor, x, y + h / 2, z, { sx: r0 * (o.ex || 1), sy: h, sz: r0 * (o.ez || 1), rx: o.rx, ry: o.ry, rz: o.rz }); }
	barra(cor, x, y, z, X, Y, Z, r, lados = 6) { const d = new THREE.Vector3(X - x, Y - y, Z - z), h = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return this.cil(cor, (x + X) / 2, (y + Y) / 2 - h / 2, (z + Z) / 2, r, r, h, { rx: e.x, ry: e.y, rz: e.z }, lados); }
	bola(cor, x, y, z, r, o = {}, d = 10) { return this.juntar(peca('bo' + d, () => new THREE.SphereGeometry(1, d, Math.max(6, d - 2))), cor, x, y, z, { ...o, sx: r * (o.ex || 1), sy: r * (o.ey || 1), sz: r * (o.ez || 1) }); }
	rocha(cor, x, y, z, r, o = {}) { return this.juntar(peca('ro', () => new THREE.IcosahedronGeometry(1, 1)), cor, x, y, z, { ...o, sx: r * (o.ex || 1), sy: r * (o.ey || 1), sz: r * (o.ez || 1) }); }
	calota(cor, x, y, z, r, ate, o = {}) { return this.juntar(peca('ca' + ate, () => new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, ate)), cor, x, y, z, { ...o, sx: r * (o.ex || 1), sy: r * (o.ey || 1), sz: r * (o.ez || 1) }); }
	face(cor, pts, uvs) { // triângulo ou quadrilátero
		if (this.b) pts = pts.map(p => _v.set(...p).applyMatrix4(this.b).toArray());
		_c.set(cor); const a = new THREE.Vector3(...pts[0]), n = new THREE.Vector3(...pts[1]).sub(a).cross(new THREE.Vector3(...pts[2]).sub(a)).normalize();
		for (const i of pts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) { this.p.push(...pts[i]); this.n.push(n.x, n.y, n.z); this.c.push(_c.r, _c.g, _c.b); this.u.push(...uvs[i]); }
		return this;
	}
	// cartão com um ramo de folhas; a luz bate como se a copa fosse redonda
	ramo(cor, x, y, z, t, n, r) { const a = r() * 6.283, b = (r() - 0.5) * 2, c = Math.cos(a), s = Math.sin(a), q = Math.cos(b), w = Math.sin(b), p = (u, v) => [x + (c * u - s * w * v) * t, y + q * v * t, z + (s * u + c * w * v) * t], k = this.n.length; this.face(cor, [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], [[0.16, 0.16], [1, 0.16], [1, 1], [0.16, 1]]); for (let i = k; i < this.n.length; i += 3) { this.n[i] = n[0]; this.n[i + 1] = n[1]; this.n[i + 2] = n[2]; } return this; }
	liso_(de) { for (let i = de; i < this.u.length; i++) this.u[i] = 0.05; return this; } // daqui para trás usa o canto branco
	geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); return g; }
	malha(m, sombra = true) { const o = new THREE.Mesh(this.geo(), m); o.castShadow = sombra; o.receiveShadow = true; return o; }
	get vazio() { return !this.p.length; }
}

// --- Aspeto de cada pessoa
const ASPETO = {
	beatriz: { cab: 'coque', saia: 'media', avental: 1 }, rui: { barba: 1, avental: 1 }, marta: { cab: 'medio', saia: 'media', oculos: 1 }, clara: { cab: 'longo', saia: 'media', oculos: 1 },
	joaquim: { barba: 1, chapeu: 'palha', forte: 1 }, teresa: { cab: 'coque', saia: 'comprida', avental: 1 }, sofia: { cab: 'medio', bata: 1 }, tiago: { chapeu: 'boina', forte: 1 },
	vera: { cab: 'rabo', chapeu: 'palha' }, duarte: { bigode: 1, chapeu: 'bone' }, leonor: { cab: 'longo', saia: 'media' }, americo: { bigode: 1, bengala: 1, calvo: 1 },
	valentina: { cab: 'ondas', saia: 'gala', flor: 1 }, iris: { cab: 'ondas', saia: 'comprida', corpete: 1 }, helena: { cab: 'rabo', forte: 1, ligas: 1 }, gil: { chapeu: 'fedora', colete: 1, lenco: 1 },
};
const grupo = (pai, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); pai.add(g); return g; };
const tomC = (cor, f) => tom(cor[0] === '#' ? cor : '#808080', f);

function criarBoneco(d, tipo = 'gente') {
	const a = d.aspeto || ASPETO[d.id] || {}, raiz = new THREE.Group(), corpo = grupo(raiz), m = mat({ roughness: 0.8 }), b = { raiz, corpo, m, tipo, luz: 0 };
	if (tipo === 'morcego') return bonecoMorcego(b);
	const osso = tipo === 'esqueleto', gh = tipo === 'carnical', ac = tipo === 'acolito', cov = tipo === 'coveiro', mulher = d.g === 'a', gente = tipo === 'gente' || tipo === 'lutador';
	const pele = osso ? '#d9d0b4' : gh ? '#7d8a6c' : ac ? '#2a2130' : cov ? '#8f9484' : d.pele, cam = osso ? '#5a4c38' : gh ? '#4a3b33' : ac ? '#4a1626' : cov ? '#23262b' : d.camisa, cab = d.cabelo || '#222';
	const lut = tipo === 'lutador' || a.ligas, calca = osso ? pele : gh ? '#3b3029' : cov ? '#1b1c20' : lut ? tomC(cam, -0.2) : ['#2f2c33', '#3b3228', '#28313b', '#40382f'][hash(d.id || d.nome || 'x') % 4];
	const sap = osso ? pele : '#1a1412', lg = osso ? 0.6 : (a.forte || lut ? 1.14 : mulher ? 0.88 : 1) * (gh ? 1.25 : 1), saia = a.saia;
	b.anca = grupo(corpo, 0, 0.74, 0);
	// Pernas
	const perna = l => {
		const c = grupo(b.anca, 0.095 * l * lg, 0, 0), j = grupo(c, 0, -0.36, 0), M = new Molde(), N = new Molde(), pc = saia ? pele : calca;
		if (osso) { M.cil(pele, 0, -0.36, 0, 0.032, 0.04, 0.36).bola(pele, 0, -0.35, 0, 0.05); N.cil(pele, 0, -0.32, 0, 0.026, 0.032, 0.32).caixa(pele, 0, -0.38, 0.05, 0.08, 0.05, 0.2); }
		else { M.cil(pc, 0, -0.37, 0, 0.066 * lg, 0.092 * lg, 0.39); N.bola(pc, 0, 0, 0, 0.066 * lg).cil(lut ? pele : pc, 0, -0.3, 0, 0.048 * lg, 0.066 * lg, 0.3).caixa(sap, 0, -0.38, 0.045, 0.1, 0.09, 0.23).caixa(sap, 0, -0.32, 0, 0.09, 0.12, 0.11); }
		for (const [q, p] of [[M, c], [N, j]]) p.add(q.malha(m)); return [c, j];
	};
	[b.pE, b.jE] = perna(-1); [b.pD, b.jD] = perna(1);
	// Tronco
	const t = new Molde(); b.tronco = grupo(b.anca);
	if (osso) {
		t.caixa(pele, 0, -0.04, 0, 0.2, 0.09, 0.12).cil(pele, 0, 0, 0, 0.03, 0.03, 0.46);
		for (let i = 0; i < 4; i++) t.juntar(peca('costela', () => new THREE.TorusGeometry(1, 0.13, 5, 12)), pele, 0, 0.2 + i * 0.075, 0.01, { rx: Math.PI / 2, sx: 0.12 + i * 0.012, sy: 0.085, sz: 0.1 });
		t.caixa(pele, 0, 0.46, 0, 0.34, 0.045, 0.06).caixa(cam, 0.05, -0.2, 0.05, 0.13, 0.2, 0.03, { rz: 0.1 });
	} else if (ac) { t.cil(cam, 0, -0.7, 0, 0.3, 0.13, 0.95, { ez: 0.85 }).cil(tomC(cam, -0.3), 0, 0.2, 0, 0.17, 0.2, 0.32, { ez: 0.75 }).cil('#8c6b2e', 0, 0.14, 0, 0.16, 0.16, 0.05, { ez: 0.8 }); }
	else {
		const omb = (mulher ? 0.165 : 0.2) * (gente ? (a.forte || lut ? 1.13 : 1) : gh ? 1.4 : 1.2), cin = mulher ? 0.112 : 0.155 * (gh ? 1.2 : 1), anca = mulher ? 0.165 : 0.158;
		t.cil(saia ? cam : calca, 0, -0.07, 0, anca, anca * 0.96, 0.12, { ez: 0.74 }, 12).cil(cam, 0, 0.04, 0, anca * 0.97, cin, 0.14, { ez: 0.72 }, 12).cil(cam, 0, 0.17, 0, cin, omb, 0.24, { ez: 0.66 }, 12).cil(cam, 0, 0.4, 0, omb, omb * 0.5, 0.09, { ez: 0.66 }, 12);
		if (mulher) { t.bola(cam, 0, 0.32, 0.045, 0.125, { ey: 0.62, ez: 0.72 }, 14); if (!lut && saia !== 'gala') { const gola = tomC(cam, -0.5); for (const l of [-1, 1]) t.caixa(gola, 0.045 * l, 0.36, 0.1, 0.035, 0.12, 0.03, { rz: 0.5 * l, rx: -0.45 }); for (let i = 0; i < 3; i++) t.bola('#efe6d0', 0, 0.3 - i * 0.075, i === 0 ? 0.137 : 0.118 - i * 0.012, 0.011, {}, 6); } }
		t.cil(pele, 0, 0.45, 0.005, 0.052, 0.05, 0.12);
		if (!saia && gente) t.cil('#1d1512', 0, 0.02, 0, anca * 1.0, anca * 1.0, 0.045, { ez: 0.76 }, 12).caixa('#b08a3c', 0, 0.022, anca * 0.75, 0.05, 0.04, 0.02);
		if (saia) { const r = { media: [0.27, 0.4], comprida: [0.31, 0.62], gala: [0.34, 0.68] }[saia]; t.cil(saia === 'gala' ? cam : tomC(cam, -0.28), 0, -r[1], 0, r[0], 0.155, r[1], { ez: 0.86 }, 16); if (saia === 'gala') t.cil('#d8b35a', 0, 0.12, 0, 0.122, 0.118, 0.035, { ez: 0.76 }, 12).cil(tomC(cam, -0.35), 0, -0.68, 0, 0.345, 0.32, 0.05, { ez: 0.86 }, 16); }
		if (a.avental) t.caixa('#e6dcc6', 0, -0.32, 0.17, 0.24, 0.36, 0.02, { rx: 0.18 }).caixa('#e6dcc6', 0, 0.1, 0.115, 0.17, 0.2, 0.03);
		if (a.bata) t.cil('#e9eef0', 0, -0.4, 0, 0.22, 0.165, 0.42, { ez: 0.78 }, 14);
		if (a.colete || (!mulher && gente && !lut && !a.avental && d.id !== 'joaquim')) t.cil(a.colete ? '#7a2436' : tomC(cam, -0.45), 0, 0.03, 0, 0.166, omb * 0.93, 0.36, { ez: 0.73 }, 12).caixa(tomC(cam, 0.45), 0, 0.1, omb * 0.6, 0.075, 0.3, 0.05);
		if (a.corpete) t.cil('#2a1a18', 0, 0.03, 0, 0.152, 0.13, 0.2, { ez: 0.76 }, 12);
		if (a.lenco) t.cil('#c93a35', 0, 0.44, 0, 0.09, 0.065, 0.06);
		if (lut && gente) t.cil(d.cinto || '#c9a24a', 0, 0.0, 0, 0.172, 0.17, 0.06, { ez: 0.78 }, 12);
		if (cov) t.cil('#1a1c20', 0, -0.6, 0, 0.36, 0.22, 0.65, { ez: 0.85 }, 12).caixa('#4a3b2a', 0, 0.3, 0, 0.44, 0.06, 0.32, { rz: 0.5 });
		if (gh) for (let i = 0; i < 4; i++) t.rocha('#5f6b50', 0, 0.12 + i * 0.09, -0.13, 0.05);
	}
	b.tronco.add(t.malha(m));
	// Cabeça
	const c = new Molde(); b.cabeca = grupo(b.tronco, 0, 0.62, 0.012);
	if (osso) { c.bola(pele, 0, 0.03, 0, 0.125, { ez: 1.08 }, 12).caixa(pele, 0, -0.105, 0.045, 0.12, 0.075, 0.11).bola('#0c0808', -0.047, 0.02, 0.105, 0.035).bola('#0c0808', 0.047, 0.02, 0.105, 0.035).caixa('#1a1210', 0, -0.05, 0.125, 0.02, 0.035, 0.02); }
	else if (ac) c.bola('#0a070c', 0, 0, 0.03, 0.11).calota(cam, 0, 0, -0.015, 0.165, 2.1, { ey: 1.15, rx: -0.55 }).cil(cam, 0, 0.1, -0.06, 0.12, 0.012, 0.2, { rx: -0.5 });
	else {
		c.bola(pele, 0, 0.01, 0, 0.128, { ey: 1.12, ez: 1.02 }, 14).bola(pele, 0, -0.075, 0.028, 0.082).bola(tomC(pele, -0.08), 0, -0.012, 0.13, 0.022, { ey: 1.3 });
		for (const l of [-1, 1]) c.bola('#f4efe6', 0.045 * l, 0.022, 0.112, 0.021).bola(gh ? '#ffd75a' : '#1b1310', 0.045 * l, 0.022, 0.127, 0.0125).caixa(tomC(cab, -0.2), 0.046 * l, 0.056, 0.119, 0.05, 0.011, 0.015, { rz: -0.1 * l }).bola(pele, 0.126 * l, 0, 0, 0.028);
		c.caixa(mulher ? '#a83a3e' : tomC(pele, -0.35), 0, -0.073, 0.106, mulher ? 0.046 : 0.05, 0.014, 0.012);
		if (gente && !a.calvo) c.calota(cab, 0, 0.022, -0.012, 0.143, 1.72, { ey: 1.12, rx: -0.42 });
		if (a.calvo) c.juntar(peca('coroa', () => new THREE.TorusGeometry(1, 0.32, 6, 14, Math.PI)), cab, 0, 0.0, -0.01, { rx: -Math.PI / 2, sx: 0.125, sy: 0.125, sz: 0.12 });
		if (a.cab === 'coque') c.bola(cab, 0, 0.1, -0.13, 0.072);
		if (a.cab === 'medio') c.cil(cab, 0, -0.13, -0.04, 0.13, 0.142, 0.18, { ez: 0.8 });
		if (a.cab === 'longo') c.cil(cab, 0, -0.32, -0.07, 0.1, 0.14, 0.36, { ez: 0.62, rx: 0.08 });
		if (a.cab === 'ondas') { c.cil(cab, 0, -0.3, -0.075, 0.13, 0.145, 0.34, { ez: 0.62, rx: 0.08 }); for (const l of [-1, 1]) for (let i = 0; i < 4; i++) c.bola(cab, (0.115 + (i % 2) * 0.018) * l, -0.02 - i * 0.075, -0.02 - i * 0.012, 0.05); c.bola(cab, 0.05, 0.12, 0.05, 0.07); }
		if (a.cab === 'rabo' || lut && mulher) c.bola(cab, 0, 0.09, -0.14, 0.05).cil(cab, 0, -0.2, -0.17, 0.025, 0.05, 0.28, { rx: 0.2 });
		if (a.flor) c.bola('#f3e6d0', 0.125, 0.07, 0.04, 0.034).bola('#d8b35a', 0.142, 0.07, 0.056, 0.016);
		if (a.barba || cov) c.bola(cov ? '#c9c6b8' : cab, 0, -0.095, 0.045, 0.088, { ey: cov ? 1.9 : 0.9 }).caixa(cov ? '#c9c6b8' : cab, 0, -0.056, 0.118, 0.085, 0.02, 0.02);
		if (a.bigode) c.caixa(cab, 0, -0.055, 0.122, 0.1, 0.02, 0.022);
		if (a.oculos) for (const l of [-1, 1]) c.juntar(peca('aro', () => new THREE.TorusGeometry(1, 0.16, 5, 12)), '#2a211a', 0.048 * l, 0.02, 0.137, { sx: 0.034, sy: 0.034, sz: 0.034 });
		const ch = cov ? '#141416' : d.chapeu || '#33291f', f = cov ? 'cartola' : a.chapeu;
		if (f === 'palha') c.cil(ch, 0, 0.085, 0, 0.27, 0.25, 0.02, {}, 16).cil(ch, 0, 0.1, 0, 0.135, 0.115, 0.1, {}, 14).cil('#5a3423', 0, 0.1, 0, 0.138, 0.136, 0.03, {}, 14);
		if (f === 'fedora') c.cil(ch, 0, 0.08, 0, 0.215, 0.2, 0.018, { rx: 0.06 }, 16).cil(ch, 0, 0.095, 0, 0.142, 0.105, 0.12, {}, 14).cil('#7a2436', 0, 0.096, 0, 0.145, 0.14, 0.03, {}, 14);
		if (f === 'boina') c.bola(ch, 0, 0.1, 0.0, 0.158, { ey: 0.42 }).caixa(ch, 0, 0.072, 0.13, 0.17, 0.018, 0.1);
		if (f === 'bone') c.cil(ch, 0, 0.075, 0, 0.143, 0.165, 0.09, {}, 14).caixa('#111', 0, 0.075, 0.14, 0.17, 0.018, 0.1).bola('#d8b35a', 0, 0.115, 0.155, 0.02);
		if (f === 'cartola') c.cil(ch, 0, 0.09, 0, 0.24, 0.24, 0.022, {}, 16).cil(ch, 0, 0.1, 0, 0.13, 0.15, 0.27, {}, 14).cil('#5a1a1a', 0, 0.1, 0, 0.134, 0.137, 0.05, {}, 14);
	}
	b.cabeca.add(c.malha(m));
	if (osso || ac || cov) { const e = new THREE.MeshBasicMaterial({ color: new THREE.Color(ac ? '#c04dff' : cov ? '#7dff9a' : '#ff5a2a').multiplyScalar(4) }); for (const l of [-1, 1]) { const o = new THREE.Mesh(peca('bo6', () => new THREE.SphereGeometry(1, 6, 6)), e); o.scale.setScalar(ac ? 0.02 : 0.018); o.position.set(0.047 * l, 0.02, ac ? 0.13 : 0.135); b.cabeca.add(o); } }
	// Braços
	const om = osso ? 0.18 : ac ? 0.2 : (mulher ? 0.178 : 0.215) * (gente ? (a.forte || lut ? 1.12 : 1) : gh ? 1.42 : 1.22), nu = lut || a.saia === 'gala' || gh;
	const braco = l => {
		const c = grupo(b.tronco, om * l, 0.425, 0), j = grupo(c, 0, -0.26 * (gh ? 1.3 : 1), 0), M = new Molde(), N = new Molde(), g = osso ? 0.5 : lg * (gh ? 1.1 : 1), k = gh ? 1.3 : 1;
		M.bola(nu ? pele : cam, 0, 0, 0, 0.066 * g).cil(nu ? pele : cam, 0, -0.27 * k, 0, 0.046 * g, 0.06 * g, 0.27 * k);
		N.bola(nu ? pele : cam, 0, 0, 0, 0.046 * g).cil(nu || osso ? pele : ac ? cam : tomC(cam, 0.1), 0, -0.22 * k, 0, 0.036 * g * (ac ? 1.7 : 1), 0.046 * g, 0.22 * k).bola(tipo === 'lutador' ? '#8c1f1c' : a.ligas ? '#e8dcc6' : pele, 0, -0.265 * k, 0.01, (tipo === 'lutador' ? 0.085 : 0.047) * (osso ? 0.9 : g));
		c.add(M.malha(m)); j.add(N.malha(m)); return [c, j];
	};
	[b.bE, b.cE] = braco(-1); [b.bD, b.cD] = braco(1);
	b.mao = grupo(b.cD, 0, -0.265, 0.02);
	if (osso) b.mao.add(criarArma('lamina', '#8a8578')); if (cov) b.mao.add(criarArma('pa')); if (a.bengala) { b.bengala = new Molde().cil('#4a2d18', 0, -0.52, 0.02, 0.014, 0.016, 0.56).malha(m); b.mao.add(b.bengala); }
	const esc = tipo === 'coveiro' ? 1.65 : gh ? 1.12 : (d.grande || 1) * (mulher ? 0.96 : 1) * (d.id === 'leonor' ? 0.96 : 1);
	raiz.scale.setScalar(esc); b.curvado = gh ? 0.55 : cov ? 0.15 : ac ? 0.1 : d.idade > 70 ? 0.22 : 0; b.saia = !!saia || ac;
	return b;
}
function criarArma(forma, cor = '#b9bec6') {
	const M = new Molde();
	if (forma === 'lamina') M.cil('#3a2416', 0, -0.05, 0, 0.018, 0.018, 0.14, { rx: Math.PI / 2 }).caixa('#8a6a2c', 0, -0.015, 0.09, 0.16, 0.03, 0.03).caixa(cor, 0, -0.01, 0.4, 0.05, 0.016, 0.6);
	if (forma === 'machado') M.cil('#4a2f1b', 0, -0.36, 0.3, 0.018, 0.02, 0.76, { rx: Math.PI / 2 }).caixa(cor, 0, -0.12, 0.6, 0.02, 0.26, 0.16).caixa(tom(cor, 0.4), 0, -0.2, 0.6, 0.012, 0.06, 0.2);
	if (forma === 'maca') M.cil('#4a2f1b', 0, -0.32, 0.28, 0.018, 0.02, 0.66, { rx: Math.PI / 2 }).rocha(cor, 0, 0.01, 0.62, 0.09);
	if (forma === 'pa') M.cil('#4a2f1b', 0, -0.55, 0.3, 0.02, 0.02, 1.15, { rx: Math.PI / 2 }).caixa('#8b8f96', 0, -0.02, 0.98, 0.2, 0.03, 0.28);
	return M.malha(MAT.metal);
}
function bonecoMorcego(b) {
	const c = new Molde().bola('#2b2027', 0, 0, 0, 0.13, { ez: 1.4 }).bola('#38292f', 0, 0.06, 0.17, 0.09).cil('#2b2027', -0.05, 0.12, 0.17, 0.03, 0.004, 0.1).cil('#2b2027', 0.05, 0.12, 0.17, 0.03, 0.004, 0.1);
	b.anca = grupo(b.corpo, 0, 1, 0); b.anca.add(c.malha(b.m));
	const asa = l => { const g = grupo(b.anca, 0.08 * l, 0.03, 0), M = new Molde(), p = [[0, 0, -0.14], [0, 0, 0.12], [0.3 * l, 0.05, 0.18], [0.62 * l, 0, 0.02], [0.44 * l, 0, -0.16], [0.22 * l, 0, -0.1]]; for (let i = 1; i < 5; i++) { const t = [p[0], p[i], p[i + 1]], u = [[0, 0], [0, 1], [1, 1]]; M.face('#4a2a35', t, u).face('#4a2a35', [t[0], t[2], t[1]], u); } g.add(M.malha(b.m)); return g; };
	b.aE = asa(-1); b.aD = asa(1);
	const e = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3020').multiplyScalar(4) }); for (const l of [-1, 1]) { const o = new THREE.Mesh(peca('bo6', () => new THREE.SphereGeometry(1, 6, 6)), e); o.scale.setScalar(0.02); o.position.set(0.035 * l, 0.075, 0.245); b.anca.add(o); }
	return b;
}

// Pose do instante. `p` traz: anda, passo, corre, dorme, sentado, canta, danca, treina, golpe, lado, morto, giro, dorido, carga
function animarBoneco(b, p, t) {
	const S = Math.sin;
	if (b.tipo === 'morcego') {
		const f = S(t * 22) * 0.9; b.aE.rotation.z = -f; b.aD.rotation.z = f; b.anca.position.y = 1 + S(t * 5) * 0.08 - Math.min(1, p.morto * 3) * 0.9 - p.golpe * 0.25;
		b.anca.rotation.x = p.golpe * 0.6; b.corpo.rotation.z = p.morto ? 1.5 : 0; b.m.emissive.setRGB(p.dorido * 0.8, p.dorido * 0.5, p.dorido * 0.4); return;
	}
	const { pE, pD, jE, jD, bE, bD, cE, cD, corpo, anca, tronco, cabeca } = b, w = p.passo, k = p.anda ? (p.corre ? 1 : 0.62) : 0, resp = S(t * 2 + b.raiz.id) * 0.02;
	corpo.rotation.set(0, 0, 0); corpo.position.set(0, 0, 0); anca.position.y = 0.74 + Math.abs(S(w)) * 0.035 * k; anca.rotation.set(0, 0, 0);
	const amp = b.saia ? 0.5 : 0.85;
	pE.rotation.set(S(w) * amp * k, 0, 0); pD.rotation.set(-S(w) * amp * k, 0, 0); jE.rotation.x = Math.max(0, -Math.cos(w)) * 1.1 * k; jD.rotation.x = Math.max(0, Math.cos(w)) * 1.1 * k;
	bE.rotation.set(-S(w) * 0.75 * k, 0, 0.1 + resp); bD.rotation.set(S(w) * 0.75 * k, 0, -0.1 - resp); cE.rotation.set(-0.18 - k * 0.55, 0, 0); cD.rotation.set(-0.18 - k * 0.55, 0, 0);
	tronco.rotation.set(b.curvado + k * 0.12, S(w) * 0.1 * k, 0); cabeca.rotation.set(-b.curvado * 0.7, p.anda ? 0 : S(t * 0.7 + b.raiz.id) * 0.18, 0);
	if (b.curvado > 0.4) { bE.rotation.x -= 0.5; bD.rotation.x -= 0.5; }
	if (p.fala) { bD.rotation.x = -0.7 - S(t * 5) * 0.2; cD.rotation.x = -0.9 + S(t * 4) * 0.25; cabeca.rotation.x += S(t * 6) * 0.05; }
	if (p.sentado) { anca.position.y = 0.46; pE.rotation.x = pD.rotation.x = -1.45; jE.rotation.x = jD.rotation.x = 1.4; bE.rotation.x = bD.rotation.x = -0.5; cE.rotation.x = cD.rotation.x = -0.6; if (p.palmas) { bE.rotation.x = bD.rotation.x = -1; const q = Math.abs(S(t * 9)) * 0.3; bE.rotation.z = -0.3 + q; bD.rotation.z = 0.3 - q; } }
	if (p.come) { cD.rotation.x = -1.6 + S(t * 3) * 0.5; bD.rotation.x = -0.6; }
	if (p.trabalha) { bE.rotation.x = -0.75 + S(t * 3) * 0.12; bD.rotation.x = -0.75 - S(t * 3) * 0.12; cE.rotation.x = cD.rotation.x = -0.7; tronco.rotation.x += 0.12; }
	if (p.rega) { tronco.rotation.x += 0.55 + S(t * 1.6) * 0.12; bE.rotation.x = bD.rotation.x = -0.6 + S(t * 3.2) * 0.25; }
	if (p.canta) { bD.rotation.x = -1.5; bD.rotation.z = 0.35; cD.rotation.x = -1.5; bE.rotation.z = 0.5 + S(t * 1.3) * 0.4; bE.rotation.x = -0.5 + S(t * 1.7) * 0.3; cabeca.rotation.x = -0.18 + S(t * 2.6) * 0.08; anca.rotation.y = S(t * 2.6) * 0.14; anca.position.x = S(t * 2.6) * 0.03; }
	else anca.position.x = 0;
	if (p.danca) { const q = t * 3.4; anca.rotation.y = S(q * 0.5) * 1.1; anca.position.x = S(q) * 0.1; tronco.rotation.z = S(q) * 0.14; bE.rotation.z = 1.4 + S(q) * 0.8; bD.rotation.z = -1.4 + S(q) * 0.8; bE.rotation.x = bD.rotation.x = -0.4; pE.rotation.x = S(q) * 0.35; pD.rotation.x = -S(q) * 0.35; jE.rotation.x = jD.rotation.x = 0.25; }
	if (p.guarda || p.treina) { bE.rotation.set(-1.0, 0, -0.25); cE.rotation.x = -1.75; bD.rotation.set(-1.0, 0, 0.25); cD.rotation.x = -1.75; if (!p.anda) { pE.rotation.x = -0.25; pD.rotation.x = 0.25; jD.rotation.x = 0.3; anca.position.y = 0.71 + S(t * 7) * 0.015; } if (p.treina) { const q = S(t * 6.5); (q > 0 ? bE : bD).rotation.x = -1 - Math.abs(q) * 0.55; (q > 0 ? cE : cD).rotation.x = -1.75 + Math.abs(q) * 1.7; tronco.rotation.y = q * 0.35; } }
	if (p.carga > 0) { bD.rotation.set(-2.7, 0, -0.2); cD.rotation.x = -0.5; tronco.rotation.y = 0.35; tronco.rotation.x -= 0.12; }
	if (p.golpe > 0) {
		const g = 1 - p.golpe, s = g < 0.3 ? -g / 0.3 : (g - 0.3) / 0.7 * 2 - 1, sq = s < -0.99 ? 0 : 1 - Math.pow(1 - (s + 1) / 2, 3);
		if (p.arma) { bD.rotation.set(-2.5 + sq * 2.1, 0, p.lado * (0.7 - sq * 1.3)); cD.rotation.x = -0.35; tronco.rotation.y = p.lado * (0.55 - sq * 1.1); tronco.rotation.x += sq * 0.22; }
		else { const e = p.lado > 0, x = S(Math.min(1, g * 1.5) * Math.PI); (e ? bE : bD).rotation.x = -1 - x * 0.6; (e ? cE : cD).rotation.x = -1.75 + x * 1.75; tronco.rotation.y = (e ? -1 : 1) * x * 0.5; tronco.rotation.x += x * 0.12; }
	}
	if (p.giro) { corpo.rotation.y = p.giro * Math.PI * 4; bD.rotation.set(-1.5, 0, -0.2); cD.rotation.x = 0; bE.rotation.z = 1.2; }
	if (p.dorme) { corpo.rotation.x = -Math.PI / 2; corpo.position.set(0, 0.52, 0.72); bE.rotation.x = bD.rotation.x = 0; pE.rotation.x = pD.rotation.x = 0; }
	if (p.morto > 0) { const q = Math.min(1, p.morto * 3); corpo.rotation.x = -Math.PI / 2 * q * q; corpo.position.y = 0.1 * q - Math.max(0, p.morto - 1) * 1.2; bE.rotation.z = q; bD.rotation.z = -q; }
	b.m.emissive.setRGB(p.dorido * 0.7 + (b.luz || 0), p.dorido * 0.45 + (b.luz || 0), p.dorido * 0.35 + (b.luz || 0));
}

// --- Carro dos anos 30
function criarCarro(cor) {
	const M = new Molde(), N = new Molde(), g = new THREE.Group(), esc = tom(cor, -0.45);
	M.caixa(cor, -0.12, 0.26, 0, 0.82, 0.24, 0.5).caixa(cor, 0.42, 0.26, 0, 0.42, 0.2, 0.34).caixa('#c9c3b2', 0.65, 0.24, 0, 0.03, 0.24, 0.28).caixa(cor, -0.16, 0.5, 0, 0.56, 0.06, 0.48).caixa('#1a2128', -0.16, 0.56, 0, 0.52, 0.18, 0.43).caixa(cor, -0.16, 0.73, 0, 0.6, 0.05, 0.5);
	for (const x of [-0.44, 0.12]) for (const z of [-0.23, 0.23]) M.caixa(cor, x, 0.55, z, 0.05, 0.2, 0.04);
	for (const z of [-0.29, 0.29]) { M.caixa(esc, 0.0, 0.2, z, 0.62, 0.04, 0.12); for (const x of [-0.43, 0.43]) { M.calota(esc, x, 0.17, z, 0.2, 1.45, { ez: 0.42 }); N.cil('#15151a', x, 0.155 - 0.05, z, 0.15, 0.15, 0.1, { rx: Math.PI / 2 }, 14).cil('#b8ad90', x, 0.155 - 0.056, z, 0.07, 0.07, 0.112, { rx: Math.PI / 2 }, 10); } }
	M.cil('#15151a', -0.6, 0.24, 0, 0.13, 0.13, 0.08, { rz: Math.PI / 2 }, 12);
	g.add(M.malha(mat({ roughness: 0.35, metalness: 0.35 })), N.malha(MAT.liso));
	const farol = new THREE.MeshBasicMaterial({ color: '#fff0c0' }); for (const z of [-0.2, 0.2]) { const o = new THREE.Mesh(peca('bo6', () => new THREE.SphereGeometry(1, 6, 6)), farol); o.scale.setScalar(0.055); o.position.set(0.66, 0.38, z); g.add(o); }
	g.farol = farol; g.scale.setScalar(1.12);
	return g;
}
