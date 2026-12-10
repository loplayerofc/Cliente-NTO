local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)     ---defesa nivel 400
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -75, 1, -80, 1)

local function onAttack(parameters)
return isCreature(parameters.cid) and effect(variantToNumber(parameters.var), {2,0}, 433) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = {cid = cid, var = var}
doSendDistanceShoot(getCreaturePosition(cid), getCreaturePosition(variantToNumber(var)), 24)
addEvent(onAttack, 200, parameters)
return true
end