local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_TAIJUTSUDAMAGE)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -25, 1, -30, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
effect(target, {-2, 0}, 1096)
addEvent(effect, 200, target, {-1, 0}, 1096)
effect(target, {3, 0}, 54)
addEvent(effect, 200, target, {2, 0}, 54)
addEvent(effect, 300, target, {1, 1}, 877)
addEvent(onCastSpell2, 300, parameters)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y, z=c_Pos.z}, 976)
return true
end 