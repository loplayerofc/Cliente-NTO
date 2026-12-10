local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, 32)	---ataque nivel 200
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -65, 1, -70, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 1128)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 1128)
doSendMagicEffect(t_Pos, 1128)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 1128)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y-1, z=t_Pos.z}, 1128)
return doCombat(cid, combat, var)
end
