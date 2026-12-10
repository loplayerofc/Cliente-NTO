local storage_Points = 14000

function doPlayerAddEventPoints(cid, count)
return setPlayerStorageValue(cid, storage_Points, getPlayerStorageValue(cid, storage_Points) + count)
end

function doPlayerRemoveEventoPoints(cid, count)
return setPlayerStorageValue(cid, storage_Points, getPlayerStorageValue(cid, storage_Points) - count)
end

function getPlayerEventPoints(cid)
return getPlayerStorageValue(cid, storage_Points)
end