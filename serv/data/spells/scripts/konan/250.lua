local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, 32)	---defesa nivel 400
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -45, 1, -50, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
effect(target, {0, 1}, 386)
addEvent(effect, 100, target, {0, 1}, 592)
addEvent(effect, 200, target, {0, 1}, 592)
addEvent(onCastSpell2, 100, parameters)
return true
end 