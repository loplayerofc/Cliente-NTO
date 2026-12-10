local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_SUNADAMAGE)		---defesa nivel 300
setCombatParam(combat1, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat1, COMBAT_PARAM_BLOCKARMOR, false)
setCombatParam(combat1, COMBAT_PARAM_DISTANCEEFFECT, 91)
setCombatFormula(combat1, COMBAT_FORMULA_LEVELMAGIC, -29, 1, -30, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat1, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = { cid = cid, var = var}
local target = variantToNumber(var)
effect(target, {1,1}, 113)
addEvent(effect,100, target, {1,1}, 113)
addEvent(onCastSpell1, 100, parameters)
return onCastSpell1(parameters)
end 