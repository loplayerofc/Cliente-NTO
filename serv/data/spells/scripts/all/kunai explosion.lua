local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -12, 1, -14, 1)

arr = {
{0, 0, 0, 0, 0},
{0, 1, 1, 1, 0},
{0, 1, 3, 1, 0},
{0, 1, 1, 1, 0},
{0, 0, 0, 0, 0}
}

function onCastSpell(cid, var)
local c_Pos = getCreaturePosition(cid)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y+2, z=c_Pos.z}, 154)
return doCombat(cid, combat, var)
end 