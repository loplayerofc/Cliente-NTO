local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)	---defesa nivel 400
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -80, 1, -82, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
addEvent(effect, 500, target, {2, 1}, 136)
addEvent(effect, 700, target, {2, 3}, 479)
addEvent(onCastSpell1, 700, parameters)
doSendMagicEffect({x=c_Pos.x+1,y=c_Pos.y,z=c_Pos.z}, 473)
return true
end 