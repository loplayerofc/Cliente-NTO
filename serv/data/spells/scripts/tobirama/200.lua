local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_SUITONDAMAGE)		---balanço nivel 200
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -30, 1, -32, 1)

local function onCastSpell1(parameters)
return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = {cid = cid, var = var}
local target = variantToNumber(var)
doSendDistanceShoot(getCreaturePosition(cid), getCreaturePosition(target), 122)
addEvent(effect, 200, target, {0,1}, 319)
addEvent(effect, 400, target, {1,1}, 319)
addEvent(effect, 600, target, {2,1}, 319)
addEvent(onCastSpell1, 400, parameters)
return true
end