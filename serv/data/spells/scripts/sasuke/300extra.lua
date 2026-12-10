local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, CONDITION_KATON)   ---ataque nivel 300
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -55, 1, -60, 1)

local distance = createCombatObject()
setCombatParam(distance, COMBAT_PARAM_DISTANCEEFFECT, 39)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
doSendMagicEffect(getCreaturePosition(variantToNumber(var)), 74)
doCombat(cid, distance, var)
return doCombat(cid, combat, var)
end


