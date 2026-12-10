local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_TAIJUTSUDAMAGE)		---ataque nivel 200
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -27, 1, -30, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = { cid = cid, var = var}
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 64)
addEvent(doSendMagicEffect, 400, t_Pos, 222)
addEvent(doSendMagicEffect, 700, {x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 95)
addEvent(doSendMagicEffect, 700, {x=t_Pos.x+4, y=t_Pos.y, z=t_Pos.z}, 51)
addEvent(onCastSpell1, 700, parameters)
return true
end
