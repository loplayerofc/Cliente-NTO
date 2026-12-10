local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_EFFECT, 845)
setCombatParam(combat, COMBAT_PARAM_AGGRESSIVE, true)
local area = createCombatArea(AREA_CIRCLE3X3)
setCombatArea(combat, area)

function onHealthParty(cid, target)
local owner = getCreatureMaster(cid)
local heal = getPlayerLevel(owner)*10+getPlayerMagLevel(owner)*25
if owner == target then
doCreatureAddHealth(target, heal)
effect(target, {0,0}, 10)
elseif isInParty(owner) and isPlayer(target) and isInParty(target) and getPlayerParty(owner) == getPlayerParty(target) then
doCreatureAddHealth(target, heal)
effect(target, {0,0}, 10)
end
end
setCombatCallback(combat, CALLBACK_PARAM_TARGETCREATURE, "onHealthParty")
 
function onCastSpell(cid, var)
return doCombat(cid, combat, var)
end