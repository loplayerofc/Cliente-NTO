local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_POISONDAMAGE)	---defesa nivel 400
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -35, 1, -40, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
effect(target, {-1, 0}, 541)
addEvent(effect, 100, target, {0, 0}, 541)
addEvent(effect, 200, target, {1, 0}, 541)
addEvent(effect, 300, target, {2, 0}, 541)
addEvent(effect, 100, target, {-1, 0}, 861)
addEvent(effect, 200, target, {0, 0}, 861)
addEvent(effect, 300, target, {1, 0}, 861)
addEvent(effect, 400, target, {2, 0}, 861)
addEvent(onCastSpell2, 200, parameters)
return true
end 
