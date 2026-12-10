local pos = {x = 3059, y = 3583, z = 7}

function onStepIn(cid, item, position, fromPosition)
if getPlayerAccess(cid) then
doTeleportThing(cid, pos) 
local c_pos = getThingPos(cid)
doSendMagicEffect({x=c_pos.x+1, y=c_pos.y, z=c_pos.z}, 1228)
end
return true
end