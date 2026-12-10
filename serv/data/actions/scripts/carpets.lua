local CONSTRUCTIONS = {
	[19269] = 19270, [19270] = 19269,
	[19271] = 19272, [19272] = 19271,
	[19273] = 19274, [19274] = 19273,
	[19275] = 19276, [19276] = 19275,
	[19277] = 19278, [19278] = 19277,
	[19279] = 19280, [19280] = 19279,
	[19281] = 19282, [19282] = 19281,
	[19283] = 19284, [19284] = 19283,
	[19285] = 19286, [19286] = 19285,
	[19287] = 19288, [19288] = 19287,
	[19289] = 19290, [19290] = 19289,
	[19291] = 19292, [19292] = 19291,
	[19293] = 19294, [19294] = 19293,
	[19295] = 19296, [19296] = 19295,
	[19297] = 19298, [19298] = 19297,
	[19299] = 19300, [19300] = 19299,
	}

function onUse(cid, item, fromPosition, itemEx, toPosition)
	if(fromPosition.x == CONTAINER_POSITION) then
		doPlayerSendCancel(cid, "Put the construction kit on the floor first.")
	elseif(not getTileInfo(fromPosition).house) then
		doPlayerSendCancel(cid,"You may construct this only inside a house.")
	elseif(CONSTRUCTIONS[item.itemid] ~= nil) then
		doTransformItem(item.uid, CONSTRUCTIONS[item.itemid])
		doSendMagicEffect(fromPosition, CONST_ME_POFF)
	else
		return false
	end

	return true
end
