local combat = createCombatObject(cid)
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -60, 1, -62, 1)

local function onCastSpell2(parameters, cid)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
effect(cid, {2, 1}, 325)
addEvent(effect, 400, target, {1, -2}, 389)
addEvent(effect, 700, target, {2, 3}, 479)
local c_Pos = getCreaturePosition(cid)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y+1, z=c_Pos.z}, 324)
addEvent(onCastSpell2, 600, parameters)
return true
end 