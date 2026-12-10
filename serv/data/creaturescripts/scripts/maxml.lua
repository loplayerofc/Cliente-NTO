function onAdvance(cid, skill, oldlevel, newlevel)
local maxml = 150
if skill == 7 then
if newlevel >= maxml then
doPlayerSetMagicRate(cid, 0)
end
end
return true
end