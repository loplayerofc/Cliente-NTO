local quests = {
-- ["Nome da Quest"] = {uid = id do action, storageid = id do storage, elopoints = quantidade de elo points, premio = {iditem1(normal),iditem2(normal)}, gradu = ALUNO, gold = quantidade de golds}
["Sasuke"] = {uid = 9000, storageid = 9000, elopoints = 5, premio = {12314, 17616, 10412}, gradu = ALUNO, gold = 0},----------------------------South florest[buraco de cobra]----------------ok
["Kinkaku"] = {uid = 9003, storageid = 9003, elopoints = 15, premio = {10512}, gradu = ALUNO, gold = 0},--------------------------konoha[iha daishan]---------------------------ok
["Anbu"] = {uid = 9004, storageid = 9004, elopoints = 5, premio = {10493,15791}, gradu = ALUNO, gold = 0},------------------------south florest[montanha]-----------------------ok
["Itachi"] = {uid = 9005, storageid = 9005, elopoints = 25, premio = {11057}, gradu = ALUNO, gold = 0},--------------------south florest[covil itachi] c/key-------------ok
["Madara(Armor)"] = {uid = 9006, storageid = 9041, elopoints = 17, premio = {10448}, cooldown = 10006, gradu = ALUNO, gold = 0, tp = {x = 1768, y = 2318, z = 8}},--------------------------south florest[covil akatsuki]-----------------ok
["Madara(Pants)"] = {uid = 9007, storageid = 9042, elopoints = 17, premio = {17631}, cooldown = 10006, gradu = ALUNO, gold = 0, tp = {x = 1768, y = 2318, z = 8}},--------------------------south florest[covil akatsuki]-----------------ok
["Madara(Boots)"] = {uid = 9008, storageid = 9043, elopoints = 17, premio = {11666}, cooldown = 10006, gradu = ALUNO, gold = 0, tp = {x = 1768, y = 2318, z = 8}},--------------------------south florest[covil akatsuki]-----------------ok
["Hashirama(Hat)"] = {uid = 9009, storageid = 9044, elopoints = 17, premio = {12329}, cooldown = 10007, gradu = ALUNO, gold = 0, tp = {x = 1339, y = 2837, z = 10}},-----------------------suna[montanha shinobi]------------------------ok
["Hashirama(Armor)"] = {uid = 9010, storageid = 9045, elopoints = 17, premio = {8854}, cooldown = 10007, gradu = ALUNO, gold = 0, tp = {x = 1339, y = 2837, z = 10}},------------------------suna[montanha shinobi]------------------------ok
["Hashirama(Pants)"] = {uid = 9011, storageid = 9046, elopoints = 17, premio = {10415}, cooldown = 10007, gradu = ALUNO, gold = 0, tp = {x = 1339, y = 2837, z = 10}},-----------------------suna[montanha shinobi]------------------------ok
["Hashirama(Boots)"] = {uid = 9012, storageid = 9047, elopoints = 17, premio = {14351}, cooldown = 10007, gradu = ALUNO, gold = 0, tp = {x = 1339, y = 2837, z = 10}},-----------------------suna[montanha shinobi]------------------------ok
["Jinpachi"] = {uid = 9013, storageid = 9008, elopoints = 15, premio = {10337}, gradu = ALUNO, gold = 0},------------------------suna[montanha shinobi] c/key------------------ok
["Kisame"] = {uid = 9014, storageid = 9009, elopoints = 4, premio = {12294}, gradu = ALUNO, gold = 0},----------------------------suna[hunt zetsu]------------------------------ok
["Infernal"] = {uid = 9015, storageid = 9010, elopoints = 17, premio = {7430}, gradu = ALUNO, gold = 0},-------------------suna[kage fire] c/key-------------------------ok
["Storm"] = {uid = 9016, storageid = 9011, elopoints = 15, premio = {10490}, gradu = ALUNO, gold = 0},---------------------------suna[entrada hunt puppet] c/key---------------ok
["Imortal"] = {uid = 9017, storageid = 9012, elopoints = 4, premio = {11059}, gradu = ALUNO, gold = 0},--------------------------suna[south island hidan/kakuzu]---------------ok
["Puppet"] = {uid = 9018, storageid = 9013, elopoints = 3, premio = {7381}, gradu = ALUNO, gold = 0},----------------------------suna[south island]----------------------------ok
-- ["Santuario"] = {uid = 9019, storageid = 9014, elopoints = 18, premio = {15486}, gradu = ALUNO, gold = 0},------------------------florest/kiri/ame------------------------------ok
["Demon Ice"] = {uid = 9020, storageid = 9015, elopoints = 17, premio = {15482}, gradu = ALUNO, gold = 0},------------------kiri[montanha ice worm] c/key-----------------ok
["Shinobi"] = {uid = 9021, storageid = 9016, elopoints = 4, premio = {12326,2495,17621,17615}, gradu = ALUNO, gold = 0},----------Konoha[npc sarutobi]--------------------------ok
["Specialist"] = {uid = 9022, storageid = 9017, elopoints = 10, premio = {16479}, gradu = ALUNO, gold = 0},----------------------Konoha[npc anbu especialist]------------------ok
["Renegado"] = {uid = 9023, storageid = 9018, elopoints = 5, premio = {15776}, gradu = GENIN, gold = 0},-------------------------getsugakure[casa anbu a west]-----------------ok
["Dragon"] = {uid = 9028, storageid = 9021, elopoints = 10, premio = {14341, 14342, 14343, 14344}, gradu = ALUNO, gold = 0},---------------------konoha[south florest ]------------------------ok
["Myoboku Sage"] = {uid = 9032, storageid = 9022, elopoints = 15, premio = {11073}, gradu = ALUNO, gold = 0},----------------------saga[cachoeira monte myoboku]-----------------ok
["Assassin(Glover)"] = {uid = 9033, storageid = 9023, elopoints = 14, premio = {15484}, gradu = ALUNO, gold = 0},-------------------------konoha[south florest ]------------------------ok
["Assassin(Kote)"] = {uid = 9034, storageid = 9023, elopoints = 14, premio = {16472}, gradu = ALUNO, gold = 0},-------------------------konoha[south florest ]------------------------ok
["Nidaime(Set)"] = {uid = 9035, storageid = 9024, elopoints = 15, premio = {10496, 7463, 17630, 12443}, gradu = ALUNO, gold = 0},--------------------------konoha[south florest ]------------------------ok
["Selo"] = {uid = 9039, storageid = 9025, elopoints = 20, premio = {18556}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Masked Men"] = {uid = 9040, storageid = 9026, elopoints = 17, premio = {11041}, gradu = ALUNO, gold = 0, tp = {x = 1768, y = 2318, z = 8}},---------------------------konoha[south florest ]------------------------ok
["Chakra Blade"] = {uid = 9045, storageid = 9028, elopoints = 40, premio = {10378}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Yondaime(Tunic)"] = {uid = 9048, storageid = 9048, elopoints = 17, premio = {12441}, cooldown = 10008, gradu = ALUNO, gold = 0, tp = {x = 3208, y = 2299, z = 6}},---------------------------konoha[south florest ]------------------------ok
["Yondaime(Pants)"] = {uid = 9049, storageid = 9049, elopoints = 17, premio = {18321}, cooldown = 10008, gradu = ALUNO, gold = 0, tp = {x = 3208, y = 2299, z = 6}},---------------------------konoha[south florest ]------------------------ok
["Yondaime(Boots)"] = {uid = 9050, storageid = 9050, elopoints = 17, premio = {15775}, cooldown = 10008, gradu = ALUNO, gold = 0, tp = {x = 3208, y = 2299, z = 6}},---------------------------konoha[south florest ]------------------------ok
["Scarf Of Asuma"] = {uid = 9051, storageid = 9032, elopoints = 13, premio = {11669}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Shield"] = {uid = 9065, storageid = 9040, elopoints = 4, premio = {12636}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["50 Jp"] = {uid = 9066, storageid = 9053, elopoints = 5, premio = {11679, 2381}, gradu = ALUNO, gold = 50},---------------------------konoha[south florest ]------------------------ok
["Nomura"] = {uid = 9067, storageid = 9054, elopoints = 12, premio = {18328, 18330, 18327, 18329}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
-- ["Samurai"] = {uid = 9068, storageid = 9055, elopoints = 0, premio = {18328, 18330, 18327, 18329}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Chest {1}"] = {uid = 9069, storageid = 9056, elopoints = 3, premio = {18812}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {2}"] = {uid = 9070, storageid = 9057, elopoints = 3, premio = {18843}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {3}"] = {uid = 9071, storageid = 9058, elopoints = 3, premio = {18847}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {4}"] = {uid = 9072, storageid = 9059, elopoints = 3, premio = {18834}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {5}"] = {uid = 9073, storageid = 9060, elopoints = 3, premio = {18842}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {6}"] = {uid = 9074, storageid = 9061, elopoints = 3, premio = {18854}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {7}"] = {uid = 9075, storageid = 9062, elopoints = 3, premio = {18891}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {8}"] = {uid = 9076, storageid = 9063, elopoints = 3, premio = {18885}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {9}"] = {uid = 9077, storageid = 9064, elopoints = 3, premio = {18826}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {10}"] = {uid = 9078, storageid = 9065, elopoints = 3, premio = {18803}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {11}"] = {uid = 9079, storageid = 9066, elopoints = 3, premio = {18802}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {12}"] = {uid = 9080, storageid = 9067, elopoints = 3, premio = {18801}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {13}"] = {uid = 9081, storageid = 9068, elopoints = 3, premio = {18799}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Chest {14}"] = {uid = 9082, storageid = 9069, elopoints = 3, premio = {18797}, gradu = ALUNO, gold = 5},---------------------------konoha[south florest ]------------------------ok
["Mystery Box"] = {uid = 9083, storageid = 9070, elopoints = 16, premio = {16641}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Infernus (Parte 1)"] = {uid = 9084, storageid = 9071, elopoints = 17, premio = {10204}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Reino de kaguya (Parte 1)"] = {uid = 9085, storageid = 9072, elopoints = 17, premio = {10528}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Kurama(Hat)"] = {uid = 9086, storageid = 9073, elopoints = 25, premio = {10080,11106}, requirement = {{11106,1},{10558,400},{10365,2000}}, cooldown = 10009, gradu = ALUNO, gold = 0, tp = {x = 2946, y = 2209, z = 7}},---------------------------konoha[south florest ]------------------------ok
["Kurama(Tunic)"] = {uid = 9087, storageid = 9074, elopoints = 25, premio = {10079,11106}, requirement = {{11106,1},{10558,400},{10365,2000}}, cooldown = 10009, gradu = ALUNO, gold = 0, tp = {x = 2946, y = 2209, z = 7}},---------------------------konoha[south florest ]------------------------ok
["Kurama(Pants)"] = {uid = 9088, storageid = 9075, elopoints = 25, premio = {10078,11106}, requirement = {{11106,1},{10558,400},{10365,2000}}, cooldown = 10009, gradu = ALUNO, gold = 0, tp = {x = 2946, y = 2209, z = 7}},---------------------------konoha[south florest ]------------------------ok
["Kurama(Boots)"] = {uid = 9089, storageid = 9076, elopoints = 25, premio = {10077,11106}, requirement = {{11106,1},{10558,400},{10365,2000}}, cooldown = 10009, gradu = ALUNO, gold = 0, tp = {x = 2946, y = 2209, z = 7}},---------------------------konoha[south florest ]------------------------ok
["Tobi War(Mask)"] = {uid = 9090, storageid = 9077, elopoints = 25, premio = {11122,12269}, requirement = {{12269,1},{10699,1},{10704,1}}, cooldown = 10010, gradu = ALUNO, gold = 0, tp = {x = 2638, y = 1403, z = 7}},---------------------------konoha[south florest ]------------------------ok
["Tobi War(Tunic)"] = {uid = 9091, storageid = 9078, elopoints = 25, premio = {14345,12269}, requirement = {{12269,1},{10699,1},{10704,1}}, cooldown = 10010, gradu = ALUNO, gold = 0, tp = {x = 2638, y = 1403, z = 7}},---------------------------konoha[south florest ]------------------------ok
["Tobi War(Pants)"] = {uid = 9092, storageid = 9079, elopoints = 25, premio = {14346,12269}, requirement = {{12269,1},{10699,1},{10704,1}}, cooldown = 10010, gradu = ALUNO, gold = 0, tp = {x = 2638, y = 1403, z = 7}},---------------------------konoha[south florest ]------------------------ok
["Tobi War(Boots)"] = {uid = 9093, storageid = 9080, elopoints = 25, premio = {14347,12269}, requirement = {{12269,1},{10699,1},{10704,1}}, cooldown = 10010, gradu = ALUNO, gold = 0, tp = {x = 2638, y = 1403, z = 7}},---------------------------konoha[south florest ]------------------------ok
["Reino de kaguya (Parte 2)"] = {uid = 9094, storageid = 9081, elopoints = 20, premio = {16129}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Reino de kaguya (Parte 3)"] = {uid = 9095, storageid = 9082, elopoints = 22, premio = {16128}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Reino de kaguya (Final)"] = {uid = 9096, storageid = 9083, elopoints = 28, premio = {11110}, requirement = {{10528,1}}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Infernus (Parte 2)"] = {uid = 9097, storageid = 9084, elopoints = 20, premio = {10676}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Infernus (Final)"] = {uid = 9098, storageid = 9085, elopoints = 25, premio = {16129}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Expertise"] = {uid = 9099, storageid = 9086, elopoints = 3, premio = {19186}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Kurama"] = {uid = 9100, storageid = 9087, elopoints = 3, premio = {11109}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Laboratory"] = {uid = 9101, storageid = 9088, elopoints = 3, premio = {18364}, gradu = ALUNO, gold = 0},---------------------------konoha[south florest ]------------------------ok
["Susanoo(Mask)"] = {uid = 9102, storageid = 9089, elopoints = 25, premio = {17626,18885}, requirement = {{18885,1},{10704,1},{14383,300}}, cooldown = 10011, gradu = ALUNO, gold = 0, tp = {x = 1865, y = 2040, z = 6}},---------------------------konoha[south florest ]------------------------ok
["Susanoo(Tunic)"] = {uid = 9103, storageid = 9090, elopoints = 25, premio = {17627,18885}, requirement = {{18885,1},{10704,1},{14383,300}}, cooldown = 10011, gradu = ALUNO, gold = 0, tp = {x = 1865, y = 2040, z = 6}},---------------------------konoha[south florest ]------------------------ok
["Susanoo(Pants)"] = {uid = 9104, storageid = 9091, elopoints = 25, premio = {17628,18885}, requirement = {{18885,1},{10704,1},{14383,300}}, cooldown = 10011, gradu = ALUNO, gold = 0, tp = {x = 1865, y = 2040, z = 6}},---------------------------konoha[south florest ]------------------------ok
["Susanoo(Boots)"] = {uid = 9105, storageid = 9092, elopoints = 25, premio = {17629,18885}, requirement = {{18885,1},{10704,1},{14383,300}}, cooldown = 10011, gradu = ALUNO, gold = 0, tp = {x = 1865, y = 2040, z = 6}},---------------------------konoha[south florest ]------------------------ok
["Uchiha Element"] = {uid = 9106, storageid = 9093, elopoints = 4, premio = {12269}, gradu = ALUNO, gold = 0, tp = {x = 1079, y = 1658, z = 6}},---------------------------konoha[south florest ]------------------------ok
["End Wonsr"] = {uid = 9107, storageid = 9095, elopoints = 0, premio = {17626,17627,17628,17629,11122,14345,14346,14347,10080,10079,10078, 10077, 15482, 7430, 10378}, gradu = ALUNO, gold = 0}---------------------------konoha[south florest ]------------------------ok
}

----------------------------------

local function getPlayerItems(cid, items)
for c,l in pairs(items) do
    if getPlayerItemCount(cid, l[1]) < l[2] then
	return false
	end
end
return true
end

local function doPlayerRemoveRequirements(cid, items)
for c,l in pairs(items) do
    doPlayerRemoveItem(cid, l[1], l[2])
end
end

function onUse(cid, item, frompos, item2, topos)
for i,x in pairs(quests) do
if item.uniqueid == x.uid then
if getPlayerStorageValue(cid, x.storageid) > 0 then return doPlayerSendTextMessage(cid, MESSAGE_INFO_DESCR, "is empty!.") and false end
if getPlayerGraduationId(cid) < x.gradu then return doPlayerSendCancel(cid, "it is necessary to be in graduation "..TIER_TYPES[x.gradu].desc.." or superior.") and false end
local requirement = x.requirement or {}
local cdID = x.cooldown or 10000 
if exhaustion.check(cid, x.cooldown) then
local seetime = exhaustion.get(cid, x.cooldown)
return doPlayerSendTextMessage(cid, MESSAGE_INFO_DESCR, string.format("Wait %d minute(s) and %d second(s) to do the quest again.", math.floor(seetime/60),math.floor(seetime%60))) and false 
end
if not getPlayerItems(cid, requirement) then return doPlayerSendTextMessage(cid, MESSAGE_INFO_DESCR, "Incomplete requirements!") and false end
exhaustion.set(cid, cdID, (cdID ~= 10000 and 3600 or 0))
doPlayerRemoveRequirements(cid, requirement)
doSendMagicEffect(getCreaturePosition(cid), 745,cid)
doAddContainerItemRandom(cid, x.premio, x.gold)
local premioinfo = getPlayerStorageValue(cid, 942134)
doPlayerAddEloPoints(cid,x.elopoints)
doPlayerSendTextMessage(cid, MESSAGE_INFO_DESCR, ""..i.." Congratulations!\nyou received "..x.elopoints.." elo points "..premioinfo.." in your rewards deposit.")
setPlayerStorageValue(cid, x.storageid, 1)
if x.tp then
doTeleportThing(cid, x.tp, false)
end
doPlayerSave(cid)
end
end
return true
end