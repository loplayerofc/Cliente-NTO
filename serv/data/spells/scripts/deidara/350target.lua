local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_BAKUTONDAMAGE)	---ataque nivel 350
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -70, 1, -72, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
addEvent(effect, 100, target, {1, 0}, 230)
addEvent(effect, 100, target, {2, 0}, 230)
addEvent(effect, 100, target, {0, 0}, 230)
addEvent(effect, 100, target, {1, 1}, 230)
addEvent(effect, 100, target, {1, -1}, 230)
addEvent(onCastSpell2, 400, parameters)
doSendMagicEffect({x = c_Pos.x, y = c_Pos.y, z = c_Pos.z}, 13)
return true
end 