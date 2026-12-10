function onUse(cid, item, frompos, item2, topos)

local bag = doPlayerAddItem(cid, 17455, 1)
local temple = {x = 2408, y = 3148, z = 7}
doPlayerSendTextMessage(cid,22,"Voce ganhou o premio do Juubi Boss!")
doAddContainerItem(bag, 18320, 1) -- gold token
doAddContainerItem(bag, 15485, 1) -- pill dist
doAddContainerItem(bag, 2160, 30) -- pill dist
doPlayerAddEventPoints(cid, 10)
doTeleportThing(cid, temple)
return true
end