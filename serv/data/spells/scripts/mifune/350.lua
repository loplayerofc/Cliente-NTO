local combat2 = createCombatObject()
setCombatParam(combat2, COMBAT_PARAM_TYPE, COMBAT_KENDAMAGE)	---defesa nivel 400
setCombatParam(combat2, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat2, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat2, COMBAT_FORMULA_LEVELMAGIC, -70, 1, -72, 1)
 
local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat2, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}

addEvent(effect, 100, target, {0, 0}, 1146)
addEvent(effect, 300, target, {0, 0}, 1146)
addEvent(effect, 200, target, {1, 0}, 1152)
addEvent(effect, 500, target, {1, 0}, 1152)
addEvent(effect, 200, target, {1, 1}, 1147)
addEvent(effect, 400, target, {1, 1}, 1147)
addEvent(effect, 600, target, {1, 1}, 1147)
addEvent(effect, 800, target, {1, 1}, 1147)

addEvent(onCastSpell2, 300, parameters)
doSendMagicEffect({x = c_Pos.x, y = c_Pos.y+1, z = c_Pos.z}, 1142)
doSendMagicEffect({x = c_Pos.x+1, y = c_Pos.y+1, z = c_Pos.z}, 1142)
return true
end 