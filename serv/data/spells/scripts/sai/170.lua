local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)	---balanço nivel 170
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -35, 1, -40, 1)

local function onCastSpell1(parameters)
return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

local function sendDist(cid, target)
return isCreature(cid) and isCreature(target) and doSendDistanceShoot(getCreaturePosition(cid), getCreaturePosition(target), 72)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = {cid = cid, var = var}
local target = getCreatureTarget(cid)
sendDist(cid, target)
addEvent(sendDist, 200, cid, target)
addEvent(sendDist, 400, cid, target)
addEvent(effect, 200, target, {-1,0}, 548)
addEvent(effect, 400, target, {0,0}, 548)
addEvent(effect, 600, target, {1,0}, 548)
addEvent(onCastSpell1, 400, parameters)
return true
end