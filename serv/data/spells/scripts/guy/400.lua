local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_TAIJUTSUDAMAGE)		---balanço nivel 400
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -80, 1, -82, 1)


local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
local parameters = { cid = cid, var = var}
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 914)
addEvent(doSendMagicEffect,500, {x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 365)
addEvent(onCastSpell1, 500, parameters)
return true
end 