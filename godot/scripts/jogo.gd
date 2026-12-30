class_name Jogo
extends Node2D
## Nó principal: relógio, câmara, modos (vila / observar / controlar) e teclado e rato.

enum Modo { VILA, OBSERVAR, CONTROLAR }

const VELOCIDADES := [1.0, 3.0, 10.0, 30.0]
const PASSO_MAX := 0.1

@export var semente := 0                ## 0 = vila diferente em cada arranque
@export var hora_inicial := 7.0

var rng := RandomNumberGenerator.new()
var mundo: Mundo
var habitantes: Array[Habitante] = []
var carros: Array[Carro] = []
var telhados := {}
var camara := Camera2D.new()
var hud: Hud

var modo := Modo.VILA
var corpo: Habitante = null
var tempo_total := 0.0                  ## horas de jogo desde a meia-noite do primeiro dia
var pausado := false
var indice_vel := 0
var telhados_visiveis := true
var ajuda_visivel := true
var aviso := ""
var alvo_e := {}                        ## o que a tecla E faz neste momento

var _aviso_t := 0.0
var _zoom_vila := 0.64
var _zoom_corpo := 2.0
var _arrastar := false


func _ready() -> void:
	if semente == 0:
		rng.randomize()
	else:
		rng.seed = semente
		seed(semente)
	tempo_total = hora_inicial
	mundo = Mundo.new()
	mundo.name = "Mundo"
	add_child(mundo)
	_criar_carros()
	for ficha in Dados.HABITANTES:
		var h := Habitante.new()
		h.z_index = 3
		h.preparar(self, ficha)
		habitantes.append(h)
		add_child(h)
	var copas := Copas.new()
	copas.mundo = mundo
	copas.z_index = 6
	add_child(copas)
	for id: String in Dados.EDIFICIOS:
		var t := Telhado.new()
		t.rect = Dados.EDIFICIOS[id]["rect"]
		t.cor = Dados.EDIFICIOS[id]["cor"]
		t.z_index = 4
		telhados[id] = t
		add_child(t)
	var noite := Noite.new()
	noite.jogo = self
	noite.z_index = 8
	add_child(noite)
	camara.position = Vector2(960, 640)
	camara.zoom = Vector2.ONE * _zoom_vila
	add_child(camara)
	hud = Hud.new()
	hud.jogo = self
	add_child(hud)
	for h in habitantes:
		_estado_inicial(h)


## Quem ainda está em horas de sono começa a dormir; os outros decidem o que fazer.
func _estado_inicial(h: Habitante) -> void:
	if Habitante._entre(hora(), h.d["deitar"], h.d["acordar"]):
		for p in mundo.pontos:
			if p.dono == h.id:
				h._ocupar(p)
				h._fazer(p)
				h._registar("A dormir · " + mundo.nome_local(p.local))
	else:
		h.decidir()


func _criar_carros() -> void:
	# Circula-se pela direita: o circuito interior roda num sentido, o exterior no outro.
	var interior := _circuito(Rect2(19.5, 13.5, 21, 13))
	var exterior := _circuito(Rect2(18.5, 12.5, 23, 15))
	for v: Array in [[interior, 0.1, 1, "4f7fb0"], [interior, 0.6, 1, "d9d4c7"], [exterior, 0.3, -1, "5f8a5a"]]:
		var c := _novo_carro(Color(v[3] as String))
		c.por_em_circuito(v[0], v[1], v[2])
	for v: Array in [[Vector2(8, 13.5), 0.0, "d4483b"], [Vector2(41.5, 6), -PI / 2, "e2b13c"], [Vector2(50, 26.5), PI, "7b5aa6"], [Vector2(18.5, 33), PI / 2, "3e9c94"]]:
		_novo_carro(Color(v[2] as String)).estacionar(v[0] * Mundo.T, v[1])


func _novo_carro(cor: Color) -> Carro:
	var c := Carro.new()
	c.jogo = self
	c.cor = cor
	c.z_index = 2
	carros.append(c)
	add_child(c)
	return c


## Rectângulo de cantos arredondados, percorrido no sentido dos ponteiros do relógio.
func _circuito(r: Rect2) -> Curve2D:
	var a := r.position * Mundo.T
	var b := r.end * Mundo.T
	const R := 26.0
	const K := R * 0.55
	var c := Curve2D.new()
	c.add_point(Vector2(a.x + R, a.y), Vector2(-K, 0), Vector2.ZERO)
	c.add_point(Vector2(b.x - R, a.y), Vector2.ZERO, Vector2(K, 0))
	c.add_point(Vector2(b.x, a.y + R), Vector2(0, -K), Vector2.ZERO)
	c.add_point(Vector2(b.x, b.y - R), Vector2.ZERO, Vector2(0, K))
	c.add_point(Vector2(b.x - R, b.y), Vector2(K, 0), Vector2.ZERO)
	c.add_point(Vector2(a.x + R, b.y), Vector2.ZERO, Vector2(-K, 0))
	c.add_point(Vector2(a.x, b.y - R), Vector2(0, K), Vector2.ZERO)
	c.add_point(Vector2(a.x, a.y + R), Vector2.ZERO, Vector2(0, -K))
	c.add_point(Vector2(a.x + R, a.y), Vector2(-K, 0), Vector2.ZERO)
	return c


# --- Relógio ---------------------------------------------------------------------------------

func hora() -> float:
	return fposmod(tempo_total, 24.0)


func dia() -> int:
	return int(tempo_total / 24.0) + 1


func hora_texto() -> String:
	var m := int(hora() * 60.0)
	return "%02d:%02d" % [m / 60, m % 60]


## A controlar alguém o tempo corre a 1x, excepto enquanto o corpo faz uma actividade.
func velocidade() -> float:
	if pausado:
		return 0.0
	if modo == Modo.CONTROLAR and corpo.estado != Habitante.Estado.A_FAZER:
		return 1.0
	return VELOCIDADES[indice_vel]


func avancar(delta: float) -> void:
	var falta := delta * velocidade()
	while falta > 0.0001:
		var p := minf(falta, PASSO_MAX)
		passo(p)
		falta -= p


## Um passo da simulação (1 segundo = 1 minuto de jogo).
func passo(dt: float) -> void:
	tempo_total += dt / 60.0
	for h in habitantes:
		h.simular(dt)
	for c in carros:
		c.simular(dt)


func carro_a_chegar(p: Vector2) -> bool:
	for c in carros:
		if absf(c.velocidade) > 15.0:
			var l := c.to_local(p) * signf(c.velocidade)
			if l.x > -30 and l.x < 110 and absf(l.y) < 30:
				return true
	return false


# --- Modos -----------------------------------------------------------------------------------

func entrar(h: Habitante) -> void:
	if corpo == h:
		return
	if corpo != null:
		corpo.largar()
	corpo = h
	modo = Modo.OBSERVAR
	ajuda_visivel = false
	h._pensar_t = 0.0


func alternar_controlo() -> void:
	if corpo == null:
		return
	if modo == Modo.OBSERVAR:
		modo = Modo.CONTROLAR
		corpo.tomar_controlo()
	else:
		modo = Modo.OBSERVAR
		corpo.largar()


func sair() -> void:
	if corpo == null:
		return
	corpo.largar()
	corpo = null
	modo = Modo.VILA
	alvo_e = {}


func saltar(sentido: int) -> void:
	var i := habitantes.find(corpo)
	entrar(habitantes[posmod(i + sentido, habitantes.size()) if i >= 0 else 0])


func avisar(t: String) -> void:
	aviso = t
	_aviso_t = 3.5


# --- Ciclo principal -------------------------------------------------------------------------

func _process(delta: float) -> void:
	delta = minf(delta, 0.1)
	_aviso_t -= delta
	if _aviso_t <= 0.0:
		aviso = ""
	if not pausado:
		if modo == Modo.CONTROLAR:
			_controlar(delta)
		avancar(delta)
	for h in habitantes:
		h.pensar(delta if not pausado else 0.0)
	if modo == Modo.CONTROLAR:
		alvo_e = procurar_alvo()
	_mover_camara(delta)
	_atualizar_telhados(delta)


static func direcao_teclas() -> Vector2:
	var v := Vector2.ZERO
	if Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT):
		v.x -= 1
	if Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT):
		v.x += 1
	if Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP):
		v.y -= 1
	if Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN):
		v.y += 1
	return v


func _controlar(delta: float) -> void:
	var v := direcao_teclas()
	if corpo.carro != null:
		corpo.carro.conduzir(-v.y, v.x, delta)
	else:
		corpo.mover(v.normalized(), delta, Input.is_physical_key_pressed(KEY_SHIFT))


## Descobre o que a tecla E faz: sair do carro, parar, falar, usar um ponto ou entrar num carro.
func procurar_alvo() -> Dictionary:
	var h := corpo
	if h == null:
		return {}
	if h.carro != null:
		return {"tipo": "sair_carro", "texto": "Sair do carro", "pos": h.position}
	if h.estado == Habitante.Estado.A_FAZER:
		return {"tipo": "parar", "texto": "Parar", "pos": h.position}
	var melhor := {}
	var dist := INF
	var ed := mundo.edificio_em(h.position)
	for p in mundo.pontos:
		var x := p.pos.distance_to(h.position)
		if x < 30.0 and x < dist and p.livre_para(h) and mundo.edificio_em(p.pos) == ed:
			dist = x
			melhor = {"tipo": "ponto", "obj": p, "texto": Dados.NOMES_PONTO[p.tipo], "pos": p.pos}
	for o in habitantes:
		var x := o.position.distance_to(h.position)
		if o != h and o.carro == null and x < 44.0 and x < dist and mundo.edificio_em(o.position) == ed:
			dist = x
			melhor = {"tipo": "pessoa", "obj": o, "texto": "Falar com " + o.primeiro_nome(), "pos": o.position}
	for c in carros:
		var x := maxf(0.0, c.position.distance_to(h.position) - 14.0)
		if not c.automatico() and x < 34.0 and x < dist:
			dist = x
			melhor = {"tipo": "carro", "obj": c, "texto": "Conduzir", "pos": c.position}
	return melhor


func interagir() -> void:
	if modo != Modo.CONTROLAR or pausado:
		return
	var a := procurar_alvo()
	match a.get("tipo", ""):
		"sair_carro": corpo.carro.sair()
		"parar": corpo.parar_acao()
		"pessoa": corpo.conversar(a["obj"])
		"carro": (a["obj"] as Carro).entrar(corpo)
		"ponto":
			var erro := corpo.usar_ponto(a["obj"])
			if erro != "":
				avisar(erro)


func _mover_camara(delta: float) -> void:
	var z := _zoom_vila
	var alvo := camara.position
	if corpo != null:
		z = _zoom_corpo * (0.75 if corpo.carro != null else 1.0)
		alvo = corpo.position
		camara.position = camara.position.lerp(alvo, 1.0 - exp(-7.0 * delta))
	else:
		camara.position += direcao_teclas().normalized() * 700.0 * delta / z
		camara.position = camara.position.clamp(Vector2.ZERO, Vector2(Mundo.LARGURA, Mundo.ALTURA) * Mundo.T)
	# O painel ocupa a esquerda do ecrã: centra-se a acção no espaço que sobra.
	var desvio := -Hud.LARGURA_PAINEL * 0.5 / z
	var k := 1.0 - exp(-6.0 * delta)
	camara.zoom = camara.zoom.lerp(Vector2.ONE * z, k)
	camara.offset.x = lerpf(camara.offset.x, desvio, k)


func _atualizar_telhados(delta: float) -> void:
	var meu := mundo.edificio_em(corpo.position) if corpo != null else ""
	var acesos := {}
	for h in habitantes:
		if not h.a_dormir():
			acesos[mundo.edificio_em(h.position)] = true
	for id: String in telhados:
		var t: Telhado = telhados[id]
		t.luz = acesos.has(id) and Noite.fator_noite(hora()) > 0.3
		var a := 0.0 if id == meu else (1.0 if telhados_visiveis else 0.1)
		t.modulate.a = move_toward(t.modulate.a, a, delta * 5.0)


## Verdadeiro se há um telhado opaco por cima desta posição.
func escondido(p: Vector2) -> bool:
	var e := mundo.edificio_em(p)
	return e != "" and telhados[e].modulate.a > 0.5


# --- Teclado e rato --------------------------------------------------------------------------

func _input(ev: InputEvent) -> void:
	if not (ev is InputEventKey and ev.pressed and not ev.echo):
		return
	var tecla: Key = ev.physical_keycode if ev.physical_keycode != KEY_NONE else ev.keycode
	var usada := true
	match tecla:
		KEY_TAB: alternar_controlo()
		KEY_ESCAPE:
			if ajuda_visivel:
				ajuda_visivel = false
			else:
				sair()
		KEY_E: interagir()
		KEY_SPACE: pausado = not pausado
		KEY_1, KEY_2, KEY_3, KEY_4:
			indice_vel = tecla - KEY_1
			pausado = false
		KEY_N: saltar(1)
		KEY_B: saltar(-1)
		KEY_T: telhados_visiveis = not telhados_visiveis
		KEY_H, KEY_F1: ajuda_visivel = not ajuda_visivel
		_: usada = false
	if usada:
		get_viewport().set_input_as_handled()


func _unhandled_input(ev: InputEvent) -> void:
	if ev is InputEventMouseButton:
		match ev.button_index:
			MOUSE_BUTTON_LEFT:
				if ev.pressed:
					var h := habitante_em(get_canvas_transform().affine_inverse() * ev.position)
					if h != null:
						entrar(h)
			MOUSE_BUTTON_RIGHT, MOUSE_BUTTON_MIDDLE:
				_arrastar = ev.pressed
			MOUSE_BUTTON_WHEEL_UP:
				_zoom(1.12)
			MOUSE_BUTTON_WHEEL_DOWN:
				_zoom(1.0 / 1.12)
	elif ev is InputEventMouseMotion and _arrastar and corpo == null:
		camara.position -= ev.relative / camara.zoom.x


func _zoom(f: float) -> void:
	if corpo == null:
		_zoom_vila = clampf(_zoom_vila * f, 0.5, 2.5)
	else:
		_zoom_corpo = clampf(_zoom_corpo * f, 1.0, 3.5)


func habitante_em(p: Vector2) -> Habitante:
	var melhor: Habitante = null
	var dist := maxf(20.0, 22.0 / camara.zoom.x)
	for h in habitantes:
		var x := (h.position + Vector2(0, -6)).distance_to(p)
		if x < dist and not escondido(h.position):
			dist = x
			melhor = h
	return melhor
