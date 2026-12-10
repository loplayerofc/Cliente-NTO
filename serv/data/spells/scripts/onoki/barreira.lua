local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_EFFECT, 197)
setCombatParam(combat, COMBAT_PARAM_CREATEITEM, 14460)

local area_lv1 = createCombatArea({
{0, 0, 0, 2, 0, 0, 0},
{0, 0, 0, 0, 0, 0, 0},
{0, 1, 1, 1, 1, 1, 0},
{1, 1, 0, 0, 0, 1, 1},
{1, 0, 0, 0, 0, 0, 1},
{1, 0, 0, 0, 0, 0, 1},
{1, 0, 0, 0, 0, 0, 1},
{1, 0, 0, 0, 0, 0, 1},
{1, 0, 0, 0, 0, 0, 1}
})

setCombatArea(combat, area_lv1)

local from,to = {x=901, y=701, z=7},{x=931, y=733, z=7} -- começo e final do mapa
function onCastSpell(cid, var)
if isInRange(getCreaturePosition(cid), from, to) then
doPlayerSendCancel(cid, "Você não pode usar esse jutsu nessa area!") return false
end
return doCombat(cid, combat, var)
end