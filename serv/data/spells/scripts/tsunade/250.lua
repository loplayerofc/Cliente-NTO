local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_DOTONDAMAGE)		---cura nivel 250
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -45, 1, -50, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end


function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
local parameters = { cid = cid, var = var}
doSendMagicEffect(t_Pos, 95)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 95)
doSendMagicEffect({x=t_Pos.x+3, y=t_Pos.y, z=t_Pos.z}, 51)
doSendMagicEffect({x=t_Pos.x+5, y=t_Pos.y, z=t_Pos.z}, 51)
addEvent(onCastSpell1, 100, parameters)
return true
end 