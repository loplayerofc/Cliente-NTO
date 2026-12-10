local combat2 = createCombatObject()
setCombatParam(combat2, COMBAT_PARAM_TYPE, 32)	---defesa nivel 400
setCombatParam(combat2, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat2, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat2, COMBAT_FORMULA_LEVELMAGIC, -55, 1, -60, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat2, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}

effect(target, {2, 2}, 318)
addEvent(effect, 300, target, {2, 2}, 318)
addEvent(effect, 600, target, {2, 2}, 318)
addEvent(effect, 200, target, {2, 2}, 318)
effect(target, {0, 0}, 589)
addEvent(effect, 100, target, {2, 0}, 589)
addEvent(effect, 200, target, {0, 0}, 589)
addEvent(effect, 300, target, {2, 0}, 589)
addEvent(effect, 400, target, {0, 0}, 589)
addEvent(effect, 500, target, {2, 0}, 589)
addEvent(onCastSpell2, 100, parameters)
return true
end 