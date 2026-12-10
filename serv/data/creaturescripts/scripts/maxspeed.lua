function onAdvance(cid, skill, oldlevel, newlevel)
local maxspeed = 120
if skill == 0 then
if newlevel >= maxspeed then
doPlayerSetMagicRate(cid, 0)
end
end
return true
end