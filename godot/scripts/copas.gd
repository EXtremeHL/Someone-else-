class_name Copas
extends Node2D
## Copas das árvores, desenhadas por cima das pessoas.

var mundo: Mundo


func _draw() -> void:
	for i in mundo.arvores.size():
		var p := Mundo.centro(mundo.arvores[i])
		var tom := Color("3f7a45").lerp(Color("5c8f3f"), float(i % 5) / 5.0)
		draw_circle(p + Vector2(3, 12), 13, Color(0, 0, 0, 0.18))
		draw_rect(Rect2(p + Vector2(-3, 0), Vector2(6, 14)), Color("6b4a2e"))
		draw_circle(p + Vector2(0, -8), 17, tom.darkened(0.15))
		draw_circle(p + Vector2(-3, -12), 13, tom)
		draw_circle(p + Vector2(-6, -16), 6, tom.lightened(0.12))
