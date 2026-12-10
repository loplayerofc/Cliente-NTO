local combat2 = createCombatObject()
setCombatParam(combat2, COMBAT_PARAM_TYPE, COMBAT_POISONDAMAGE)	---defesa nivel 400
setCombatParam(combat2, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat2, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat2, COMBAT_FORMULA_LEVELMAGIC, -75, 1, -80, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat2, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local target = variantToNumber(var)
if isPlayer(target) then doCreatureAddHealth(cid, getCreatureHealth(target) / 100 * 2) end
local parameters = { cid = cid, var = var}
effect(target, {2, 0}, 564)
addEvent(onCastSpell2, 100, parameters)
doSendMagicEffect({x=c_Pos.x+2,y=c_Pos.y,z=c_Pos.z}, 350)
return true
end 