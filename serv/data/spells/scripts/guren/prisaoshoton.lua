local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_EFFECT, 295)
setCombatParam(combat1, COMBAT_PARAM_CREATEITEM, 14462)

local combat2 = createCombatObject()
setCombatParam(combat2, COMBAT_PARAM_EFFECT, 295)
setCombatParam(combat2, COMBAT_PARAM_CREATEITEM, 14462)

local combat3 = createCombatObject()
setCombatParam(combat3, COMBAT_PARAM_EFFECT, 295)
setCombatParam(combat3, COMBAT_PARAM_CREATEITEM, 14462)


local damage = createCombatObject()
setCombatParam(damage, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(damage, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(damage, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(damage, COMBAT_FORMULA_LEVELMAGIC, -130, 1, -140, 1)



setCombatArea(combat1, createCombatArea(AREA_SQUARE_NV3))
setCombatArea(combat2, createCombatArea(AREA_SQUARE_NV2))
setCombatArea(combat3, createCombatArea(AREA_SQUARE_NV1))

local function onCastSpell1(parameters)
return isCreature(parameters.cid) and doCombat(parameters.cid, combat1, parameters.var)
end

local function onCastSpell2(parameters)
return isCreature(parameters.cid) and doCombat(parameters.cid, combat2, parameters.var)
end

local function onCastSpell3(parameters)
return isCreature(parameters.cid) and doCombat(parameters.cid, combat3, parameters.var)
end

local function addDamage(parameters)
return isCreature(parameters.cid) and doCombat(parameters.cid, damage, parameters.var)
end


local from,to = {x=901, y=701, z=7},{x=931, y=733, z=7} -- começo e final do mapa
function onCastSpell(cid, var)
if isInRange(getCreaturePosition(cid), from, to) then
doPlayerSendCancel(cid, "Você não pode usar esse jutsu nessa area!") return false
end

local parameters = { cid = cid, var = var}
onCastSpell1(parameters)
addEvent(onCastSpell2, 300, parameters)
addEvent(onCastSpell3, 600, parameters)
addEvent(addDamage, 600, parameters)
return true
end