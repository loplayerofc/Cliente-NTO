local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_TAIJUTSUDAMAGE)		---balanço nivel 350
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -70, 1, -72, 1)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
local parameters = { cid = cid, var = var}

doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 909)
doSendMagicEffect({x=t_Pos.x+5, y=t_Pos.y, z=t_Pos.z}, 910)
addEvent(doSendMagicEffect, 100, {x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 328)
onCastSpell1(parameters)
addEvent(onCastSpell1, 500, parameters)
return true
end 
