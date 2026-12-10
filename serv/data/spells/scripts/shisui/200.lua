local combat = createCombatObject(cid)
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -30, 1, -32, 1)

local arr1 = {
	{1, 1, 1},
	{1, 3, 1},
	{1, 1, 1},
}

local area1 = createCombatArea(arr1)
setCombatArea(combat, area1)

local function onCastSpell2(parameters, cid)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end
 

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}

effect(target, {0, 1}, 1066)
addEvent(effect, 200, target, {1, 1}, 1066)
addEvent(effect, 400, target, {2, 1}, 1066)

addEvent(onCastSpell2, 200, parameters)
return true
end 