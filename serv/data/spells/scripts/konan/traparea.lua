local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)	---defesa nivel 250

local area1 = createCombatArea(AREA_CROSS6X6)
setCombatArea(combat, area1)
 
local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end
local trap = 3

local function removeTrap(uid)
return effect(uid, {1,0}, 1162) and doCreatureSetNoMove(uid, false)
end

function onSelectPapper(cid, target)
doSendDistanceShoot(getCreaturePosition(cid), getCreaturePosition(target), 121)
doCreatureSetNoMove(target, true)
exhaustion.set(target, 13000, trap+5)
addEvent(removeTrap, trap*1000, target)
addEvent(effect, 10, target, {1,0}, 1161)
end
setCombatCallback(combat, CALLBACK_PARAM_TARGETCREATURE, "onSelectPapper")

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
return doCombat(cid, combat,var)
end 