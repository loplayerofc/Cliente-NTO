local combat2 = createCombatObject()
setCombatParam(combat2, COMBAT_PARAM_TYPE, COMBAT_JINTONDAMAGE)		---balanço nivel 200
setCombatParam(combat2, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat2, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat2, COMBAT_FORMULA_LEVELMAGIC, -27, 1, -30, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat2, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = { cid = cid, var = var}
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y+1, z=t_Pos.z}, 414)
return addEvent(onCastSpell2, 300, parameters)
end