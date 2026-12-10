local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_TAIJUTSUDAMAGE)		---cura nivel 200
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -22, 1, -24, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
addEvent(onCastSpell1, 200, parameters)
doSendMagicEffect(getCreaturePosition(target), 423)
if isPlayer(target) then
local chakraPercent = getCreatureMana(target)/ 100
doCreatureAddMana(target, -chakraPercent*25)
doCreatureAddMana(cid, chakraPercent*10)
end
return onCastSpell1(parameters)
end