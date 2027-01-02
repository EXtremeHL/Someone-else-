"use strict";
// ===== Habitantes =====
const PARADO = 0, CAMINHO = 1, FAZER = 2, VEL = 85, RAIO = 8, PERTO = 75;

class Habitante {
  constructor(d) {
    d = { ...d }; // cópia: quem compra uma loja muda de profissão e de posto
    Object.assign(this, {
      d, id: d.id, nome: d.nome, energia: acaso(82, 96), comida: acaso(45, 65), social: acaso(35, 75), dinheiro: Math.round(acaso(25, 70)),
      estado: PARADO, atividade: '', motivo: '', ponto: null, controlado: false, carro: null, pensamento: '', fala: '', diario: [], afinidade: {},
      rota: [], i: 0, tempo: 0, duracao: 1, rever: 0, pausa: 0, espera: 0, desvio: 0, falaT: 0, pensarT: 0, estranheza: 0, conversas: {},
      compras: acaso(0, 14), dir: { x: 0, y: 1 }, passo: 0, anda: false,
      // Vida nova: sonho, amor, fama, perícias e combate
      sonho: SONHOS[d.id], par: '', casado: false, amor: {}, galanteio: {}, flores: {}, segue: null, encontro: null, fama: 0,
      pericias: { forca: 0, voz: 0, negocio: 0, charme: 0 }, arena: 0, objetivo: 0, concertos: 0,
      nivel: 1, xp: 0, pocoes: 2, equip: { arma: null, corpo: null, joia: null }, mochila: [], fundo: 0,
      recarga: {}, golpe: 0, golpeLado: 1, dorido: 0, gelo: 0, investida: null, refazer: 0, corre: false,
    });
    if (d.id === 'helena') { this.pericias.forca = 420; this.arena = 5; this.fama = 40; this.nivel = 6; }
    if (d.id === 'gil') { this.pericias.voz = 200; this.fama = 25; }
    if (d.id === 'valentina') { this.pericias.charme = 300; this.fama = 30; }
    const casal = CASAIS.find(c => c.includes(d.id));
    if (casal) { this.par = casal.find(o => o !== d.id); this.casado = true; this.amor[this.par] = 100; }
    const cama = pontos.find(p => p.dono === d.id);
    this.x = cama.x; this.y = cama.y;
    for (const o of HABITANTES) if (o.id !== d.id) this.afinidade[o.id] = o.casa === d.casa || FAMILIAS[o.id] && FAMILIAS[o.id] === FAMILIAS[d.id] ? 60 : 20;
  }
  get primeiro() { return this.nome.split(' ')[0]; }
  aFazer(q) { return this.estado === FAZER && this.atividade === q; }
  get transe() { return this === jogo.eu && jogo.corpo !== this; } // o corpo que deixaste para trás
  get dorme() { return this.aFazer('dormir'); }
  get horario() { return entre(jogo.hora, this.d.inicio, this.d.fim); }
  texto(q, p, n) { if (q === 'trabalhar' && this === jogo.eu && !this.d.loja && !TRABALHOS[p.tipo]) return ['À procura de um biscate', 'A fazer um biscate', 'Fez um biscate'][n]; return (q === 'trabalhar' && p && TRABALHOS[p.tipo] || ATIVIDADES[q])[n]; }
  descricao() {
    if (this.transe) return 'Em transe';
    if (this.carro) return 'Ao volante';
    if (naCripta(this)) return 'Nas catacumbas · Piso ' + cripta.piso;
    if (this.segue) return (this.segue.id === this.par ? 'De braço dado com ' : 'Com ') + this.segue.primeiro;
    if (this.pausa > 0) return 'À conversa';
    if (!this.atividade || this.estado === PARADO) return this === jogo.eu ? 'Por tua conta' : this.controlado ? 'Às tuas ordens' : 'Sem nada para fazer';
    return this.texto(this.atividade, this.ponto, this.estado === FAZER ? 1 : 0) + (this.ponto ? ' · ' + nomeLocal(this.ponto.local) : '');
  }

  // dt em segundos de simulação: 1 s = 1 minuto de jogo
  simular(dt) {
    const h = dt / 60;
    this.anda = false;
    if (this.transe) return;
    this.necessidades(h);
    this.recuperar(dt);
    if (this.pausa > 0) { this.pausa -= dt; return; }
    if (this.estado === FAZER) this.tempo += h;
    if (this.controlado) return this.acaoDoJogador();
    if (this.segue) return this.acompanhar(dt);
    if (this.desvio > 0) { this.desvio -= dt; if (this.desvio <= 0) this.retomar(); return; }
    this.rever -= h;
    if (this.rever <= 0) { this.rever = 0.15; this.reverDecisao(); }
    if (this.estado === CAMINHO) this.seguir(dt);
  }
  necessidades(h) {
    const dorme = this.dorme, trab = this.aFazer('trabalhar');
    this.energia += h * (dorme ? 12.5 : (trab ? -5.4 : -4.4) * (this.comida < 10 ? 1.5 : 1)); // de barriga vazia cansa-se mais depressa
    this.comida += h * (this.aFazer('comer') ? 130 : dorme ? -3 : -7);
    if (this.aFazer('conviver')) {
      const c = this.companhia();
      this.namoriscar(c, h);
      this.social += h * (c.length ? 50 : 10);
      for (const o of c) this.afinidade[o.id] = Math.min(100, this.afinidade[o.id] + h * 6);
    } else if (!dorme) this.social -= h * (trab ? 2 : 4);
    if (trab && !this.d.loja && !['patos', 'aula'].includes(this.ponto.tipo)) this.dinheiro += h * 7;
    this.praticar(h);
    for (const k of ['energia', 'comida', 'social']) this[k] = limitar(this[k], 0, 100);
  }
  companhia() {
    return jogo.gente.filter(o => o !== this && !o.carro && !o.dorme && !o.anda && o.estado !== CAMINHO && dist(o, this) < PERTO && edificioEm(o) === edificioEm(this));
  }

  // --- Decisões (modo auto): pontua cada actividade e escolhe a melhor
  avaliar() {
    const h = jogo.hora, d = this.d, noite = entre(h, d.deitar, d.acordar), r = [], tarde = noite ? 0.5 : 1;
    const capricho = n => hash(this.id + n + Math.floor(jogo.tempo)) % 1000 / 1000 * 16;
    if (this.energia < 18) r.push(['dormir', 98, 'está a cair de sono']);
    else if (noite) r.push(['dormir', 82 + (100 - this.energia) * 0.12, 'já é hora de dormir']);
    else if (this.energia < 40 && !this.horario) r.push(['dormir', 85 - this.energia, 'precisa de descansar']);
    const refeicao = entre(h, d.acordar, d.acordar + 1.25) || entre(h, 12, 14.5) || entre(h, 19, 21.5);
    if (this.comida < 22) r.push(['comer', 96, 'está com muita fome']);
    else if (refeicao && this.comida < 72) r.push(['comer', 81, 'está na hora da refeição']);
    else r.push(['comer', (100 - this.comida) * 0.75, 'apetece-lhe petiscar']);
    if (this.horario) r.push(['trabalhar', 65, d.posto === 'patos' ? 'os patos estão à espera' : 'está no horário']);
    if (this.social < 12) r.push(['conviver', 78 * tarde, 'sente-se só']);
    else r.push(['conviver', (12 + (100 - this.social) * 0.55) * tarde, 'apetece-lhe companhia']);
    this.sonhar(r, h, tarde, capricho);
    r.push(['passear', 30 * tarde + capricho(0), 'quer apanhar ar'], ['lazer', 28 + capricho(1), 'quer um momento de sossego']);
    if (this.dinheiro > 12 && entre(h, 9, 19) && jogo.tempo > this.compras) { // uma loja nova aberta tira qualquer um do trabalho por um bocadinho
      const nova = Object.keys(lojas).some(id => lojas[id].dono !== this.id && lojaAberta(id));
      if (nova || this.dinheiro > 25) r.push(['compras', nova ? 80 : 50, nova ? 'quer ver a loja nova' : 'faltam coisas em casa']);
    }
    return r.sort((a, b) => b[1] - a[1]);
  }
  reverDecisao() {
    if (!this.atividade || this.estado === PARADO) return this.decidir();
    const notas = this.avaliar(), melhor = notas[0][1];
    let atual = Math.max(0, ...notas.filter(n => n[0] === this.atividade).map(n => n[1]));
    if (this.estado === CAMINHO) { if (melhor > atual + 22) this.decidir(); return; }
    let fim;
    switch (this.atividade) {
      case 'dormir': fim = !entre(jogo.hora, this.d.deitar, this.d.acordar) && this.energia > 60; atual = 97; break;
      case 'comer': fim = this.comida >= 96; atual = 97; break;
      case 'trabalhar':
        fim = !this.horario;
        if (!fim && this.d.itinerante && this.tempo > this.duracao) return void this.comecar('trabalhar', this.motivo);
        break;
      case 'conviver': fim = this.social > 94 || this.tempo > this.duracao; break;
      default: fim = this.tempo > this.duracao;
    }
    if (fim || melhor > atual + 14) this.decidir();
  }
  decidir() {
    for (const [q, , m] of this.avaliar()) if (this.comecar(q, m)) return;
    this.parar();
  }
  comecar(q, motivo) {
    if (this.segue) return true;
    const p = this.escolherPonto(q);
    if (!p) return false;
    const c = caminho(this, p);
    if (!c.length) return false;
    const nova = q !== this.atividade;
    this.ocupar(p);
    this.rota = c;
    this.i = c.length > 1 && dist(this, c[1]) < T * 1.05 ? 1 : 0;
    Object.assign(this, { atividade: q, motivo, estado: CAMINHO, tempo: 0 });
    if (nova) { this.registar(this.texto(q, p, 2) + ' · ' + nomeLocal(p.local)); this.pensarT = 0; }
    return true;
  }
  escolherPonto(q) {
    const h = jogo.hora, d = this.d;
    let melhor = null, nota = -Infinity;
    for (const p of pontos) {
      if (p.ocupante && p.ocupante !== this || (q === 'trabalhar' ? p.tipo !== this.d.posto : ATIVIDADE_DO_PONTO[p.tipo] !== q)) continue;
      let n = -dist(this, p) / 60 + Math.random() * 4;
      const alheia = p.local.startsWith('casa') && p.local !== d.casa;
      if (q === 'dormir') { if (p.dono !== this.id) continue; }
      else if (q === 'trabalhar') {
        if (p.tipo !== d.posto || p.tipo === 'trabalho' && p.local !== d.local) continue;
        if (p === this.ponto) n -= 50;
      } else {
        if (!aberto(p.local, h)) continue;
        if (q === 'conviver') {
          if (['clinica', 'correios'].includes(p.local)) continue;
          if (p.local === 'taberna') n += 9; else if (p.local === 'arena') n -= 4;
          if (jogo.evento && jogo.evento.local === p.local) n += 30;
          for (const o of jogo.gente) if (o !== this && o.ponto && o.atividade === 'conviver' && dist(o.ponto, p) < PERTO) n += 12 + this.afinidade[o.id] * 0.1;
        } else if (q === 'compras') { const loja = lojas[p.local]; if (loja) { if (!lojaAberta(p.local)) continue; n += 6 + donoDaLoja(p.local).fama * 0.08 + loja.fama * 0.1 - loja.preco * 4; } }
        else if (q === 'cantar' && p.tipo !== 'palco') continue;
        else if (alheia || q === 'comer' && p.local !== d.casa && this.dinheiro < 12) continue;
      }
      if (n > nota) { nota = n; melhor = p; }
    }
    return melhor;
  }
  ocupar(p) { this.soltar(); this.ponto = p; p.ocupante = this; }
  soltar() { if (this.ponto && this.ponto.ocupante === this) this.ponto.ocupante = null; this.ponto = null; }
  seguir(dt) {
    let a = this.rota[this.i];
    if (!a) return this.chegar();
    if (eEstrada(cel(a.x), cel(a.y)) && !eEstrada(cel(this.x), cel(this.y)) && this.espera < 5 && jogo.carroAChegar(a)) { this.espera += dt; this.olhar(a); return; }
    this.espera = Math.max(0, this.espera - dt * 0.5);
    let falta = VEL * dt * (this.energia < 10 ? 0.7 : 1);
    while (falta > 0 && (a = this.rota[this.i])) {
      const k = dist(this, a);
      this.olhar(a);
      if (k <= falta) { this.x = a.x; this.y = a.y; falta -= k; this.i++; }
      else { this.x += (a.x - this.x) / k * falta; this.y += (a.y - this.y) / k * falta; falta = 0; }
    }
    this.anda = true; this.passo += dt * 10;
    if (this.i >= this.rota.length) this.chegar();
  }
  olhar(p) { const k = dist(this, p); if (k > 0.01) this.dir = { x: (p.x - this.x) / k, y: (p.y - this.y) / k }; }
  chegar() { this.anda = false; if (this.ponto) this.fazer(this.ponto); else this.estado = PARADO; }
  fazer(p) {
    const q = p.tipo === this.d.posto && this.horario && !this.controlado ? 'trabalhar' : ATIVIDADE_DO_PONTO[p.tipo], fora = !p.local.startsWith('casa');
    Object.assign(this, { x: p.x, y: p.y, atividade: q, estado: FAZER, tempo: 0, dir: { x: 0, y: p.tipo === 'aula' ? -1 : 1 } });
    if (q === 'comer' && fora) this.dinheiro = Math.max(0, this.dinheiro - 6);
    if (q === 'compras') {
      if (lojas[p.local]) venderA(this, p.local); else this.dinheiro = Math.max(0, this.dinheiro - 8);
      this.compras = jogo.tempo + acaso(7, 20);
    }
    this.duracao = acaso(...({ conviver: [0.8, 1.8], trabalhar: [0.5, 0.9], lazer: [0.8, 1.5], cantar: [0.7, 1.4], treinar: [0.8, 1.6] }[q] || [0.25, 0.5]));
  }
  retomar() {
    if (!this.ponto) return this.segue || this.decidir();
    this.rota = caminho(this, this.ponto); this.i = 0; this.estado = CAMINHO;
  }

  // --- Possessão
  tomar() {
    Object.assign(this, { controlado: true, segue: null, encontro: null, pausa: 0, desvio: 0, estranheza: 0, motivo: '', pensarT: 0 });
    if (this.estado !== FAZER) this.parar();
  }
  largar() {
    if (!this.controlado) return;
    if (this.carro) this.carro.sair();
    if (naCripta(this)) sairDaCripta(this);
    dispensar(this);
    Object.assign(this, { controlado: false, estranheza: 6, pensarT: 0 });
    this.registar('Voltou a si · ' + nomeLocal(localEm(this)));
    this.parar(); this.decidir();
  }
  parar() { this.soltar(); this.estado = PARADO; this.atividade = ''; this.rota = []; }
  mover(vx, vy, dt, correr) {
    const k = Math.hypot(vx, vy);
    if (k < 0.01 || this.carro) return;
    if (this.estado === FAZER) this.parar();
    this.pausa = 0;
    const m = Math.min(1, k) / k;
    this.corre = correr;
    let v = 122 * (1 + bonus(this, 'pes') / 100) * (this.gelo > 0 ? 0.6 : 1);
    if (this.energia < 5) v *= 0.55;
    else if (correr) { v *= 1.45; this.energia = Math.max(0, this.energia - dt * 0.05); }
    const nx = this.x + vx * m * v * dt, ny = this.y + vy * m * v * dt;
    if (cabe(nx, this.y, RAIO)) this.x = nx;
    if (cabe(this.x, ny, RAIO)) this.y = ny;
    this.dir = { x: vx / k, y: vy / k }; this.anda = true; this.passo += dt * 12;
  }
  usar(p) {
    const fora = !p.local.startsWith('casa'), preco = { comer: fora ? 6 : 0, compras: 8 }[p.tipo] || 0;
    if (p.ocupante && p.ocupante !== this && ['palco', 'danca', 'treino'].includes(p.tipo) && !p.ocupante.controlado) {
      const o = p.ocupante; o.dizer(p.tipo === 'treino' ? 'É todo teu.' : 'O palco é teu. Mostra-lhes.'); o.parar(); o.desvio = 0; o.comecar('conviver', 'cedeu o lugar') || o.decidir();
    }
    if (p.ocupante && p.ocupante !== this) return `Está ocupado por ${p.ocupante.primeiro}.`;
    if (['comer', 'compras'].includes(p.tipo) && !aberto(p.local, jogo.hora)) return lojas[p.local] ? 'Não está ninguém ao balcão.' : 'A esta hora já não servem ninguém aqui.';
    if (this.dinheiro < preco) return `Não há dinheiro que chegue (${preco} €).`;
    if (p.tipo === 'comer' && this.comida > 95) return `${this.primeiro} não consegue comer mais nada.`;
    if (p.tipo === 'cama' && this.energia > 97) return `${this.primeiro} não tem sono nenhum.`;
    this.ocupar(p); this.fazer(p);
    this.registar(this.texto(this.atividade, p, 2) + ' · ' + nomeLocal(p.local));
    this.pensarT = 0;
    return '';
  }
  acaoDoJogador() {
    if (this.aFazer('treinar') && this.energia < 8) { this.parar(); avisar(`${this.primeiro} já não levanta os braços. Precisa de descansar.`); }
    if (this.dorme && this.energia >= 100) { this.parar(); avisar(`${this.primeiro} acordou com as energias repostas.`); }
    else if (this.aFazer('comer') && this.comida >= 100) { this.parar(); avisar(`${this.primeiro} ficou satisfeit${this.d.g}.`); }
    else if (this.aFazer('compras') && this.tempo > this.duracao) { this.parar(); avisar('Compras feitas.'); }
  }
  conversar(o) {
    this.olhar(o);
    if (o.dorme) return o.dizer(FALAS.dormir[0]);
    o.olhar(this); o.pausa = 5;
    if (jogo.tempo - (this.conversas[o.id] ?? -99) < 0.5) return o.dizer('Já pusemos a conversa em dia! Até logo.');
    this.conversas[o.id] = jogo.tempo;
    o.dizer(escolher(FALAS[o.estado === FAZER ? o.atividade : 'caminho']));
    for (const [a, b] of [[this, o], [o, this]]) {
      a.social = Math.min(100, a.social + 14);
      a.afinidade[b.id] = Math.min(100, a.afinidade[b.id] + 5);
      a.registar('Falou com ' + b.primeiro);
    }
  }
  desviar(dx, dy) {
    if (cabe(this.x + dx, this.y + dy, RAIO)) { this.x += dx; this.y += dy; }
    if (!this.controlado) { if (this.estado === FAZER) this.estado = CAMINHO; this.desvio = 1; }
    if (this.falaT <= 0) { this.dizer(escolher(['Ei! Cuidado!', 'Olha a passadeira!', 'Então, isso são modos?'])); this.social = Math.max(0, this.social - 3); }
  }

  // --- Pensamentos, falas e diário
  dizer(t) { this.fala = t; this.falaT = 3.5; }
  registar(t) { this.diario.unshift([horaTexto(), t]); this.diario.length = Math.min(8, this.diario.length); }
  pensar(dt) { // segundos reais, para se ler mesmo com o tempo acelerado
    if (this.falaT > 0 && (this.falaT -= dt) <= 0) this.fala = '';
    this.estranheza = Math.max(0, this.estranheza - dt);
    if ((this.pensarT -= dt) <= 0) { this.pensarT = 6; this.pensamento = this.novoPensamento(); }
  }
  novoPensamento() {
    const P = PENSAMENTOS, r = Math.random(), c = this.aFazer('conviver') ? this.companhia() : [];
    let l;
    if (naCripta(this)) return escolher(P.cripta);
    if (this.dorme) l = P.dormir;
    else if (this.estranheza > 0) l = P.largado;
    else if (this.energia < 20 || this.atividade === 'dormir') l = P.sono; // ainda a caminho da cama
    else if (this.comida < 30 && !this.aFazer('comer')) l = P.fome;
    else if (this.social < 20 && !this.aFazer('conviver')) l = P.solidao;
    else if (this === jogo.eu && r < 0.5) l = this.d.frases;
    else if (this.controlado && this.horario && this.d.posto !== 'patos' && !this.aFazer('trabalhar') && r < 0.4) l = P.falta;
    else if (this.controlado && this !== jogo.eu && r < 0.6) l = P.controlado;
    else if (this.par && !this.casado && r < 0.3) l = P.apaixonado;
    else if (this.d.loja && r < 0.35) l = P.loja;
    else if (c.length && r < 0.5) {
      const o = escolher(c), n = o.primeiro;
      l = this.afinidade[o.id] > 40 ? [`${n} tem sempre uma história para contar.`, `Gosto de conversar com ${n}.`] : [`Ainda conheço mal ${n}.`, `Do que é que se fala com ${n}?`];
    } else if (!this.atividade || Math.random() < 0.45) l = this.d.frases;
    else l = P[this.atividade] || this.d.frases;
    return escolher(l.filter(t => t !== this.pensamento)).replace('{o}', this.d.g);
  }
}
