local portal = 1387
local position = {x = 1013, y = 1700, z = 6}
local pos_tp = {x = 847, y = 1792, z = 6}

local function removeTeleport(pos, item_id)
    local item = getTileItemById(pos, item_id).uid
     if item > 0 then
     doRemoveItem(item)
	 doSendMagicEffect(pos, 140)
     end
end

function onTime(interval)
if doCreateTeleport(portal, pos_tp, position) then
doSendMagicEffect(position, 140)
doBroadcastMessage("KAMUI", 21)
addEvent(removeTeleport,30*TIME_MINUTES,position,portal)
end
return true
end 