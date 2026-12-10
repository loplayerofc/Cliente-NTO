local stair = 3687
local position = {x= 1147, y=2867, z= 7}

local function removeStair(pos, item_id)
    local item = getTileItemById(pos, item_id).uid
     if item > 0 then
     doRemoveItem(item)
	 doSendMagicEffect(pos, 140)
	 doBroadcastMessage("A escada foi destruida", 21)
     end
end

function onTime(interval)
if doCreateItem(stair, 1, position) then
doSendMagicEffect(position, 140)
doBroadcastMessage("Uma escada misteriosa surgiu na montanha na ilha Hebi Shiro", 21)
addEvent(removeStair,30*TIME_MINUTES,position,stair)
end
return true
end 