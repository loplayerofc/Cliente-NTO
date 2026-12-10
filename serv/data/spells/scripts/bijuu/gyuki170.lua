local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat, COMBAT_PARAM_EFFECT, 0)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -40, 1, -42, 1)

function onCastSpell(cid, var)
if getPlayerStorageValue(cid, 10215) < 1 then
doPlayerSendCancel(cid, "Voce precisa estar no Modo Bijuu para usar esta spell.")
return false
end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 771)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y+1, z=t_Pos.z}, 772)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 773)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+2, z=t_Pos.z}, 774)
return doCombat(cid, combat, var)
end
