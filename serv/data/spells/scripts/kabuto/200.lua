local combat2 = createCombatObject()
setCombatParam(combat2, COMBAT_PARAM_TYPE, COMBAT_POISONDAMAGE)	---defesa nivel 400
setCombatParam(combat2, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat2, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat2, COMBAT_FORMULA_LEVELMAGIC, -25, 1, -30, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat2, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}

effect(target, {1, 1}, 1201)
addEvent(effect, 100, target, {1, 1}, 1201)
addEvent(effect, 200, target, {1, 1}, 1201)
addEvent(effect, 300, target, {1, 1}, 1201)
addEvent(effect, 200, target, {0, 0}, 628)
addEvent(effect, 200, target, {1, 0}, 628)
addEvent(effect, 400, target, {0, 0}, 628)
addEvent(effect, 400, target, {1, 0}, 628)
addEvent(effect, 600, target, {0, 0}, 628)
addEvent(effect, 600, target, {1, 0}, 628)
addEvent(effect, 800, target, {0, 0}, 628)
addEvent(effect, 800, target, {1, 0}, 628)

addEvent(onCastSpell2, 200, parameters)
return true
end 
