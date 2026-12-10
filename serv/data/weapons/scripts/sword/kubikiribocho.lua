local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, true)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, true)
setCombatFormula(combat, COMBAT_FORMULA_SKILL, 1, 0, 1, 0)

function onUseWeapon(cid, var)
local target = getCreatureTarget(cid)
local targetpos = getCreaturePosition(target)
local pos = {x=targetpos.x, y=targetpos.y, z=targetpos.z}
doSendMagicEffect(pos, 68)
-- doCreatureAddMana(target, -getCreatureMana(target)/100*1)
doCreatureAddHealth(cid, getCreatureHealth(cid)/100*1)
	return doCombat(cid, combat, var)

end