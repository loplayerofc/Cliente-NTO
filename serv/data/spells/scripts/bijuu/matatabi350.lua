local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat, COMBAT_PARAM_EFFECT, 587)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -66, 1, -70, 1)

function onCastSpell(cid, var)
if getPlayerStorageValue(cid, 10215) < 1 then doPlayerSendCancel(cid, "Voce precisa estar no Modo Bijuu para usar esta spell.") return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect(position2, {x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z})
doSendMagicEffect(position3, t_Pos)
doSendMagicEffect(position4, {x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z})
doSendMagicEffect(position5, {x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z})
return doCombat(cid, combat, var)
end
