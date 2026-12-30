extends SceneTree
## Teste sem janela. Correr na pasta do projecto (depois de o projecto ter sido importado):
##   godot --headless --path . --script res://tests/teste_simulacao.gd
## Sai com código 0 se tudo passar e 1 se algo falhar.

const DT := 0.1

var jogo: Jogo
var falhas := 0
var total := 0


func _initialize() -> void:
	_correr()


func verificar(ok: bool, o_que: String) -> void:
	total += 1
	if not ok:
		falhas += 1
	print(("  ok      " if ok else "  FALHOU  ") + o_que)


func novo_jogo(semente: int, hora := 7.0) -> void:
	if jogo != null:
		jogo.queue_free()
		await process_frame
	jogo = (load("res://scenes/jogo.tscn") as PackedScene).instantiate()
	jogo.semente = semente
	jogo.hora_inicial = hora
	root.add_child(jogo)
	await process_frame
	jogo.set_process(false)


func horas(n: float) -> void:
	for i in int(n * 60.0 / DT):
		jogo.passo(DT)


func h(id: String) -> Habitante:
	for x in jogo.habitantes:
		if x.id == id:
			return x
	return null


func tecla(k: Key, premida := true) -> void:
	var ev := InputEventKey.new()
	ev.physical_keycode = k
	ev.keycode = k
	ev.pressed = premida
	Input.parse_input_event(ev)
	Input.flush_buffered_events()


func quadros(n: int) -> void:
	for i in n:
		await process_frame


func ponto_de(tipo: String, local: String) -> Ponto:
	for p in jogo.mundo.pontos:
		if p.tipo == tipo and p.local == local and p.ocupante == null:
			return p
	return null


func por_em(x: Habitante, p: Vector2) -> void:
	x.parar_acao()
	x.position = p


func _correr() -> void:
	await novo_jogo(1)
	print("Mapa")
	_mapa()
	for s in [1, 2, 3]:
		await novo_jogo(s)
		print("Dois dias de vida, semente %d" % s)
		_dois_dias()
	print("Possuir e largar")
	await novo_jogo(4)
	_possuir_largar()
	print("Interacções")
	await novo_jogo(5, 12.5)
	_interaccoes()
	print("Carros")
	await novo_jogo(6, 10.0)
	_carros()
	print("Teclado, rato e interface")
	await novo_jogo(7, 10.0)
	await _entradas()
	print("\n%d verificações, %d falhas" % [total, falhas])
	jogo.queue_free()
	await process_frame
	quit(1 if falhas > 0 else 0)


func _mapa() -> void:
	verificar(jogo.habitantes.size() == 12, "12 habitantes")
	var camas := {}
	for x in jogo.habitantes:
		for p in jogo.mundo.pontos:
			if p.dono == x.id:
				camas[x.id] = true
	verificar(camas.size() == 12, "cada habitante tem cama própria")
	var maus := []
	for p in jogo.mundo.pontos:
		var c := jogo.mundo.caminho(h("rui").position, p.pos)
		if jogo.mundo.solido(p.celula) or c.is_empty() or c[-1] != p.pos:
			maus.append("%s em %s %s" % [p.tipo, p.local, p.celula])
	verificar(maus.is_empty(), "todos os %d pontos são alcançáveis %s" % [jogo.mundo.pontos.size(), maus])


func _dois_dias() -> void:
	var feito := {}
	var minimos := {}
	var em_parede := 0
	var fora := 0
	var saltos := 0
	var trocas := 0
	var antes := {}
	var ativ := {}
	var parado_a_caminho := {}
	var max_preso := 0.0
	for x in jogo.habitantes:
		feito[x.id] = {}
		minimos[x.id] = {"energia": 100.0, "comida": 100.0, "social": 100.0}
	for i in int(48 * 60 / DT):
		for x in jogo.habitantes:
			antes[x.id] = x.position
		jogo.passo(DT)
		for x in jogo.habitantes:
			if jogo.mundo.solido(Mundo.celula(x.position)):
				em_parede += 1
			if x.position.distance_to(antes[x.id]) > Habitante.VELOCIDADE * DT + 0.5:
				saltos += 1
			if x.estado == Habitante.Estado.A_FAZER:
				feito[x.id][x.atividade] = feito[x.id].get(x.atividade, 0.0) + DT / 60.0
			if ativ.get(x.id, "") != x.atividade:
				ativ[x.id] = x.atividade
				trocas += 1
			if x.estado == Habitante.Estado.A_CAMINHO and x.position == antes[x.id]:
				parado_a_caminho[x.id] = parado_a_caminho.get(x.id, 0.0) + DT
				max_preso = maxf(max_preso, parado_a_caminho[x.id])
			else:
				parado_a_caminho[x.id] = 0.0
			for k: String in minimos[x.id]:
				var v: float = x.get(k)
				if v < 0.0 or v > 100.0:
					fora += 1
				minimos[x.id][k] = minf(minimos[x.id][k], v)
	verificar(em_parede == 0, "ninguém atravessa paredes, água ou árvores")
	verificar(saltos == 0, "ninguém se teletransporta (%d)" % saltos)
	verificar(fora == 0, "necessidades sempre entre 0 e 100")
	verificar(max_preso < 15.0, "ninguém fica preso a caminho (máx. %.1f min)" % max_preso)
	var medias := {"dormir": 0.0, "comer": 0.0, "trabalhar": 0.0, "conviver": 0.0, "passear": 0.0, "lazer": 0.0, "compras": 0.0}
	for que: String in ["dormir", "comer", "trabalhar", "conviver"]:
		var sem := []
		for x in jogo.habitantes:
			if not feito[x.id].has(que):
				sem.append(x.id)
		verificar(sem.is_empty(), "todos conseguiram %s %s" % [que, sem])
	var compradores := 0
	for x in jogo.habitantes:
		compradores += 1 if feito[x.id].has("compras") else 0
	verificar(compradores >= 3, "a mercearia tem clientes (%d em dois dias)" % compradores)
	var pior := {"energia": 100.0, "comida": 100.0, "social": 100.0}
	for x in jogo.habitantes:
		for k: String in feito[x.id]:
			medias[k] += feito[x.id][k] / 24.0
		for k: String in pior:
			pior[k] = minf(pior[k], minimos[x.id][k])
	verificar(pior["energia"] > 3.0 and pior["comida"] > 3.0, "ninguém chega ao limite de fome ou sono %s" % pior)
	verificar(trocas < 12 * 2 * 25, "sem indecisão: %.1f mudanças de actividade por pessoa e dia" % (trocas / 24.0))
	var t := []
	for k: String in medias:
		t.append("%s %.1fh" % [k, medias[k]])
	print("          média por pessoa e dia: " + ", ".join(t))


func _possuir_largar() -> void:
	var x := h("tiago")
	jogo.entrar(x)
	verificar(jogo.modo == Jogo.Modo.OBSERVAR and not x.controlado, "entrar começa em modo observar")
	horas(4)
	verificar(x.a_fazer("trabalhar"), "em observação vive sozinho: às 11h está a trabalhar")
	jogo.alternar_controlo()
	verificar(x.controlado, "alternar dá o controlo ao jogador")
	jogo.interagir()
	verificar(x.estado == Habitante.Estado.PARADO, "E interrompe a actividade")
	var p := x.position
	horas(1)
	verificar(x.position == p, "sem ordens, o corpo controlado não decide nada")
	por_em(x, Mundo.centro(Vector2i(31, 20)))
	x.comida = 10.0
	jogo.alternar_controlo()
	verificar(not x.controlado and x.atividade == "comer", "largado com fome no horário de trabalho: vai comer")
	horas(1.5)
	verificar(x.comida > 60.0, "e come mesmo (comida %d)" % int(x.comida))
	horas(1)
	verificar(x.a_fazer("trabalhar"), "depois retoma o trabalho")
	jogo.alternar_controlo()
	por_em(x, Mundo.centro(Vector2i(31, 20)))
	x.energia = 5.0
	jogo.sair()
	verificar(jogo.modo == Jogo.Modo.VILA and x.atividade == "dormir", "largado exausto: vai dormir, mesmo de dia")
	jogo.entrar(h("vera"))
	jogo.alternar_controlo()
	jogo.saltar(1)
	verificar(not h("vera").controlado and h("vera").atividade != "" and jogo.modo == Jogo.Modo.OBSERVAR, "saltar para outra pessoa larga a anterior")
	# Alternar muitas vezes ao longo de um dia não pode deixar reservas de pontos perdidas.
	for i in 300:
		jogo.saltar(1)
		jogo.alternar_controlo()
		for k in 20:
			jogo.corpo.mover(Vector2.from_angle(i + k * 0.1), DT, true)
			jogo.passo(DT)
		if i % 3 == 0:
			jogo.interagir()
		if i % 2 == 0:
			jogo.alternar_controlo()
		horas(0.05)
	jogo.sair()
	var mal := 0
	for q in jogo.mundo.pontos:
		if q.ocupante != null and q.ocupante.ponto != q:
			mal += 1
	for y in jogo.habitantes:
		if y.controlado or y.carro != null or jogo.mundo.solido(Mundo.celula(y.position)):
			mal += 1
	verificar(mal == 0, "300 possessões seguidas sem deixar nada incoerente")
	horas(24)
	verificar(jogo.habitantes.all(func(y: Habitante) -> bool: return y.atividade != ""), "um dia depois todos continuam com a sua vida")


func _interaccoes() -> void:
	var x := h("leonor")
	jogo.entrar(x)
	jogo.alternar_controlo()
	# Parede: empurrar contra a casa não a atravessa.
	por_em(x, Mundo.centro(Vector2i(4, 11)))
	for i in 200:
		x.mover(Vector2.UP, DT, true)
	verificar(x.position.y > 10 * Mundo.T, "o jogador não atravessa paredes")
	for caso: Array in [["comer", "casa6", "comida"], ["convivio", "praca", "social"], ["cama", "casa6", "energia"]]:
		x.set(caso[2], 40.0)
		var p := ponto_de(caso[0], caso[1])
		if caso[0] == "convivio":
			for q in jogo.mundo.pontos:
				if q.tipo == "convivio" and q.local == "praca" and q.ocupante == null and q.celula != p.celula:
					por_em(h("americo"), q.pos)
					h("americo").controlado = true
		por_em(x, p.pos)
		var alvo := jogo.procurar_alvo()
		jogo.interagir()
		var usou := x.estado == Habitante.Estado.A_FAZER
		horas(0.2)
		verificar(usou and x.get(caso[2]) > 40.0, "E em '%s' melhora %s (%s)" % [caso[0], caso[2], alvo.get("texto", "?")])
		x.parar_acao()
	h("americo").controlado = false
	var antes := x.dinheiro
	por_em(x, ponto_de("compras", "mercearia").pos)
	jogo.interagir()
	verificar(is_equal_approx(x.dinheiro, antes - 8.0), "compras custam 8 €")
	x.parar_acao()
	x.dinheiro = 0.0
	jogo.interagir()
	verificar(x.estado == Habitante.Estado.PARADO and jogo.aviso != "", "sem dinheiro não há compras")
	var o := h("sofia")
	por_em(o, Mundo.centro(Vector2i(33, 24)))
	por_em(x, Mundo.centro(Vector2i(34, 24)))
	var s := o.social
	jogo.interagir()
	verificar(o.fala != "" and o.social > s, "E junto de alguém mete conversa: \"%s\"" % o.fala)
	x.parar_acao()
	jogo.sair()


func _carros() -> void:
	var x := h("clara")
	jogo.entrar(x)
	jogo.alternar_controlo()
	var c: Carro = jogo.carros.filter(func(y: Carro) -> bool: return not y.automatico())[0]
	por_em(x, c.position + Vector2(0, 26))
	jogo.interagir()
	verificar(x.carro == c, "E junto a um carro estacionado: conduzir")
	var p := c.position
	for i in 20:
		c.conduzir(1.0, 0.0, 0.05)
	verificar(c.position.distance_to(p) > 40.0, "o carro anda")
	# Condução ao acaso: nunca pode acabar dentro de um obstáculo.
	var mal := 0
	var percorrido := 0.0
	for i in 12000:
		var a := c.position
		c.conduzir(1.0 if i % 200 < 150 else -1.0, sin(i * 0.013) * 1.0, 1.0 / 60.0)
		jogo.passo(1.0 / 60.0)
		percorrido += a.distance_to(c.position)
		for canto: Vector2 in [Vector2(19, 8), Vector2(19, -8), Vector2(-19, 8), Vector2(-19, -8)]:
			if jogo.mundo.solido(Mundo.celula(c.to_global(canto))):
				mal += 1
	verificar(mal == 0 and percorrido > 3000.0, "200 s de condução ao acaso sem entrar em obstáculos (%d px)" % int(percorrido))
	# Pessoa à frente: desvia-se, não é atropelada.
	c.estacionar(Vector2(4 * Mundo.T, 13.5 * Mundo.T), 0.0)
	var v := h("marta")
	por_em(v, c.position + Vector2(170, 3))
	v.controlado = true
	var minimo := INF
	var inicio_x := c.position.x
	for i in 240:
		c.conduzir(1.0, 0.0, 1.0 / 60.0)
		var l := c.to_local(v.position)
		if absf(l.x) < 22.0:
			minimo = minf(minimo, absf(l.y))
	verificar(minimo >= 11.0 and minimo < INF and c.position.x > inicio_x + 200.0, "quem está à frente salta para o lado (%.0f px do eixo)" % minimo)
	v.controlado = false
	v.decidir()
	jogo.sair()
	verificar(x.carro == null and c.condutor == null and jogo.mundo.cabe(x.position, 1.0) and x.atividade != "", "largar ao volante: sai do carro e segue a vida")
	c.position = Vector2(30 * Mundo.T, 13.5 * Mundo.T)
	horas(1.5)
	verificar(c.position.distance_to(c._origem) < 41.0, "carro abandonado volta ao lugar")
	var s := {}
	for y in jogo.carros:
		s[y] = 0.0
	for i in 6000:
		for y: Carro in s:
			s[y] += absf(y.velocidade) * DT
		jogo.passo(DT)
	var pior := INF
	for y: Carro in s:
		if y.automatico():
			pior = minf(pior, s[y])
	verificar(pior > 10000.0, "o trânsito não encrava em 10 h (mínimo %d px)" % int(pior))


func _entradas() -> void:
	jogo.set_process(true)
	await quadros(5)
	var x := h("vera")
	por_em(x, Mundo.centro(Vector2i(31, 24)))
	var clique := InputEventMouseButton.new()
	clique.button_index = MOUSE_BUTTON_LEFT
	clique.pressed = true
	jogo.camara.position = x.position
	jogo.hud._ajuda.visible = false
	jogo.ajuda_visivel = false
	await quadros(3)
	clique.position = jogo.get_canvas_transform() * (x.position + Vector2(0, -6))
	root.push_input(clique, true)
	verificar(jogo.corpo == x, "clicar numa pessoa entra na cabeça dela")
	tecla(KEY_TAB)
	tecla(KEY_TAB, false)
	verificar(jogo.modo == Jogo.Modo.CONTROLAR, "Tab assume o controlo")
	var p := x.position
	tecla(KEY_D)
	for i in 400:
		await process_frame
		if x.position.x > p.x + 10:
			break
	tecla(KEY_D, false)
	verificar(x.position.x > p.x + 9, "D anda para a direita")
	tecla(KEY_4)
	verificar(jogo.velocidade() == 1.0, "a controlar, o tempo fica a 1x")
	tecla(KEY_TAB)
	tecla(KEY_TAB, false)
	verificar(jogo.modo == Jogo.Modo.OBSERVAR and not x.controlado and x.atividade != "", "Tab larga e a rotina recomeça")
	verificar(jogo.velocidade() == 30.0, "a observar, volta a 30x")
	tecla(KEY_SPACE)
	var t := jogo.tempo_total
	await quadros(5)
	verificar(jogo.tempo_total == t, "Espaço pausa")
	tecla(KEY_SPACE)
	await quadros(30)
	verificar(jogo.hud._p["nome"].text == "Vera Lima" and x.pensamento != "", "o painel mostra a pessoa e o que pensa: \"%s\"" % x.pensamento)
	tecla(KEY_ESCAPE)
	verificar(jogo.corpo == null and jogo.modo == Jogo.Modo.VILA, "Esc volta à vila")
	jogo.hud._linhas[2].pressed.emit()
	verificar(jogo.corpo == h("marta"), "a lista também permite entrar")
