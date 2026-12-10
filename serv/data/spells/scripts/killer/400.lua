local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_RAITONDAMAGE)   ---balanço nivel 400
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -77, 1, -80, 1)

local function onCastSpell1(parameters)
return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = {cid = cid, var = var}
local target = variantToNumber(var)
doSendDistanceShoot(getCreaturePosition(cid), getCreaturePosition(target), 37)
addEvent(effect, 200, target, {1,1}, 223)
addEvent(onCastSpell1, 200, parameters)
return true
end