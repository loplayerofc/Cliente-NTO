local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)		--balanço nivel 100
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -9, 1, -12, 1)

local area = createCombatArea({
{1, 1, 1},
{1, 3, 1},
{1, 1, 1},
})

setCombatArea(combat, area)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
effect(target, {0,0}, 429)
addEvent(effect, 600, target, {1,1}, 941)
addEvent(onCastSpell1, 500, parameters)
return true
end 