local s = {
--[action id] = {pos de volta}
[33691] = {x = 2047, y = 2032, z = 7}, ------konohagakure  ok
[33692] = {x = 1308, y = 2196, z = 7}, ------suna        ok
[33693] = {x = 1537, y = 2061, z = 7}, ------amegakure
[33694] = {x = 2656, y = 1605, z = 5}, ------kumogakure
[33695] = {x = 3068, y = 1788, z = 7}, ------getsugakure
[33696] = {x = 2313, y = 2369, z = 7}, ------mist
[33697] = {x = 2515, y = 1803, z = 7}, ------yu no kuni
[33698] = {x = 1062, y = 1604, z = 5}, ------Iwa
[33699] = {x = 3406, y = 897, z = 6}, ------Tetsu
[33700] = {x = 2034, y = 1392, z = 7}, ------Takumi
}

local b = {
--[action id] = {{pos para onde ir}, {pos de volta}},
[45436] = {{x=907,y=1086,z=13}, {x=985,y=1083,z=13}}, -- Clan Psycraft
}

function onStepIn(cid, item, pos)
if isSummon(cid) then
return false
end
--
local posi = {x = 2374, y = 3115, z = 7} --posiçao do Trade Center... {x = 1313, y = 703, z = 9}
local pos = s[item.actionid]
local storage = 171877 
--
if b[item.actionid] then
   pos = b[item.actionid][2]
   posi = b[item.actionid][1] 
   storage = 171878
end
setPlayerStorageValue(cid, storage, "/"..pos.x..";"..pos.y..";"..pos.z.."/")
--
if #getCreatureSummons(cid) >= 1 then
   for i = 1, #getCreatureSummons(cid) do
       doTeleportThing(getCreatureSummons(cid)[i], {x=posi.x - 1, y=posi.y, z=posi.z}, false)
   end
end 
doTeleportThing(cid, {x=posi.x, y=posi.y, z=posi.z}, false)  
return true
end