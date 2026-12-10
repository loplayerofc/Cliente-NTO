local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat1, COMBAT_PARAM_EFFECT, 78)
setCombatParam(combat1, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat1, COMBAT_PARAM_BLOCKARMOR, false)
setAttackFormula(combat1, COMBAT_FORMULA_LEVELMAGIC, 5, 5, 6, 12)

local area1 = createCombatArea(AREA_SQUARE_NV1)
setCombatArea(combat1, area1)

local combat2 = createCombatObject()
setCombatParam(combat2, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat2, COMBAT_PARAM_EFFECT, 78)
setCombatParam(combat2, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat2, COMBAT_PARAM_BLOCKARMOR, false)
setAttackFormula(combat2, COMBAT_FORMULA_LEVELMAGIC, 5, 5, 6, 12)

local area2 = createCombatArea(AREA_SQUARE_NV2)
setCombatArea(combat2, area2)

local combat3 = createCombatObject()
setCombatParam(combat3, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat3, COMBAT_PARAM_EFFECT, 78)
setCombatParam(combat3, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat3, COMBAT_PARAM_BLOCKARMOR, false)
setAttackFormula(combat3, COMBAT_FORMULA_LEVELMAGIC, 5, 5, 6, 12)

local area3 = createCombatArea(AREA_SQUARE_NV3)
setCombatArea(combat3, area3)

local combat4 = createCombatObject()
setCombatParam(combat4, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat4, COMBAT_PARAM_EFFECT, 78)
setCombatParam(combat4, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat4, COMBAT_PARAM_BLOCKARMOR, false)
setAttackFormula(combat4, COMBAT_FORMULA_LEVELMAGIC, 5, 5, 6, 12)

local area4 = createCombatArea(AREA_SQUARE_NV4)
setCombatArea(combat4, area4)

function onCastSpell(cid, var)
doCombat(cid, combat1, var)
addEvent(doCombat,100,cid, combat2, var)
addEvent(doCombat,200,cid, combat3, var)
addEvent(doCombat,300,cid, combat4, var)
return true
end
