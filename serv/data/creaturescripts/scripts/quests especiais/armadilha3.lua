local config = {

	str = 132132, -- Global storage
	tempo = 28000, -- Tempo para criar os monstros novamente
	itemID = 5741, -- ID do item a ser movido
	tileAID = 6550, -- Actionid do tile em que o item está
	monster = {"chakra juubi"} -- Monstros
}

function onMoveItem(cid, item, count, toContainer, fromContainer, fromPos, toPos)
	if item.itemid == config.itemID then 
	if getTileInfo(fromPos).actionid == config.tileAID then
if 	getGlobalStorageValue(config.str) < os.time() then
		for _, i in ipairs(config.monster) do
			doCreateMonster(i, fromPos)
		end
		setGlobalStorageValue(config.str, os.time() + 30)
	end
	end
	end
	return true
end