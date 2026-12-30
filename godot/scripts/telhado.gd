class_name Telhado
extends Node2D
## Telhado e fachada de um edifício. Fica transparente quando acompanhamos alguém lá dentro.

var rect: Rect2i
var cor: Color
var luz := false:
	set(v):
		if v != luz:
			luz = v
			queue_redraw()


func _draw() -> void:
	var t := float(Mundo.T)
	var o := Vector2(rect.position) * t
	var tam := Vector2(rect.size) * t
	var alto := tam.y - t * 1.1
	draw_rect(Rect2(o + Vector2(4, tam.y), Vector2(tam.x, 7)), Color(0, 0, 0, 0.18))
	# Fachada
	draw_rect(Rect2(o + Vector2(0, alto), Vector2(tam.x, tam.y - alto)), Color("efe6d2"))
	draw_rect(Rect2(o + Vector2(0, tam.y - 6), Vector2(tam.x, 6)), Color("7f94a8"))
	var porta := rect.size.x / 2
	for x in rect.size.x:
		var p := o + Vector2(x * t, tam.y - t)
		if x == porta:
			draw_rect(Rect2(p + Vector2(6, 2), Vector2(20, 30)), Color("6d4a2c"))
			draw_circle(p + Vector2(22, 18), 1.8, Color("e8c34a"))
		elif x % 2 != porta % 2:
			draw_rect(Rect2(p + Vector2(7, 6), Vector2(18, 14)), Color("ffffff"))
			draw_rect(Rect2(p + Vector2(9, 8), Vector2(14, 10)), Color("ffd977") if luz else Color("7ea3b8"))
	# Telhado de duas águas
	var topo := Rect2(o + Vector2(-5, -8), Vector2(tam.x + 10, alto + 12))
	draw_rect(topo, cor)
	draw_rect(Rect2(topo.position, Vector2(topo.size.x, topo.size.y * 0.5)), cor.darkened(0.14))
	var y := topo.position.y + 9
	while y < topo.end.y - 2:
		draw_line(Vector2(topo.position.x, y), Vector2(topo.end.x, y), cor.darkened(0.26), 1.5)
		y += 10
	draw_line(topo.position + Vector2(0, topo.size.y * 0.5), topo.position + Vector2(topo.size.x, topo.size.y * 0.5), cor.lightened(0.2), 4)
	draw_rect(topo, cor.darkened(0.4), false, 2)
	draw_rect(Rect2(topo.position + Vector2(topo.size.x - 34, 10), Vector2(14, 16)), Color("d8cdb8"))
	draw_rect(Rect2(topo.position + Vector2(topo.size.x - 31, 12), Vector2(8, 7)), Color("4a4440"))
