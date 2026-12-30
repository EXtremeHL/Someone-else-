class_name Ponto
extends RefCounted
## Um sítio onde se pode fazer alguma coisa: uma cama, uma cadeira, um posto de trabalho...

var tipo: String
var local: String
var celula: Vector2i
var pos: Vector2
var dono := ""              ## id do habitante a quem pertence (só para camas)
var ocupante: Habitante = null


func _init(p_tipo: String, p_local: String, p_celula: Vector2i) -> void:
	tipo = p_tipo
	local = p_local
	celula = p_celula
	pos = Vector2(p_celula) * Mundo.T + Vector2.ONE * Mundo.T * 0.5


func livre_para(h: Habitante) -> bool:
	return ocupante == null or ocupante == h
