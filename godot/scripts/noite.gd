class_name Noite
extends Node2D
## Escurece a vila à noite (multiplicação) e acende candeeiros e janelas (adição).

var jogo: Jogo
var _luzes := Node2D.new()
var _halo: GradientTexture2D
var _fator := 0.0


func _ready() -> void:
	var m := CanvasItemMaterial.new()
	m.blend_mode = CanvasItemMaterial.BLEND_MODE_MUL
	material = m
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(0, 0, 0, 1))
	_halo = GradientTexture2D.new()
	_halo.gradient = g
	_halo.fill = GradientTexture2D.FILL_RADIAL
	_halo.fill_from = Vector2(0.5, 0.5)
	_halo.fill_to = Vector2(1.0, 0.5)
	_halo.width = 128
	_halo.height = 128
	var a := CanvasItemMaterial.new()
	a.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	_luzes.material = a
	_luzes.z_index = 1
	_luzes.draw.connect(_desenhar_luzes)
	add_child(_luzes)


## 0 = pleno dia, 1 = noite cerrada.
static func fator_noite(hora: float) -> float:
	if hora < 12.0:
		return 1.0 - smoothstep(5.0, 7.5, hora)
	return smoothstep(18.5, 21.5, hora)


func _process(_d: float) -> void:
	_fator = fator_noite(jogo.hora())
	queue_redraw()
	_luzes.queue_redraw()


func _draw() -> void:
	var cor := Color.WHITE.lerp(Color("4a5590"), _fator)
	# Tom quente ao nascer e ao pôr do sol.
	var meio := 1.0 - absf(_fator - 0.5) * 2.0
	cor = cor.lerp(Color("f0a878"), meio * 0.35)
	draw_rect(Rect2(-2000, -2000, 6000, 5400), cor)


func _desenhar_luzes() -> void:
	if _fator < 0.05:
		return
	for c in jogo.mundo.candeeiros:
		_luz(c + Vector2(0, -14), 85, Color(0.55, 0.42, 0.2) * _fator)
	for id: String in jogo.telhados:
		if jogo.telhados[id].luz:
			var r: Rect2i = Dados.EDIFICIOS[id]["rect"]
			_luz(Vector2(r.position.x + r.size.x * 0.5, r.end.y - 0.4) * Mundo.T, r.size.x * 20.0, Color(0.5, 0.36, 0.14) * _fator)
	# Luz acesa na divisão onde está a pessoa que acompanhamos.
	var meu := jogo.mundo.edificio_em(jogo.corpo.position) if jogo.corpo != null else ""
	if meu != "":
		var q: Rect2i = Dados.EDIFICIOS[meu]["rect"]
		_luz((Vector2(q.position) + Vector2(q.size) * 0.5) * Mundo.T, 150, Color(0.5, 0.4, 0.24) * _fator)
	for c in jogo.carros:
		if c.condutor != null or c.automatico():
			_luz(c.position + Vector2.from_angle(c.rotation) * 60, 55, Color(0.5, 0.46, 0.3) * _fator)


func _luz(p: Vector2, raio: float, cor: Color) -> void:
	cor.a = 1.0
	_luzes.draw_texture_rect(_halo, Rect2(p - Vector2(raio, raio), Vector2(raio, raio) * 2), false, cor)
