local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, CONDITION_YIN)		---ataque nivel 300
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -55, 1, -60, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 636)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y-1, z=t_Pos.z}, 637)
doSendMagicEffect({x=t_Pos.x+3, y=t_Pos.y, z=t_Pos.z}, 638)
doSendMagicEffect({x=t_Pos.x-1, y=t_Pos.y+3, z=t_Pos.z}, 639)
return doCombat(cid, combat, var)
end