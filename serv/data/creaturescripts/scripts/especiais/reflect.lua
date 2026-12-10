function onStatsChange(cid, attacker, type, combat, value)
local target = getCreatureTarget(cid)
if exhaustion.check(cid, 45223) and isCreature(target) then
doCreatureAddHealth(target, -(value*2), 0, 0)
local t_Pos = getCreaturePosition(target)
local c_Pos = getCreaturePosition(cid)
doSendMagicEffect({x = t_Pos.x+3, y = t_Pos.y+1, z = t_Pos.z}, 682)
doSendMagicEffect({x = c_Pos.x+1, y = c_Pos.y+2, z = c_Pos.z}, 333)
unregisterCreatureEvent(cid, "Reflect")
return false
else
unregisterCreatureEvent(cid, "Reflect")
end
return true
end