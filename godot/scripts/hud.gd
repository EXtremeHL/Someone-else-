class_name Hud
extends CanvasLayer
## Interface: relógio, lista de habitantes, painel "dentro da cabeça", balões e ajuda.

const LARGURA_PAINEL := 330.0
const FUNDO := Color(0.11, 0.1, 0.16, 0.9)
const TEXTO := Color("f3eee4")
const SUAVE := Color("b7b0c4")
const ROXO := Color("b08cff")
const LARANJA := Color("ff9d3c")

var jogo: Jogo

var _raiz := Control.new()
var _sobre := Control.new()
var _vinheta := TextureRect.new()
var _relogio: Label
var _botoes: Array[Button] = []
var _lista: PanelContainer
var _linhas: Array[Button] = []
var _painel: PanelContainer
var _p := {}
var _barras := {}
var _rodape: Label
var _aviso: Label
var _ajuda: PanelContainer
var _t := 0.0


func _ready() -> void:
	layer = 10
	_raiz.set_anchors_preset(Control.PRESET_FULL_RECT)
	_raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_raiz)
	_criar_vinheta()
	_sobre.set_anchors_preset(Control.PRESET_FULL_RECT)
	_sobre.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_sobre.draw.connect(_desenhar_sobre)
	_raiz.add_child(_sobre)
	_criar_relogio()
	_criar_lista()
	_criar_painel()
	_criar_rodape()
	_criar_ajuda()
	atualizar()


func _process(delta: float) -> void:
	_sobre.queue_redraw()
	_t -= delta
	if _t <= 0.0:
		_t = 0.1
		atualizar()
	var alvo := 0.0 if jogo.corpo == null else 1.0
	var cor := LARANJA if jogo.modo == Jogo.Modo.CONTROLAR else ROXO
	cor.a = alvo * 0.32
	_vinheta.modulate = _vinheta.modulate.lerp(cor, 1.0 - exp(-6.0 * delta))


# --- Construção ------------------------------------------------------------------------------

func _estilo(cor: Color, margem := 14.0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = cor
	s.set_corner_radius_all(8)
	s.set_content_margin_all(margem)
	return s


func _caixa() -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", _estilo(FUNDO))
	_raiz.add_child(p)
	return p


func _texto(pai: Control, tam: int, cor: Color, quebra := false) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", tam)
	l.add_theme_color_override("font_color", cor)
	if quebra:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size.x = LARGURA_PAINEL - 28
	pai.add_child(l)
	return l


func _botao(pai: Control, texto: String, acao: Callable) -> Button:
	var b := Button.new()
	b.text = texto
	b.focus_mode = Control.FOCUS_NONE
	b.add_theme_font_size_override("font_size", 14)
	b.add_theme_color_override("font_color", TEXTO)
	b.add_theme_stylebox_override("normal", _estilo(Color(1, 1, 1, 0.07), 6))
	b.add_theme_stylebox_override("hover", _estilo(Color(1, 1, 1, 0.18), 6))
	b.add_theme_stylebox_override("pressed", _estilo(Color(0.69, 0.55, 1, 0.45), 6))
	b.pressed.connect(acao)
	pai.add_child(b)
	return b


func _criar_vinheta() -> void:
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 0))
	g.set_color(1, Color(1, 1, 1, 1))
	g.set_offset(0, 0.68)
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(1.08, 0.5)
	t.width = 256
	t.height = 256
	_vinheta.texture = t
	_vinheta.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_vinheta.stretch_mode = TextureRect.STRETCH_SCALE
	_vinheta.set_anchors_preset(Control.PRESET_FULL_RECT)
	_vinheta.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_vinheta.modulate = Color(1, 1, 1, 0)
	_raiz.add_child(_vinheta)


func _criar_relogio() -> void:
	var c := _caixa()
	c.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT, Control.PRESET_MODE_MINSIZE, 14)
	c.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	var v := VBoxContainer.new()
	c.add_child(v)
	_relogio = _texto(v, 24, TEXTO)
	_relogio.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var h := HBoxContainer.new()
	v.add_child(h)
	_botoes.append(_botao(h, "Pausa", func() -> void: jogo.pausado = not jogo.pausado))
	for i in Jogo.VELOCIDADES.size():
		_botoes.append(_botao(h, "%dx" % int(Jogo.VELOCIDADES[i]), func() -> void:
			jogo.indice_vel = i
			jogo.pausado = false))
	for b in _botoes:
		b.toggle_mode = true


func _criar_lista() -> void:
	_lista = _caixa()
	_lista.position = Vector2(14, 14)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 5)
	_lista.add_child(v)
	_texto(v, 17, TEXTO).text = "Em que cabeça queres entrar?"
	for h in jogo.habitantes:
		var b := _botao(v, "", jogo.entrar.bind(h))
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.custom_minimum_size.x = LARGURA_PAINEL - 28
		b.clip_text = true
		_linhas.append(b)


func _criar_painel() -> void:
	_painel = _caixa()
	_painel.position = Vector2(14, 14)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 5)
	_painel.add_child(v)
	_p["modo"] = _texto(v, 13, ROXO)
	_p["nome"] = _texto(v, 24, TEXTO)
	_p["ficha"] = _texto(v, 14, SUAVE, true)
	_p["atividade"] = _texto(v, 16, TEXTO, true)
	_p["motivo"] = _texto(v, 14, SUAVE, true)
	for par: Array in [["energia", "Energia"], ["comida", "Comida"], ["social", "Social"]]:
		var h := HBoxContainer.new()
		v.add_child(h)
		var l := _texto(h, 14, TEXTO)
		l.text = par[1]
		l.custom_minimum_size.x = 70
		var b := ProgressBar.new()
		b.show_percentage = false
		b.custom_minimum_size = Vector2(0, 14)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		b.add_theme_stylebox_override("background", _estilo(Color(1, 1, 1, 0.12), 0))
		b.add_theme_stylebox_override("fill", _estilo(Color.WHITE, 0))
		h.add_child(b)
		_barras[par[0]] = b
	_p["dinheiro"] = _texto(v, 14, TEXTO)
	_p["amigos"] = _texto(v, 14, SUAVE, true)
	v.add_child(HSeparator.new())
	_texto(v, 14, ROXO).text = "Diário"
	_p["diario"] = _texto(v, 13, SUAVE, true)
	_p["botao"] = _botao(v, "", jogo.alternar_controlo)
	_botao(v, "Sair da cabeça (Esc)", jogo.sair)


func _criar_rodape() -> void:
	var c := _caixa()
	c.add_theme_stylebox_override("panel", _estilo(FUNDO, 8))
	c.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT, Control.PRESET_MODE_MINSIZE, 14)
	c.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	c.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_rodape = _texto(c, 14, TEXTO)
	_aviso = _texto(_raiz, 20, Color("ffe2a8"))
	_aviso.add_theme_constant_override("outline_size", 8)
	_aviso.add_theme_color_override("font_outline_color", Color(0.1, 0.09, 0.14))
	_aviso.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM, Control.PRESET_MODE_MINSIZE, 80)
	_aviso.grow_horizontal = Control.GROW_DIRECTION_BOTH


func _criar_ajuda() -> void:
	_ajuda = _caixa()
	_ajuda.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	_ajuda.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_ajuda.grow_vertical = Control.GROW_DIRECTION_BOTH
	var v := VBoxContainer.new()
	_ajuda.add_child(v)
	_texto(v, 24, TEXTO).text = "Vila Possessão"
	_texto(v, 15, SUAVE).text = "Clica numa pessoa (ou num nome da lista) para entrar na cabeça dela."
	var g := GridContainer.new()
	g.columns = 2
	g.add_theme_constant_override("h_separation", 20)
	v.add_child(g)
	for par: Array in [["Tab", "alternar entre observar e controlar"], ["WASD / setas", "andar, conduzir ou mover a câmara"],
			["Shift", "correr"], ["E", "interagir com pessoas, objectos e carros"], ["Esc", "sair da cabeça"],
			["N / B", "saltar para a pessoa seguinte / anterior"], ["Espaço, 1 a 4", "pausa e velocidade do tempo"],
			["Roda do rato", "aproximar e afastar"], ["Botão direito", "arrastar a câmara (vista da vila)"],
			["T", "mostrar ou esconder telhados"], ["H", "abrir e fechar esta ajuda"]]:
		_texto(g, 15, ROXO).text = par[0]
		_texto(g, 15, TEXTO).text = par[1]
	_botao(v, "Começar", func() -> void: jogo.ajuda_visivel = false)


# --- Actualização ----------------------------------------------------------------------------

func atualizar() -> void:
	_relogio.text = "Dia %d · %s" % [jogo.dia(), jogo.hora_texto()]
	_botoes[0].set_pressed_no_signal(jogo.pausado)
	for i in Jogo.VELOCIDADES.size():
		_botoes[i + 1].set_pressed_no_signal(not jogo.pausado and jogo.velocidade() == Jogo.VELOCIDADES[i])
	_ajuda.visible = jogo.ajuda_visivel
	_aviso.text = jogo.aviso
	_lista.visible = jogo.corpo == null
	_painel.visible = jogo.corpo != null
	match jogo.modo:
		Jogo.Modo.VILA:
			_rodape.text = "Clica numa pessoa para entrar · T telhados · Espaço pausa · H ajuda"
			for i in _linhas.size():
				var h := jogo.habitantes[i]
				_linhas[i].text = "%s: %s" % [h.primeiro_nome(), h.descricao()]
				_linhas[i].tooltip_text = h.nome + ", " + h.d["profissao"]
		Jogo.Modo.OBSERVAR:
			_rodape.text = "Tab assumir o controlo · N pessoa seguinte · 1 a 4 velocidade · Esc sair"
		Jogo.Modo.CONTROLAR:
			_rodape.text = "WASD conduzir · E sair do carro · Tab largar · Esc sair" if jogo.corpo.carro != null \
				else "WASD andar · Shift correr · E interagir · Tab largar · Esc sair"
	if jogo.corpo != null:
		_atualizar_painel(jogo.corpo)


func _atualizar_painel(h: Habitante) -> void:
	var ctl := jogo.modo == Jogo.Modo.CONTROLAR
	_p["modo"].text = "A CONTROLAR" if ctl else "A OBSERVAR (MODO AUTO)"
	_p["modo"].add_theme_color_override("font_color", LARANJA if ctl else ROXO)
	_p["nome"].text = h.nome
	_p["ficha"].text = "%d anos, %s. Horário: %s às %s." % [h.d["idade"], h.d["profissao"], _h(h.d["inicio"]), _h(h.d["fim"])]
	_p["atividade"].text = h.descricao()
	_p["motivo"].text = "Tu é que decides." if ctl else ("Porquê: %s." % h.motivo if h.motivo != "" else "")
	for k: String in _barras:
		var v: float = h.get(k)
		_barras[k].value = v
		_barras[k].self_modulate = Color.WHITE
		var cor := Color("e0564a") if v < 25 else (Color("e8b64a") if v < 50 else Color("6fc07a"))
		(_barras[k].get_theme_stylebox("fill") as StyleBoxFlat).bg_color = cor
	_p["dinheiro"].text = "Dinheiro: %d €" % int(h.dinheiro)
	var ids := h.afinidade.keys()
	ids.sort_custom(func(a: String, b: String) -> bool: return h.afinidade[a] > h.afinidade[b])
	var nomes: Array[String] = []
	for id: String in ids.slice(0, 3):
		for o in jogo.habitantes:
			if o.id == id:
				nomes.append(o.primeiro_nome())
	_p["amigos"].text = "Mais próximos: " + ", ".join(nomes)
	_p["diario"].text = "\n".join(h.diario.slice(0, 6))
	_p["botao"].text = "Largar o controlo (Tab)" if ctl else "Assumir o controlo (Tab)"
	_painel.reset_size()


static func _h(v: float) -> String:
	return "%d:%02d" % [int(v), int(fposmod(v, 1.0) * 60)]


# --- Balões e nomes por cima do mundo --------------------------------------------------------

func _ecra(p: Vector2) -> Vector2:
	return jogo.get_canvas_transform() * p


func _desenhar_sobre() -> void:
	var z := jogo.camara.zoom.x
	if z > 0.55:
		for id: String in jogo.telhados:
			if jogo.telhados[id].modulate.a > 0.5:
				var r: Rect2i = Dados.EDIFICIOS[id]["rect"]
				_etiqueta(_ecra(Vector2(r.position.x + r.size.x * 0.5, r.position.y + r.size.y * 0.42) * Mundo.T), Dados.EDIFICIOS[id]["nome"], 14, TEXTO)
	var rato := jogo.habitante_em(jogo.get_canvas_transform().affine_inverse() * _sobre.get_local_mouse_position())
	for h in jogo.habitantes:
		if jogo.escondido(h.position):
			continue
		var topo := _ecra(h.position + Vector2(0, -24))
		if h == rato or (h != jogo.corpo and z > 1.1 and h.carro == null):
			_etiqueta(topo + Vector2(0, -4), h.primeiro_nome(), 13, TEXTO)
		if h.fala != "":
			_balao(topo + Vector2(0, -22), h.fala, Color("fffaf0"), Color("2b2636"), false)
		elif h == jogo.corpo:
			_balao(topo + Vector2(0, -14), h.pensamento, Color("ece4ff"), Color("352a52"), true)
		elif h.a_dormir():
			_etiqueta(topo + Vector2(12, -14), "z z z", 13, Color("cfe0ff"))
		elif h.a_fazer("conviver") and not h.companhia().is_empty() and int(Time.get_ticks_msec() / 900 + h.get_index()) % 3 == 0:
			_balao(topo + Vector2(0, -20), "...", Color("fffaf0"), Color("2b2636"), false)
	for c in jogo.carros:
		if c.buzina > 0.0:
			_etiqueta(_ecra(c.position) + Vector2(0, -26), "Pi, pi!", 15, Color("ffe2a8"))
	if jogo.modo == Jogo.Modo.CONTROLAR and not jogo.alvo_e.is_empty():
		var p := _ecra(jogo.alvo_e["pos"])
		_sobre.draw_arc(p, 9 * z, 0, TAU, 32, LARANJA, 2.0, true)
		var eu := _ecra(jogo.corpo.position)
		_etiqueta(Vector2(eu.x, maxf(eu.y, p.y) + 18 * z + 14), "E · " + jogo.alvo_e["texto"], 17, LARANJA)


func _etiqueta(p: Vector2, t: String, tam: int, cor: Color) -> void:
	var f := ThemeDB.fallback_font
	var l := f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam).x
	var o := p - Vector2(l / 2, 0)
	_sobre.draw_string_outline(f, o, t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam, 6, Color(0.1, 0.09, 0.14, 0.85))
	_sobre.draw_string(f, o, t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam, cor)


## Balão ancorado pela base. "nuvem" desenha as bolinhas de pensamento em vez do bico.
func _balao(base: Vector2, t: String, fundo: Color, cor: Color, nuvem: bool) -> void:
	if t == "":
		return
	var f := ThemeDB.fallback_font
	const TAM := 16
	var larg := minf(260.0, f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, TAM).x + 2.0)
	var tam := f.get_multiline_string_size(t, HORIZONTAL_ALIGNMENT_CENTER, larg, TAM)
	var caixa := Rect2(base + Vector2(-larg / 2 - 12, -tam.y - 30), Vector2(larg + 24, tam.y + 16))
	var e := _estilo(fundo, 0)
	e.set_corner_radius_all(16 if nuvem else 8)
	_sobre.draw_style_box(e, caixa)
	if nuvem:
		_sobre.draw_circle(base + Vector2(0, -8), 4.5, fundo)
		_sobre.draw_circle(base + Vector2(3, 0), 2.8, fundo)
	else:
		_sobre.draw_colored_polygon(PackedVector2Array([base + Vector2(-6, -15), base + Vector2(6, -15), base + Vector2(0, -5)]), fundo)
	_sobre.draw_multiline_string(f, caixa.position + Vector2(12, 8 + f.get_ascent(TAM)), t, HORIZONTAL_ALIGNMENT_CENTER, larg, TAM, -1, cor)
