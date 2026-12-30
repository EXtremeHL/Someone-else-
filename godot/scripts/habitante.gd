class_name Habitante
extends Node2D
## Um habitante da vila: necessidades, decisões (modo auto), movimento e desenho.
## O mesmo corpo serve para o modo auto e para o controlo do jogador: só muda quem decide.

enum Estado { PARADO, A_CAMINHO, A_FAZER }

const VELOCIDADE := 85.0          ## píxeis por segundo de simulação
const RAIO := 8.0
const DIST_CONVERSA := 75.0

var jogo: Jogo
var d: Dictionary                 ## ficha em Dados.HABITANTES
var id: String
var nome: String

# Necessidades: 100 = satisfeito, 0 = em falta.
var energia := 90.0
var comida := 60.0
var social := 60.0
var dinheiro := 40.0

var estado := Estado.PARADO
var atividade := ""
var motivo := ""
var ponto: Ponto = null
var controlado := false
var carro: Carro = null

var pensamento := ""
var fala := ""
var diario: Array[String] = []
var afinidade := {}               ## id -> 0..100

var _caminho := PackedVector2Array()
var _i := 0
var _tempo := 0.0                 ## horas de jogo na actividade actual
var _duracao := 1.0
var _reavaliar := 0.0
var _pausa := 0.0                 ## segundos de simulação parado (conversa)
var _espera_rua := 0.0
var _desvio := 0.0
var _fala_t := 0.0                ## segundos reais
var _pensar_t := 0.0
var _estranheza := 0.0            ## segundos reais a estranhar depois de ser largado
var _ultima_conversa := {}        ## id -> tempo total em horas
var _proximas_compras := 0.0      ## hora total a partir da qual volta a faltar qualquer coisa
var _dir := Vector2.DOWN
var _passo := 0.0
var _anda := false


func preparar(p_jogo: Jogo, ficha: Dictionary) -> void:
	jogo = p_jogo
	d = ficha
	id = d["id"]
	nome = d["nome"]
	name = id
	energia = jogo.rng.randf_range(82, 96)
	comida = jogo.rng.randf_range(45, 65)
	social = jogo.rng.randf_range(35, 75)
	dinheiro = jogo.rng.randi_range(25, 70)
	_proximas_compras = jogo.rng.randf_range(0.0, 48.0)
	for p in jogo.mundo.pontos:
		if p.dono == id:
			position = p.pos
	# A família e os colegas de casa já se conhecem bem.
	for outro in Dados.HABITANTES:
		if outro["id"] != id:
			afinidade[outro["id"]] = 60.0 if outro["casa"] == d["casa"] else 20.0


func primeiro_nome() -> String:
	return nome.get_slice(" ", 0)


func a_fazer(que: String) -> bool:
	return estado == Estado.A_FAZER and atividade == que


func a_dormir() -> bool:
	return a_fazer("dormir")


func em_horario() -> bool:
	return _entre(jogo.hora(), d["inicio"], d["fim"])


func descricao() -> String:
	if carro != null:
		return "Ao volante"
	if _pausa > 0.0:
		return "À conversa"
	if atividade == "" or estado == Estado.PARADO:
		return "Sem nada para fazer" if not controlado else "Às tuas ordens"
	var t := _texto_atividade(atividade, ponto, 1 if estado == Estado.A_FAZER else 0)
	if ponto != null and ponto.local != "":
		t += " · " + jogo.mundo.nome_local(ponto.local)
	return t


## Textos próprios para os "trabalhos" que não são bem trabalho. n: 0 a caminho, 1 a fazer, 2 diário.
func _texto_atividade(que: String, p: Ponto, n: int) -> String:
	if que == "trabalhar" and p != null and Dados.TRABALHOS.has(p.tipo):
		return Dados.TRABALHOS[p.tipo][n]
	return Dados.ATIVIDADES[que][n]


static func _entre(h: float, a: float, b: float) -> bool:
	return (h >= a and h < b) if a <= b else (h >= a or h < b)


# --- Simulação -------------------------------------------------------------------------------

## dt em segundos de simulação (1 s = 1 minuto de jogo).
func simular(dt: float) -> void:
	var horas := dt / 60.0
	_anda = false
	_atualizar_necessidades(horas)
	if _pausa > 0.0:
		_pausa -= dt
		return
	if estado == Estado.A_FAZER:
		_tempo += horas
	if controlado:
		_acao_do_jogador()
		return
	if _desvio > 0.0:
		_desvio -= dt
		if _desvio <= 0.0:
			_retomar_caminho()
		return
	_reavaliar -= horas
	if _reavaliar <= 0.0:
		_reavaliar = 0.15
		_rever_decisao()
	if estado == Estado.A_CAMINHO:
		_seguir_caminho(dt)


func _atualizar_necessidades(h: float) -> void:
	var dorme := a_dormir()
	energia += h * (12.5 if dorme else (-5.4 if a_fazer("trabalhar") else -4.4))
	if a_fazer("comer"):
		comida += h * 130.0
	else:
		comida -= h * (3.0 if dorme else 7.0)
	if a_fazer("conviver"):
		var perto := companhia()
		social += h * (50.0 if not perto.is_empty() else 10.0)
		for o in perto:
			afinidade[o.id] = minf(100.0, afinidade[o.id] + h * 6.0)
	elif not dorme:
		social -= h * (2.0 if a_fazer("trabalhar") else 4.0)
	if a_fazer("trabalhar") and id != "americo" and id != "leonor":
		dinheiro += h * 7.0
	energia = clampf(energia, 0, 100)
	comida = clampf(comida, 0, 100)
	social = clampf(social, 0, 100)


## Pessoas acordadas e paradas aqui ao lado.
func companhia() -> Array[Habitante]:
	var r: Array[Habitante] = []
	for o in jogo.habitantes:
		if o != self and o.carro == null and not o.a_dormir() and not o._anda \
				and o.estado != Estado.A_CAMINHO \
				and o.position.distance_to(position) < DIST_CONVERSA \
				and jogo.mundo.edificio_em(o.position) == jogo.mundo.edificio_em(position):
			r.append(o)
	return r


# --- Decisões (modo auto) --------------------------------------------------------------------

## Avalia todas as actividades. Devolve [actividade, pontuação, motivo] da melhor para a pior.
func avaliar() -> Array:
	var h := jogo.hora()
	var noite := _entre(h, d["deitar"], d["acordar"])
	var r := []
	if energia < 18.0:
		r.append(["dormir", 98.0, "está a cair de sono"])
	elif noite:
		r.append(["dormir", 82.0 + (100.0 - energia) * 0.12, "já é hora de dormir"])
	elif energia < 40.0 and not em_horario():
		r.append(["dormir", 45.0 + (40.0 - energia), "precisa de descansar"])

	var refeicao := _entre(h, d["acordar"], d["acordar"] + 1.25) or _entre(h, 12.0, 14.5) or _entre(h, 19.0, 21.5)
	if comida < 22.0:
		r.append(["comer", 96.0, "está com muita fome"])
	elif refeicao and comida < 72.0:
		r.append(["comer", 81.0, "está na hora da refeição"])
	else:
		r.append(["comer", (100.0 - comida) * 0.75, "apetece-lhe petiscar"])

	if em_horario():
		r.append(["trabalhar", 65.0, "os patos estão à espera" if d["posto"] == "patos" else "está no horário"])
	var tarde := 0.5 if noite else 1.0
	if social < 12.0:
		r.append(["conviver", 78.0 * tarde, "sente-se só"])
	else:
		r.append(["conviver", (12.0 + (100.0 - social) * 0.55) * tarde, "apetece-lhe companhia"])
	r.append(["passear", 30.0 * tarde + _capricho(0), "quer apanhar ar"])
	r.append(["lazer", 28.0 + _capricho(1), "quer um momento de sossego"])
	if dinheiro > 25.0 and _entre(h, 9.0, 18.5) and jogo.tempo_total > _proximas_compras:
		r.append(["compras", 50.0, "faltam coisas em casa"])
	r.sort_custom(func(a: Array, b: Array) -> bool: return a[1] > b[1])
	return r


## Variação que muda de hora a hora, para os dias não serem todos iguais.
func _capricho(n: int) -> float:
	return float(hash([id, n, int(jogo.tempo_total)]) % 1000) / 1000.0 * 16.0


func _rever_decisao() -> void:
	if atividade == "" or estado == Estado.PARADO:
		decidir()
		return
	var notas := avaliar()
	var atual := 0.0
	for n: Array in notas:
		if n[0] == atividade:
			atual = n[1]
	if estado == Estado.A_CAMINHO:
		if notas[0][1] > atual + 22.0:
			decidir()
		return
	var acabou := false
	match atividade:
		"dormir":
			var noite := _entre(jogo.hora(), d["deitar"], d["acordar"])
			acabou = not noite and energia > 60.0
			atual = 97.0
		"comer":
			acabou = comida >= 96.0
			atual = 97.0
		"trabalhar":
			acabou = not em_horario()
			if not acabou and d.get("itinerante", false) and _tempo > _duracao:
				_comecar("trabalhar", motivo)
				return
		"conviver":
			acabou = social > 94.0 or _tempo > _duracao
		_:
			acabou = _tempo > _duracao
	if acabou or notas[0][1] > atual + 14.0:
		decidir()


func decidir() -> void:
	for n: Array in avaliar():
		if _comecar(n[0], n[2]):
			return
	_libertar_ponto()
	estado = Estado.PARADO
	atividade = ""


func _comecar(que: String, porque: String) -> bool:
	var p := _escolher_ponto(que)
	if p == null:
		return false
	var c := jogo.mundo.caminho(position, p.pos)
	if c.is_empty():
		return false
	var nova := que != atividade
	_ocupar(p)
	_caminho = c
	_i = 0
	# Não recuar até ao centro da célula onde já estamos.
	if _caminho.size() > 1:
		_i = 1 if position.distance_to(_caminho[1]) < Mundo.T * 1.05 else 0
	atividade = que
	motivo = porque
	estado = Estado.A_CAMINHO
	_tempo = 0.0
	if nova:
		_registar(_texto_atividade(que, p, 2) + _sufixo_local(p))
		_pensar_t = 0.0
	return true


func _sufixo_local(p: Ponto) -> String:
	return " · " + jogo.mundo.nome_local(p.local)


func _escolher_ponto(que: String) -> Ponto:
	var h := jogo.hora()
	var melhor: Ponto = null
	var nota := -INF
	for p in jogo.mundo.pontos:
		if not p.livre_para(self) or Dados.ATIVIDADE_DO_PONTO[p.tipo] != que:
			continue
		var n := -position.distance_to(p.pos) / 60.0 + jogo.rng.randf() * 4.0
		var casa_alheia: bool = p.local.begins_with("casa") and p.local != d["casa"]
		match que:
			"dormir":
				if p.dono != id:
					continue
			"trabalhar":
				if p.tipo != d["posto"] or (p.tipo == "trabalho" and p.local != d["local"]):
					continue
				if p == ponto:
					n -= 50.0
			"comer":
				if casa_alheia or not jogo.mundo.aberto(p.local, h):
					continue
				if p.local != d["casa"] and dinheiro < 12.0:
					continue
			"conviver":
				if not jogo.mundo.aberto(p.local, h):
					continue
				if p.local in ["clinica", "correios"]:
					continue
				for o in jogo.habitantes:
					if o != self and o.ponto != null and o.atividade == "conviver" and o.ponto.pos.distance_to(p.pos) < DIST_CONVERSA:
						n += 12.0 + afinidade[o.id] * 0.1
			_:
				if casa_alheia or not jogo.mundo.aberto(p.local, h):
					continue
		if n > nota:
			nota = n
			melhor = p
	return melhor


func _ocupar(p: Ponto) -> void:
	_libertar_ponto()
	ponto = p
	p.ocupante = self


func _libertar_ponto() -> void:
	if ponto != null and ponto.ocupante == self:
		ponto.ocupante = null
	ponto = null


func _seguir_caminho(dt: float) -> void:
	if _i >= _caminho.size():
		_chegar()
		return
	var alvo := _caminho[_i]
	# Antes de pisar a estrada, deixa passar os carros.
	var c := Mundo.celula(alvo)
	if jogo.mundo.e_estrada(c) and not jogo.mundo.e_estrada(Mundo.celula(position)) \
			and _espera_rua < 5.0 and jogo.carro_a_chegar(alvo):
		_espera_rua += dt
		_dir = position.direction_to(alvo)
		return
	_espera_rua = maxf(0.0, _espera_rua - dt * 0.5)
	var falta := VELOCIDADE * dt * (0.7 if energia < 10.0 else 1.0)
	while falta > 0.0 and _i < _caminho.size():
		alvo = _caminho[_i]
		var dist := position.distance_to(alvo)
		if dist > 0.01:
			_dir = position.direction_to(alvo)
		if dist <= falta:
			position = alvo
			falta -= dist
			_i += 1
		else:
			position = position.move_toward(alvo, falta)
			falta = 0.0
	_anda = true
	_passo += dt * 10.0
	if _i >= _caminho.size():
		_chegar()


func _chegar() -> void:
	_anda = false
	if ponto == null:
		estado = Estado.PARADO
		return
	_fazer(ponto)


## Começa a actividade do ponto onde estamos (usado pelo modo auto e pelo jogador).
func _fazer(p: Ponto) -> void:
	position = p.pos
	atividade = Dados.ATIVIDADE_DO_PONTO[p.tipo]
	estado = Estado.A_FAZER
	_tempo = 0.0
	_dir = Vector2.DOWN
	match atividade:
		"comer": _pagar(p, 6.0)
		"compras":
			_pagar(p, 8.0)
			_proximas_compras = jogo.tempo_total + jogo.rng.randf_range(30.0, 60.0)
	match atividade:
		"conviver": _duracao = jogo.rng.randf_range(0.8, 1.8)
		"trabalhar": _duracao = jogo.rng.randf_range(0.5, 0.9)
		"lazer": _duracao = jogo.rng.randf_range(0.8, 1.5)
		_: _duracao = jogo.rng.randf_range(0.25, 0.5)


func _pagar(p: Ponto, preco: float) -> void:
	if not p.local.begins_with("casa"):
		dinheiro = maxf(0.0, dinheiro - preco)


func _retomar_caminho() -> void:
	if ponto == null:
		decidir()
		return
	_caminho = jogo.mundo.caminho(position, ponto.pos)
	_i = 0
	estado = Estado.A_CAMINHO


# --- Possessão -------------------------------------------------------------------------------

func tomar_controlo() -> void:
	controlado = true
	_pausa = 0.0
	_desvio = 0.0
	_estranheza = 0.0
	motivo = ""
	if estado != Estado.A_FAZER:
		_parar()
	_pensar_t = 0.0


## O jogador larga o corpo: o habitante olha para o relógio e para as necessidades e decide.
func largar() -> void:
	if not controlado:
		return
	if carro != null:
		carro.sair()
	controlado = false
	_estranheza = 6.0
	_pensar_t = 0.0
	_registar("Voltou a si · " + local_atual())
	_parar()
	decidir()


func _parar() -> void:
	_libertar_ponto()
	estado = Estado.PARADO
	atividade = ""
	_caminho = PackedVector2Array()


func local_atual() -> String:
	return jogo.mundo.nome_local(jogo.mundo.local_em(position))


## Movimento directo do jogador. Devolve verdadeiro se saiu do sítio.
func mover(dir: Vector2, dt: float, correr: bool) -> bool:
	if dir == Vector2.ZERO or carro != null:
		return false
	if estado == Estado.A_FAZER:
		_parar()
	_pausa = 0.0
	dir = dir.limit_length(1.0)
	var v := VELOCIDADE * 1.25
	if energia < 5.0:
		v *= 0.55
	elif correr:
		v *= 1.7
		energia = maxf(0.0, energia - dt * 0.12)
	var antes := position
	var passo := dir * v * dt
	if jogo.mundo.cabe(position + Vector2(passo.x, 0), RAIO):
		position.x += passo.x
	if jogo.mundo.cabe(position + Vector2(0, passo.y), RAIO):
		position.y += passo.y
	_dir = dir.normalized()
	_anda = true
	_passo += dt * 12.0
	return position != antes


## O jogador carrega em E junto de um ponto. Devolve uma mensagem de erro, ou "" se correu bem.
func usar_ponto(p: Ponto) -> String:
	if not p.livre_para(self):
		return "Está ocupado por %s." % p.ocupante.primeiro_nome()
	if not jogo.mundo.aberto(p.local, jogo.hora()) and p.tipo in ["comer", "compras"]:
		return "A esta hora já não servem ninguém aqui."
	var preco: float = {"comer": 6.0, "compras": 8.0}.get(p.tipo, 0.0)
	if not p.local.begins_with("casa") and dinheiro < preco:
		return "Não há dinheiro que chegue (%d €)." % int(preco)
	if p.tipo == "comer" and comida > 95.0:
		return "%s não consegue comer mais nada." % primeiro_nome()
	if p.tipo == "cama" and energia > 97.0:
		return "%s não tem sono nenhum." % primeiro_nome()
	_ocupar(p)
	_fazer(p)
	_registar(_texto_atividade(atividade, p, 2) + _sufixo_local(p))
	_pensar_t = 0.0
	return ""


func parar_acao() -> void:
	_parar()


func _acao_do_jogador() -> void:
	if estado != Estado.A_FAZER:
		return
	match atividade:
		"dormir":
			if energia >= 100.0:
				_parar()
				jogo.avisar("%s acordou com as energias repostas." % primeiro_nome())
		"comer":
			if comida >= 100.0:
				_parar()
				jogo.avisar("%s ficou satisfeit%s." % [primeiro_nome(), d["g"]])
		"compras":
			if _tempo > _duracao:
				_parar()
				jogo.avisar("Compras feitas.")


## O jogador, no corpo de "self", mete conversa com outra pessoa.
func conversar(o: Habitante) -> void:
	_dir = position.direction_to(o.position)
	if o.a_dormir():
		o.dizer(Dados.FALAS["dormir"][0])
		return
	o._dir = -_dir
	o._pausa = 5.0
	var ha: float = jogo.tempo_total - float(_ultima_conversa.get(o.id, -99.0))
	if ha < 0.5:
		o.dizer("Já pusemos a conversa em dia! Até logo.")
		return
	_ultima_conversa[o.id] = jogo.tempo_total
	var tema: String = "caminho" if o.estado != Estado.A_FAZER else o.atividade
	o.dizer(Dados.FALAS[tema].pick_random())
	for par: Array in [[self, o], [o, self]]:
		par[0].social = minf(100.0, par[0].social + 14.0)
		par[0].afinidade[par[1].id] = minf(100.0, par[0].afinidade[par[1].id] + 5.0)
	_registar("Falou com " + o.primeiro_nome())
	o._registar("Falou com " + primeiro_nome())


## Um carro passa demasiado perto: salta para o lado.
func desviar(para: Vector2) -> void:
	if jogo.mundo.cabe(position + para, RAIO):
		position += para
	if not controlado:
		if estado == Estado.A_FAZER:
			estado = Estado.A_CAMINHO
		_desvio = 1.0
	if _fala_t <= 0.0:
		dizer(["Ei! Cuidado!", "Olha a passadeira!", "Então, isso são modos?"].pick_random())
		social = maxf(0.0, social - 3.0)


# --- Pensamentos, falas e diário -------------------------------------------------------------

func dizer(t: String) -> void:
	fala = t
	_fala_t = 3.5


func _registar(t: String) -> void:
	diario.push_front("%s  %s" % [jogo.hora_texto(), t])
	if diario.size() > 8:
		diario.resize(8)


## dt em segundos reais, para se conseguir ler mesmo com o tempo acelerado.
func pensar(dt: float) -> void:
	if _fala_t > 0.0:
		_fala_t -= dt
		if _fala_t <= 0.0:
			fala = ""
	_estranheza = maxf(0.0, _estranheza - dt)
	_pensar_t -= dt
	if _pensar_t <= 0.0:
		_pensar_t = 6.0
		pensamento = _novo_pensamento()


func _novo_pensamento() -> String:
	var temas: Array = []
	if a_dormir():
		temas = Dados.PENSAMENTOS["dormir"]
	elif _estranheza > 0.0:
		temas = Dados.PENSAMENTOS["largado"]
	elif energia < 20.0 or atividade == "dormir":  # ainda a caminho da cama
		temas = Dados.PENSAMENTOS["sono"]
	elif comida < 30.0 and not a_fazer("comer"):
		temas = Dados.PENSAMENTOS["fome"]
	elif social < 20.0 and not a_fazer("conviver"):
		temas = Dados.PENSAMENTOS["solidao"]
	elif controlado and em_horario() and d["posto"] != "patos" and not a_fazer("trabalhar") and randf() < 0.4:
		temas = Dados.PENSAMENTOS["falta"]
	elif controlado and randf() < 0.45:
		temas = Dados.PENSAMENTOS["controlado"]
	elif a_fazer("conviver") and not companhia().is_empty() and randf() < 0.5:
		var o: Habitante = companhia().pick_random()
		temas = ["%s tem sempre uma história para contar." % o.primeiro_nome(),
			"Gosto de conversar com %s." % o.primeiro_nome()] if afinidade[o.id] > 40.0 else \
			["Ainda conheço mal %s." % o.primeiro_nome(), "Do que é que se fala com %s?" % o.primeiro_nome()]
	elif atividade == "" or randf() < 0.45:
		temas = d["frases"]
	else:
		temas = Dados.PENSAMENTOS[atividade]
	var escolhas := temas.filter(func(t: String) -> bool: return t != pensamento)
	return (escolhas.pick_random() as String).replace("{o}", d["g"])


# --- Desenho ---------------------------------------------------------------------------------

func _process(_d: float) -> void:
	visible = carro == null
	# Em casa fica debaixo do telhado (4); na rua passa-lhe à frente.
	z_index = 3 if jogo.mundo.edificio_em(position) != "" else 5
	queue_redraw()


func _draw() -> void:
	var pele: Color = d["pele"]
	var cabelo: Color = d["cabelo"]
	var camisa: Color = d["camisa"]
	if a_dormir():
		draw_circle(Vector2(0, -7), 5.5, pele)
		draw_arc(Vector2(0, -7), 4.5, PI, TAU, 12, cabelo, 4.0)
		draw_rect(Rect2(-9, -2, 18, 15), Color("7f9cc0"))
		draw_rect(Rect2(-9, -2, 18, 3), Color("f4f0e6"))
		return
	if jogo.corpo == self:
		var cor := Color("ff9d3c") if controlado else Color("b08cff")
		draw_set_transform(Vector2(0, 8), 0, Vector2(1, 0.5))
		draw_arc(Vector2.ZERO, 15, 0, TAU, 28, cor, 3.0, true)
		draw_set_transform(Vector2.ZERO)
	draw_set_transform(Vector2(0, 8), 0, Vector2(9, 4))
	draw_circle(Vector2.ZERO, 1, Color(0, 0, 0, 0.25))
	var balanco := sin(_passo) if _anda else 0.0
	draw_set_transform(Vector2(0, -absf(balanco) * 1.2))
	draw_rect(Rect2(-5, 1 + balanco * 2, 4, 7), Color("3a3f4b"))
	draw_rect(Rect2(1, 1 - balanco * 2, 4, 7), Color("3a3f4b"))
	draw_rect(Rect2(-9, -7 - balanco * 2, 3, 8), camisa.darkened(0.2))
	draw_rect(Rect2(6, -7 + balanco * 2, 3, 8), camisa.darkened(0.2))
	draw_rect(Rect2(-6, -8, 12, 11), camisa)
	var c := Vector2(0, -13)
	draw_circle(c, 7, cabelo)
	if _dir.y > -0.6:
		draw_circle(c + Vector2(_dir.x * 2.5, 1.6), 5.2, pele)
		var olho := c + Vector2(_dir.x * 3.5, 1.5)
		if absf(_dir.x) < 0.8:
			draw_circle(olho + Vector2(-2, 0), 0.9, Color("2a2320"))
		if absf(_dir.x) < 0.8 or _dir.x != 0.0:
			draw_circle(olho + Vector2(2 * (signf(_dir.x) if absf(_dir.x) >= 0.8 else 1.0) * 0.8, 0), 0.9, Color("2a2320"))
	if d.has("chapeu"):
		draw_rect(Rect2(c + Vector2(-9, -4), Vector2(18, 2.5)), d["chapeu"])
		draw_rect(Rect2(c + Vector2(-5.5, -9), Vector2(11, 6)), d["chapeu"])
	draw_set_transform(Vector2.ZERO)
