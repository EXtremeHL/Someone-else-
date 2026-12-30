class_name Carro
extends Node2D
## Carro. Ou anda sozinho num circuito (trânsito), ou está estacionado e pode ser conduzido.

const COMPRIMENTO := 44.0
const LARGURA_CARRO := 22.0
const V_MAX := 230.0

var jogo: Jogo
var cor := Color.RED
var condutor: Habitante = null
var velocidade := 0.0
var circuito: Curve2D = null
var buzina := 0.0

var _s := 0.0
var _sentido := 1
var _origem := Vector2.ZERO
var _origem_ang := 0.0
var _abandonado := 0.0            ## horas de jogo longe do lugar


func estacionar(p: Vector2, ang: float) -> void:
	position = p
	rotation = ang
	_origem = p
	_origem_ang = ang


func por_em_circuito(c: Curve2D, inicio: float, sentido: int) -> void:
	circuito = c
	_s = inicio * c.get_baked_length()
	_sentido = sentido
	_colocar()


func automatico() -> bool:
	return circuito != null


func simular(dt: float) -> void:
	buzina = maxf(0.0, buzina - dt)
	if automatico():
		var alvo := 95.0
		if _obstaculo():
			alvo = 0.0
			if velocidade < 5.0 and jogo.corpo != null and jogo.corpo.controlado and position.distance_to(jogo.corpo.position) < 80:
				buzina = 0.4
		velocidade = move_toward(velocidade, alvo, (420.0 if alvo == 0.0 else 90.0) * dt)
		_s = fposmod(_s + velocidade * dt * _sentido, circuito.get_baked_length())
		_colocar()
	elif condutor == null:
		velocidade = 0.0
		if position.distance_to(_origem) > 40.0:
			_abandonado += dt / 60.0
			if _abandonado > 1.0 and _origem_livre():
				_abandonado = 0.0
				estacionar(_origem, _origem_ang)
		else:
			_abandonado = 0.0


func _colocar() -> void:
	position = circuito.sample_baked(_s)
	var frente := circuito.sample_baked(fposmod(_s + 6.0 * _sentido, circuito.get_baked_length()))
	rotation = (frente - position).angle()


func _origem_livre() -> bool:
	for c in jogo.carros:
		if c != self and c.position.distance_to(_origem) < 60.0:
			return false
	return true


func _obstaculo() -> bool:
	for h in jogo.habitantes:
		if h.carro == null:
			var l := to_local(h.position)
			if l.x > -10 and l.x < 68 and absf(l.y) < 17:
				return true
	for c in jogo.carros:
		if c != self and not (c.automatico() and c._sentido != _sentido):
			var l := to_local(c.position)
			if l.x > 0 and l.x < 80 and absf(l.y) < 26:
				return true
	return false


# --- Condução pelo jogador -------------------------------------------------------------------

func entrar(h: Habitante) -> void:
	h.parar_acao()
	condutor = h
	h.carro = self
	h.position = position


## Sai para a célula livre mais próxima, de preferência ao lado da porta.
func sair() -> void:
	if condutor == null:
		return
	var h := condutor
	var lugar := Vector2.INF
	for lado: Vector2 in [Vector2(0, -24), Vector2(0, 24), Vector2(-36, 0), Vector2(36, 0)]:
		var p := to_global(lado)
		if jogo.mundo.cabe(p, Habitante.RAIO):
			lugar = p
			break
	h.position = lugar if lugar != Vector2.INF else Mundo.centro(jogo.mundo.celula_livre_perto(position))
	h.carro = null
	condutor = null
	velocidade = 0.0


## acelerador e volante entre -1 e 1.
func conduzir(acelerador: float, volante: float, dt: float) -> void:
	var c := Mundo.celula(position)
	var maximo := V_MAX if jogo.mundo.tipo_chao(c) in [Mundo.Chao.ESTRADA, Mundo.Chao.PASSADEIRA] else 110.0
	if acelerador > 0.0:
		velocidade = move_toward(velocidade, maximo * acelerador, (170.0 if velocidade >= 0 else 380.0) * dt)
	elif acelerador < 0.0:
		velocidade = move_toward(velocidade, 80.0 * acelerador, (380.0 if velocidade > 0 else 120.0) * dt)
	else:
		velocidade = move_toward(velocidade, 0.0, 90.0 * dt)
	if velocidade > maximo:
		velocidade = move_toward(velocidade, maximo, 300.0 * dt)
	var ang := rotation + volante * 2.7 * clampf(velocidade / 80.0, -1.0, 1.0) * dt
	var destino := position + Vector2.from_angle(ang) * velocidade * dt
	_afastar_pessoas(dt)
	if _cabe(destino, ang):
		position = destino
		rotation = ang
	elif _cabe(position + Vector2.from_angle(rotation) * velocidade * dt, rotation):
		position += Vector2.from_angle(rotation) * velocidade * dt
	else:
		velocidade *= -0.25
		if absf(velocidade) < 6.0:
			velocidade = 0.0
	if condutor != null:
		condutor.position = position


func _cabe(p: Vector2, ang: float) -> bool:
	var t := Transform2D(ang, p)
	for x: float in [-0.5, -0.375, -0.25, -0.125, 0.0, 0.125, 0.25, 0.375, 0.5]:
		for y: float in [-0.5, -0.25, 0.0, 0.25, 0.5]:
			if jogo.mundo.solido(Mundo.celula(t * Vector2(x * COMPRIMENTO, y * LARGURA_CARRO))):
				return false
	# Aproximar-se de outro carro ou de alguém é proibido; afastar-se é sempre permitido.
	for c in jogo.carros:
		if c != self:
			for a: float in [-11.0, 11.0]:
				for b: float in [-11.0, 11.0]:
					var o := c.to_global(Vector2(b, 0))
					var dist := (t * Vector2(a, 0)).distance_to(o)
					if dist < 22.0 and dist < to_global(Vector2(a, 0)).distance_to(o):
						return false
	for h in jogo.habitantes:
		if h.carro == null:
			var l := t.affine_inverse() * h.position
			if absf(l.x) < 26 and absf(l.y) < 14 and p.distance_to(h.position) < position.distance_to(h.position):
				return false
	return true


func _afastar_pessoas(dt: float) -> void:
	if absf(velocidade) < 12.0:
		return
	for h in jogo.habitantes:
		if h.carro != null or jogo.mundo.edificio_em(h.position) != "":
			continue
		var l := to_local(h.position)
		if l.x * signf(velocidade) > -20 and absf(l.x) < 30 + absf(velocidade) * 0.35 and absf(l.y) < 21:
			var lado := 1.0 if l.y >= 0 else -1.0
			h.desviar(Vector2.from_angle(rotation + PI / 2 * lado) * 190.0 * dt)


# --- Desenho ---------------------------------------------------------------------------------

func _process(_d: float) -> void:
	queue_redraw()


func _draw() -> void:
	var c := COMPRIMENTO
	var l := LARGURA_CARRO
	draw_rect(Rect2(-c / 2 + 2, -l / 2 + 3, c, l), Color(0, 0, 0, 0.22))
	for x: float in [-13.0, 13.0]:
		draw_rect(Rect2(x - 5, -l / 2 - 1.5, 10, l + 3), Color("23242a"))
	draw_rect(Rect2(-c / 2, -l / 2, c, l), cor)
	draw_rect(Rect2(-c / 2, -l / 2, c, l), cor.darkened(0.35), false, 1.5)
	draw_rect(Rect2(-14, -l / 2 + 2.5, 24, l - 5), Color("2f3d4a"))
	draw_rect(Rect2(-9, -l / 2 + 2, 13, l - 4), cor.lightened(0.12))
	for y: float in [-7.5, 7.5]:
		draw_circle(Vector2(c / 2 - 2, y), 2.4, Color("fff2b8"))
		draw_circle(Vector2(-c / 2 + 2, y), 2, Color("e0332c"))
	if condutor != null:
		draw_arc(Vector2.ZERO, 32, 0, TAU, 32, Color("ff9d3c"), 2.0, true)
