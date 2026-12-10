local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_EFFECT, 845)
setCombatParam(combat, COMBAT_PARAM_AGGRESSIVE, false)
local area = createCombatArea(AREA_CIRCLE3X3)
setCombatArea(combat, area)

function onHealthParty(cid, target)
local heal = getPlayerLevel(cid)*10+getPlayerMagLevel(cid)*25
if isInParty(cid) and isPlayer(target) and isInParty(target) and getPlayerParty(cid) == getPlayerParty(target) then
doCreatureAddHealth(target, heal)
effect(target, {0,0}, 10)
end
end
setCombatCallback(combat, CALLBACK_PARAM_TARGETCREATURE, "onHealthParty")
 
function onCastSpell(cid, var)
return doCombat(cid, combat, var)
end