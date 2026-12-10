local positions = {
[1] = {1, 1},
[2] = {1, 0},
[3] = {1, -1},
[4] = {0, 1},
[5] = {-1, -1},
[6] = {-1, 0},
[7] = {-1, 1},
[8] = {1, 0},
[9] = {0, -1}
}
local function ajustPos(pos)
local POS = {}
for i=1, 9 do
POS[i] = {x=pos.x+positions[i][1], y=pos.y+positions[i][2], z=pos.z}
end
return POS
end

local function removeItem(positions, item_id)
for i = 1, #positions do
    local item = getTileItemById(positions[i], item_id).uid
     if item > 0 then
     doRemoveItem(item)
     end
end
end


local function addTrap(positions, itemid, time)
local valid_Pos = {}
for i=1, #positions do
	if isWalkable(positions[i], true) then
		local item = doCreateItem(itemid, 1, positions[i])
        doItemSetAttribute(item, "dono", getCreatureName(cid))
		doSendMagicEffect(positions[i], 140)
		table.insert(valid_Pos, positions[i])
	end
end 
addEvent(removeItem, time, valid_Pos, itemid)
end


function onCastSpell(cid, var)
local target = variantToNumber(var)
if isLimboProtection(cid, target) then return addSpellDelay(cid, 8, 20) end
local pos = getCreaturePosition(target)
addTrap(ajustPos(pos), 14465, 5000)
return true
end



