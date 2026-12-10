local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_DOTONDAMAGE)		---cura nivel 400
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -75, 1, -80, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end
 
 
 function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
local parameters = { cid = cid, var = var}
doSendMagicEffect(t_Pos, 429)
addEvent(doSendMagicEffect, 400, {x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 95)
addEvent(doSendMagicEffect, 400, t_Pos, 95)
addEvent(doSendMagicEffect, 500, t_Pos, 378)
addEvent(doSendMagicEffect, 500, efepos5, {x=t_Pos.x+3, y=t_Pos.y, z=t_Pos.z})
addEvent(doSendMagicEffect, 300, {x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 438)
addEvent(doSendMagicEffect, 400, {x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 438)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 438)
addEvent(doSendMagicEffect, 300, {x=t_Pos.x+4, y=t_Pos.y, z=t_Pos.z}, 51)
addEvent(onCastSpell2, 300, parameters)
return true
end 