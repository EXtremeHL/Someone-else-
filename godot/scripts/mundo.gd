class_name Mundo
extends Node2D
## Mapa da vila: tipos de chão, edifícios, pontos de interesse, procura de caminhos e desenho estático.

const T := 32
const LARGURA := 60
const ALTURA := 40

enum Chao { RELVA, ESTRADA, PASSADEIRA, PASSEIO, CALCADA, TERRA, AGUA, PISO, PAREDE }

const COL_ESTRADA := [18, 19, 40, 41]
const LIN_ESTRADA := [12, 13, 26, 27]
const COL_PASSEIO := [17, 20, 39, 42]
const LIN_PASSEIO := [11, 14, 25, 28, 37]
const FONTE := Rect2i(34, 19, 2, 2)

var chao := PackedInt32Array()
var astar := AStarGrid2D.new()
var pontos: Array[Ponto] = []
var moveis := {}                ## Vector2i -> letra da planta
var edificio_da_celula := {}    ## Vector2i -> id do edifício
var portas := {}                ## id -> Vector2i
var arvores: Array[Vector2i] = []
var candeeiros: Array[Vector2] = []


func _init() -> void:
	chao.resize(LARGURA * ALTURA)
	astar.region = Rect2i(0, 0, LARGURA, ALTURA)
	astar.cell_size = Vector2(T, T)
	astar.offset = Vector2(T, T) * 0.5
	astar.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	astar.default_compute_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	astar.default_estimate_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	astar.update()
	_criar_ruas()
	_criar_zonas()
	_criar_edificios()
	_criar_arvores()
	_aplicar_pesos()


# --- Consultas -------------------------------------------------------------------------------

static func celula(p: Vector2) -> Vector2i:
	return Vector2i((p / T).floor())


static func centro(c: Vector2i) -> Vector2:
	return (Vector2(c) + Vector2(0.5, 0.5)) * T


func dentro(c: Vector2i) -> bool:
	return c.x >= 0 and c.y >= 0 and c.x < LARGURA and c.y < ALTURA


func tipo_chao(c: Vector2i) -> int:
	return chao[c.y * LARGURA + c.x] if dentro(c) else Chao.PAREDE


func solido(c: Vector2i) -> bool:
	return not dentro(c) or astar.is_point_solid(c)


func e_estrada(c: Vector2i) -> bool:
	var t := tipo_chao(c)
	return t == Chao.ESTRADA or t == Chao.PASSADEIRA


## Verdadeiro se um corpo quadrado de meia-largura "raio" cabe nesta posição.
func cabe(p: Vector2, raio: float) -> bool:
	for d: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(-1, 1), Vector2(1, 1)]:
		if solido(celula(p + d * raio)):
			return false
	return true


func edificio_em(p: Vector2) -> String:
	return edificio_da_celula.get(celula(p), "")


func nome_local(id: String) -> String:
	if Dados.EDIFICIOS.has(id):
		return Dados.EDIFICIOS[id]["nome"]
	if Dados.ZONAS.has(id):
		return Dados.ZONAS[id]["nome"]
	return "Rua"


func local_em(p: Vector2) -> String:
	var e := edificio_em(p)
	if e != "":
		return e
	for id: String in Dados.ZONAS:
		if (Dados.ZONAS[id]["rect"] as Rect2i).has_point(celula(p)):
			return id
	return ""


func aberto(id: String, hora: float) -> bool:
	var e: Dictionary = Dados.EDIFICIOS.get(id, {})
	return not e.has("abre") or (hora >= e["abre"] and hora < e["fecha"])


func celula_livre_perto(p: Vector2) -> Vector2i:
	var c := celula(p)
	for r in range(0, 12):
		var melhor := Vector2i(-1, -1)
		var dist := INF
		for y in range(c.y - r, c.y + r + 1):
			for x in range(c.x - r, c.x + r + 1):
				var k := Vector2i(x, y)
				if not solido(k) and centro(k).distance_to(p) < dist:
					dist = centro(k).distance_to(p)
					melhor = k
		if melhor.x >= 0:
			return melhor
	return Vector2i(17, 14)


func caminho(de: Vector2, para: Vector2) -> PackedVector2Array:
	return astar.get_point_path(celula_livre_perto(de), celula_livre_perto(para))


func pontos_do_tipo(tipo: String) -> Array[Ponto]:
	return pontos.filter(func(p: Ponto) -> bool: return p.tipo == tipo)


# --- Construção ------------------------------------------------------------------------------

func _pintar(c: Vector2i, t: int) -> void:
	chao[c.y * LARGURA + c.x] = t


func _criar_ruas() -> void:
	for y in ALTURA:
		for x in LARGURA:
			var rua := x in COL_ESTRADA or y in LIN_ESTRADA
			var passeio := x in COL_PASSEIO or y in LIN_PASSEIO
			var t := Chao.RELVA
			if rua:
				t = Chao.PASSADEIRA if passeio else Chao.ESTRADA
			elif passeio:
				t = Chao.PASSEIO
			_pintar(Vector2i(x, y), t)
	for x: int in [17, 20, 39, 42, 30, 8, 51]:
		for y: int in [11, 14, 25, 28]:
			candeeiros.append(centro(Vector2i(x, y)) + Vector2(0, 0))


func _criar_zonas() -> void:
	for id: String in Dados.ZONAS:
		var z: Dictionary = Dados.ZONAS[id]
		var r: Rect2i = z["rect"]
		for y in range(r.position.y, r.end.y):
			for x in range(r.position.x, r.end.x):
				var c := Vector2i(x, y)
				if id == "praca":
					_pintar(c, Chao.CALCADA)
				elif id == "horta":
					_pintar(c, Chao.TERRA)
				elif ((Vector2(c) - Vector2(25, 19)) / Vector2(3.1, 2.2)).length() < 1.0:
					_pintar(c, Chao.AGUA)
					astar.set_point_solid(c)
		for tipo: String in z["pontos"]:
			for c: Vector2i in z["pontos"][tipo]:
				pontos.append(Ponto.new(tipo, id, c))
	for y in range(FONTE.position.y, FONTE.end.y):
		for x in range(FONTE.position.x, FONTE.end.x):
			astar.set_point_solid(Vector2i(x, y))


func _criar_edificios() -> void:
	const TIPOS := {"B": "cama", "c": "comer", "w": "trabalho", "a": "aula", "q": "convivio", "s": "lazer", "m": "compras"}
	for id: String in Dados.EDIFICIOS:
		var e: Dictionary = Dados.EDIFICIOS[id]
		var r: Rect2i = e["rect"]
		var porta := Vector2i(r.position.x + r.size.x / 2, r.end.y - 1)
		portas[id] = porta
		var planta: Array = e.get("planta", Dados.PLANTA_CASA)
		for y in range(r.position.y, r.end.y):
			for x in range(r.position.x, r.end.x):
				var c := Vector2i(x, y)
				edificio_da_celula[c] = id
				var i := c - r.position - Vector2i.ONE
				if i.x < 0 or i.y < 0 or i.x >= r.size.x - 2 or i.y >= r.size.y - 2:
					_pintar(c, Chao.PISO if c == porta else Chao.PAREDE)
					astar.set_point_solid(c, c != porta)
					continue
				_pintar(c, Chao.PISO)
				var letra: String = planta[i.y][i.x]
				if letra != ".":
					moveis[c] = letra
				if TIPOS.has(letra):
					pontos.append(Ponto.new(TIPOS[letra], id, c))
				elif letra != ".":
					astar.set_point_solid(c)
		# Caminho empedrado da porta até ao passeio mais próximo.
		var p := porta + Vector2i.DOWN
		while dentro(p) and tipo_chao(p) == Chao.RELVA:
			_pintar(p, Chao.PASSEIO)
			p += Vector2i.DOWN
		if e["tipo"] == "casa":
			pontos.append(Ponto.new("carta", id, porta + Vector2i(1, 1)))
	pontos.append(Ponto.new("carta", "correios", portas["correios"] + Vector2i(1, 1)))
	# Cada morador tem a sua cama.
	for h in Dados.HABITANTES:
		for p in pontos:
			if p.tipo == "cama" and p.local == h["casa"] and p.dono == "":
				p.dono = h["id"]
				break


func _criar_arvores() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 20
	var proibidas := {}
	for p in pontos:
		for y in range(-1, 2):
			for x in range(-1, 2):
				proibidas[p.celula + Vector2i(x, y)] = true
	for i in 700:
		if arvores.size() >= 62:
			break
		var c := Vector2i(rng.randi_range(0, LARGURA - 1), rng.randi_range(0, ALTURA - 1))
		var bom := not proibidas.has(c)
		for y in range(-1, 2):
			for x in range(-1, 2):
				var v := c + Vector2i(x, y)
				if v in arvores or (dentro(v) and tipo_chao(v) in [Chao.PISO, Chao.PAREDE, Chao.AGUA]):
					bom = false
		if bom and tipo_chao(c) == Chao.RELVA:
			arvores.append(c)
			astar.set_point_solid(c)


func _aplicar_pesos() -> void:
	for y in ALTURA:
		for x in LARGURA:
			var c := Vector2i(x, y)
			match tipo_chao(c):
				Chao.ESTRADA: astar.set_point_weight_scale(c, 4.0)
				Chao.RELVA: astar.set_point_weight_scale(c, 1.7)
				Chao.TERRA: astar.set_point_weight_scale(c, 1.5)


# --- Desenho ---------------------------------------------------------------------------------

func _draw() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	draw_rect(Rect2(-800, -800, LARGURA * T + 1600, ALTURA * T + 1600), Color("6b995c"))
	for y in ALTURA:
		for x in LARGURA:
			_desenhar_celula(Vector2i(x, y), rng)
	for x: int in [19, 41]:
		_tracejado(Vector2(x * T, 0), Vector2(x * T, ALTURA * T))
	for y: int in [13, 27]:
		_tracejado(Vector2(0, y * T), Vector2(LARGURA * T, y * T))
	_desenhar_lago()
	_desenhar_praca()
	_desenhar_horta()
	for id: String in Dados.EDIFICIOS:
		_desenhar_paredes(Dados.EDIFICIOS[id]["rect"], portas[id])
	for c: Vector2i in moveis:
		_desenhar_movel(Vector2(c) * T, moveis[c], c)
	for p in pontos:
		if p.tipo == "carta" and p.local != "correios":
			var b := p.pos + Vector2(12, -10)
			draw_rect(Rect2(b + Vector2(-1, 0), Vector2(3, 12)), Color("5a4632"))
			draw_rect(Rect2(b + Vector2(-5, -7), Vector2(11, 8)), Color("c8372d"))
	for c in candeeiros:
		draw_circle(c + Vector2(0, 1), 4, Color(0, 0, 0, 0.2))
		draw_line(c, c + Vector2(0, -22), Color("3c4048"), 3)
		draw_circle(c + Vector2(0, -23), 4.5, Color("f6e3a1"))


func _desenhar_celula(c: Vector2i, rng: RandomNumberGenerator) -> void:
	var o := Vector2(c) * T
	var r := Rect2(o, Vector2(T, T))
	match tipo_chao(c):
		Chao.RELVA, Chao.AGUA:
			draw_rect(r, Color("6b995c") if (c.x + c.y) % 2 == 0 else Color("6f9e60"))
			for i in 2:
				var p := o + Vector2(rng.randf_range(3, 28), rng.randf_range(6, 30))
				draw_line(p, p + Vector2(-1.5, -4), Color("5a8a4e"), 1.5)
				draw_line(p, p + Vector2(2, -4), Color("5a8a4e"), 1.5)
			if rng.randf() < 0.07:
				draw_circle(o + Vector2(rng.randf_range(6, 26), rng.randf_range(6, 26)), 2.2,
					[Color("f3e9d2"), Color("e8c34a"), Color("d98cb3")][rng.randi() % 3])
		Chao.ESTRADA:
			draw_rect(r, Color("54565e"))
		Chao.PASSADEIRA:
			draw_rect(r, Color("54565e"))
			for i in 2:
				if c.y in LIN_ESTRADA:
					draw_rect(Rect2(o + Vector2(3, 3 + i * 16), Vector2(26, 9)), Color("d9d9d2"))
				else:
					draw_rect(Rect2(o + Vector2(3 + i * 16, 3), Vector2(9, 26)), Color("d9d9d2"))
		Chao.PASSEIO:
			draw_rect(r, Color("c4bdae"))
			draw_rect(r.grow(-0.5), Color("aea794"), false, 1)
		Chao.CALCADA:
			draw_rect(r, Color("d6cbb4") if (c.x + c.y) % 2 == 0 else Color("cbbfa6"))
			draw_rect(r.grow(-6), Color("bcae92"), false, 1)
		Chao.TERRA:
			draw_rect(r, Color("8a6442"))
		Chao.PISO:
			draw_rect(r, Color("cfa777"))
			for i in 3:
				draw_line(o + Vector2(0, 10 * i + 8), o + Vector2(T, 10 * i + 8), Color("bb9364"), 1)


func _tracejado(a: Vector2, b: Vector2) -> void:
	var d := (b - a).normalized()
	var n := int(a.distance_to(b) / 32)
	for i in n:
		var p := a + d * (i * 32 + 8)
		if tipo_chao(celula(p + d * 8)) == Chao.ESTRADA and not (celula(p).x in COL_ESTRADA and celula(p).y in LIN_ESTRADA):
			draw_line(p, p + d * 16, Color("d8c67a"), 2)


func _elipse(centro_e: Vector2, raio: Vector2, cor: Color) -> void:
	draw_set_transform(centro_e, 0, raio)
	draw_circle(Vector2.ZERO, 1, cor)
	draw_set_transform(Vector2.ZERO)


func _desenhar_lago() -> void:
	var c := centro(Vector2i(25, 19))
	_elipse(c, Vector2(104, 76), Color("cdbf95"))
	_elipse(c, Vector2(96, 68), Color("4f93b8"))
	_elipse(c + Vector2(-8, -6), Vector2(70, 46), Color("5fa5c8"))
	for p: Vector2 in [Vector2(-30, 8), Vector2(20, -18), Vector2(38, 18)]:
		_elipse(c + p, Vector2(8, 5.5), Color("f2efe4"))
		draw_circle(c + p + Vector2(7, -5), 3.6, Color("3f7a4a"))
		draw_circle(c + p + Vector2(11, -4.5), 1.6, Color("e59a35"))


func _desenhar_praca() -> void:
	var f := Vector2(FONTE.get_center()) * T
	draw_circle(f, 38, Color("a89e8a"))
	draw_circle(f, 31, Color("5fa5c8"))
	draw_circle(f, 11, Color("a89e8a"))
	draw_circle(f, 6, Color("bfe3f0"))
	for p in pontos:
		if p.tipo == "convivio" and p.local == "praca":
			draw_rect(Rect2(p.pos + Vector2(-15, -9), Vector2(30, 14)), Color("7a5230"))
			draw_rect(Rect2(p.pos + Vector2(-15, -9), Vector2(30, 5)), Color("946539"))


func _desenhar_horta() -> void:
	var r: Rect2i = Dados.ZONAS["horta"]["rect"]
	for y in range(r.position.y, r.end.y):
		var py := y * T + 16.0
		draw_line(Vector2(r.position.x * T + 6, py + 7), Vector2(r.end.x * T - 6, py + 7), Color("6f4d31"), 5)
		for x in r.size.x * 2:
			var p := Vector2(r.position.x * T + 10 + x * 16, py)
			draw_circle(p, 5, Color("4f8a3f"))
			if (x + y) % 3 == 0:
				draw_circle(p + Vector2(1, -1), 2.4, Color("d2452f"))


func _desenhar_paredes(r: Rect2i, porta: Vector2i) -> void:
	for y in range(r.position.y, r.end.y):
		for x in range(r.position.x, r.end.x):
			var c := Vector2i(x, y)
			if tipo_chao(c) == Chao.PAREDE:
				draw_rect(Rect2(Vector2(c) * T, Vector2(T, T)), Color("e9dfc8"))
				draw_rect(Rect2(Vector2(c) * T, Vector2(T, 6)), Color("f6efdf"))
	draw_rect(Rect2(Vector2(r.position) * T, Vector2(r.size) * T), Color("8b7a5e"), false, 2)
	draw_rect(Rect2(Vector2(porta) * T, Vector2(T, T)), Color("a87b4d"))


func _desenhar_movel(o: Vector2, letra: String, c: Vector2i) -> void:
	match letra:
		"B":
			draw_rect(Rect2(o + Vector2(5, 1), Vector2(22, 30)), Color("6d4a2c"))
			draw_rect(Rect2(o + Vector2(7, 3), Vector2(18, 26)), Color("f4f0e6"))
			draw_rect(Rect2(o + Vector2(7, 14), Vector2(18, 15)), Color("7f9cc0"))
		"c", "a":
			draw_rect(Rect2(o + Vector2(8, 10), Vector2(16, 14)), Color("8a5d36"))
			draw_rect(Rect2(o + Vector2(8, 7), Vector2(16, 4)), Color("6d4a2c"))
		"q":
			draw_circle(o + Vector2(16, 18), 9, Color("a4553c"))
			draw_circle(o + Vector2(16, 17), 7, Color("c06a4c"))
		"s":
			draw_rect(Rect2(o + Vector2(3, 5), Vector2(26, 22)), Color("56776a"))
			draw_rect(Rect2(o + Vector2(7, 11), Vector2(18, 15)), Color("6f9484"))
		"M", "r":
			draw_rect(Rect2(o + Vector2(2, 4), Vector2(28, 24)), Color("8a5d36"))
			draw_rect(Rect2(o + Vector2(2, 4), Vector2(28, 19)), Color("a9764a"))
			draw_circle(o + Vector2(12, 13), 5, Color("f1ece0"))
		"b":
			draw_rect(Rect2(o + Vector2(0, 4), Vector2(32, 24)), Color("6d4a2c"))
			draw_rect(Rect2(o + Vector2(0, 4), Vector2(32, 15)), Color("b98956"))
		"e":
			draw_rect(Rect2(o + Vector2(1, 0), Vector2(30, 28)), Color("6d4a2c"))
			for i in 6:
				var cor := Color.from_hsv(fmod(0.13 * (i + c.x * 3), 1.0), 0.45, 0.75)
				draw_rect(Rect2(o + Vector2(3 + i * 4.5, 3), Vector2(3.5, 9)), cor)
				draw_rect(Rect2(o + Vector2(3 + i * 4.5, 15), Vector2(3.5, 9)), cor.darkened(0.2))
		"f":
			draw_rect(Rect2(o + Vector2(2, 2), Vector2(28, 27)), Color("8e959c"))
			draw_rect(Rect2(o + Vector2(6, 14), Vector2(20, 11)), Color("33302f"))
			draw_rect(Rect2(o + Vector2(9, 18), Vector2(14, 5)), Color("e2813a"))
		"k":
			draw_rect(Rect2(o + Vector2(1, 1), Vector2(30, 30)), Color("6c7f8c"))
			draw_rect(Rect2(o + Vector2(5, 5), Vector2(22, 22)), Color("9fb3be"))
		"m":
			draw_rect(Rect2(o + Vector2(7, 4), Vector2(18, 12)), Color("a97c4c"))
			for i in 3:
				draw_circle(o + Vector2(11 + i * 5, 8), 3, [Color("d2452f"), Color("e2a13a"), Color("6fa04a")][i])
