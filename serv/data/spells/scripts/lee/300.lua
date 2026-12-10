local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_TAIJUTSUDAMAGE)		---balanço nivel 300
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -35, 1, -39, 1)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}

doTeleportThing(cid,getCreaturePosition(target))
Trap(target, 1)
addEvent(effect, 100, target, {3,3}, 1109)

effect(cid, {2,1}, 1108)
addEvent(onCastSpell1, 100, parameters)
addEvent(onCastSpell1, 300, parameters)
return true
end 