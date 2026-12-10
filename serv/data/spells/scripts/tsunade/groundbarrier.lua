local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_EFFECT, 197)
setCombatParam(combat, COMBAT_PARAM_CREATEITEM, 14466)

local arr = createCombatArea({
{0, 1, 1, 1, 1, 1, 0},
{1, 1, 0, 0, 0, 1, 1},
{1, 0, 0, 0, 0, 0, 1},
{1, 0, 0, 0, 0, 0, 1},
{1, 0, 0, 0, 0, 0, 1},
{1, 0, 0, 2, 0, 0, 1},
{1, 1, 1, 0, 1, 1, 1},
{0, 1, 1, 1, 1, 1, 0}
})

setCombatArea(combat, arr)

function onCastSpell(cid, var)
if getCreatureIn(cid, AREA_TRAINER) or getCreatureIn(cid, AREA_EVENT) then
doPlayerSendCancel(cid, "You can't use this jutsu here.")
return false
end

return doCombat(cid, combat, var)
end