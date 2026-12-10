local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat, COMBAT_PARAM_EFFECT, 860)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -66, 1, -72, 1)

function onCastSpell(cid, var)
if getPlayerStorageValue(cid, 10215) < 1 then doPlayerSendCancel(cid, "Voce precisa estar no Modo Bijuu para usar esta spell.") return false end
local t_Pos = getCreaturePosition(variantToNumber(var))

doSendMagicEffect(t_Pos, 854)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 860)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 860)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 854)
return doCombat(cid, combat, var)
end
