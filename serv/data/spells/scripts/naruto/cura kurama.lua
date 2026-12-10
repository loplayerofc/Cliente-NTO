local config = {
storage = 82222,
duration = 10,
healthPercent = 10,
healthCount = 10
}

local function healthPercent(cid, count)
    if isCreature(cid) and count > 0  then
	effect(target, {0,0}, 11)
	doCreatureAddHealth(cid, getCreatureMaxHealth(cid)/100*config.healthPercent)
    addEvent(healthPercent, 1000, cid, count -1)
	end
end

local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_HEALING)
setCombatParam(combat, COMBAT_PARAM_AGGRESSIVE, false)
		
function onAddKyuubiProtection(cid, target)
effect(target, {0,0}, 10)
healthPercent(target, config.healthCount)
doAddCondition(target, condition)
doPlayerSendTextMessage(target, MESSAGE_STATUS_CONSOLE_BLUE, "You received healing from the kurama, from the player "..getCreatureName(cid).." for "..config.duration.." seconds")
end
setCombatCallback(combat, CALLBACK_PARAM_TARGETCREATURE, "onAddKyuubiProtection")

function onCastSpell(cid, var)

   doCombat(cid, combat, var)
   return true
end


	