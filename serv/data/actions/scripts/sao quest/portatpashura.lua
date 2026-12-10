local teleport = {x = 1079, y = 1678, z = 7} -- Coordenadas para onde o player irá ser teleportado.
local item_id = 16129 -- ID do item que o player precisa para ser teleportado.------------------- white key
function onUse(cid, item, fromPosition, item2, toPosition)
if getPlayerStorageValue(cid,361050) >= 1 then return doTeleportThing(cid, teleport) end
if getPlayerItemCount(cid,item_id) >= 1 then
doTeleportThing(cid, teleport)
doSendMagicEffect(getPlayerPosition(cid), 1163)
doPlayerRemoveItem(cid,item_id,1)
doPlayerSetStorageValue(cid,361050,1) 
doPlayerSendTextMessage(cid, 22, "Ok, let's go! You sacrificed your "..getItemNameById(item_id).." to enter!")
else
doPlayerSendTextMessage(cid, 23, "Sorry, you need a "..getItemNameById(item_id).." to enter.")
end
end