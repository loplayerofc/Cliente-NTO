local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)	---ataque nivel 200
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -26, 1, -31, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y+1, z=t_Pos.z}, 78)
doSendMagicEffect({x=t_Pos.x-1, y=t_Pos.y-1, z=t_Pos.z}, 78)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y-1, z=t_Pos.z}, 78)
doSendMagicEffect(t_Pos, 4)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 4)
doSendMagicEffect({x=t_Pos.x-1, y=t_Pos.y, z=t_Pos.z}, 4)
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y+1, z=t_Pos.z}, 4)
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y-1, z=t_Pos.z}, 4)
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y-2, z=t_Pos.z}, 4)
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y+2, z=t_Pos.z}, 4)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 4)
doSendMagicEffect({x=t_Pos.x-2, y=t_Pos.y, z=t_Pos.z}, 4)
return doCombat(cid, combat, var)
end