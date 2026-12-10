function onStartup()
	if getStorage(26000) >= 1 then
	doCreateNpc("mercador", {x= getStorage(26005), y=getStorage(26006), z= getStorage(26007)})
	end
	return true
end

function onTime(interval)
config = {
days = {1,4},
npcname = "mercador",
produto = choose(12441, 18321, 15775, 11041, 10448, 17631, 11666, 12329, 8854, 10415, 14351, 13556, 13628, 15764, 13592, 13547, 17639, 17503, 13595, 13622, 17666, 13557, 13629, 15765, 13593, 13548, 17647, 17504, 13596, 13554, 13623, 17675),
quantidade = math.ceil(math.random(5, 10)),
moeda = choose(18149),
preco = math.ceil(math.random(20, 100))
}

local spawn = {
[1] = {pos = {x = 1128, y = 1476, z = 5}, cidade = "Fora da cidade de Iwagakure"},
[2] = {pos = {x = 1186, y = 1829, z = 7}, cidade = "Na Estrada da cidade de SunaGakure a IwaGakure"},
[3] = {pos = {x = 1076, y = 2076, z = 7}, cidade = "Fora da cidade, Ao Oeste da cidade de SunaGakure"},
[4] = {pos = {x = 940, y = 2549, z = 7}, cidade = "Em Lost Island"},
[5] = {pos = {x = 2179, y = 2207, z = 5}, cidade = "Fora da cidade, Ao Sudeste da cidade de KonohaGakure"},
[6] = {pos = {x = 2059, y = 2414, z = 6}, cidade = "Fora da cidade, Ao Oeste da cidade de KiriGakure"},
[7] = {pos = {x = 2175, y = 2549, z = 7}, cidade = "Fora da cidade, Ao Sul da cidade de KiriGakure"},
[8] = {pos = {x = 1855, y = 2310, z = 7}, cidade = "Em South Florest"},
[9] = {pos = {x = 1537, y = 2004, z = 7}, cidade = "Fora da cidade, Ao Norte da cidade de AmeGakure"},
[10] = {pos = {x = 1575, y = 2382, z = 6}, cidade = "Em South Island"},
[11] = {pos = {x = 2562, y = 1672, z = 7}, cidade = "Fora da cidade, Proximo da cidade de KumoGakure"},
[12] = {pos = {x = 2342, y = 1828, z = 7}, cidade = "Fora da cidade, Ao Oeste da cidade de Yu No Kuni"},
[13] = {pos = {x = 2928, y = 1387, z = 6}, cidade = "Fora da cidade, Ao Nordeste da cidade de KumoGakure"},
[14] = {pos = {x = 2547, y = 1422, z = 4}, cidade = "Fora da cidade, Ao Norte da cidade de KumoGakure"}
}

local randomm = math.random(1,#spawn)
local spawnpos = spawn[randomm].pos
local nomecidade = spawn[randomm].cidade
local time = os.date("*t")


if (isInArray(config.days, time.wday)) then
-- Storages
setGlobalStorageValue(26000, config.quantidade)  ---- quantidade de produtos
setGlobalStorageValue(26001, config.produto)  ---- id do produto
setGlobalStorageValue(26002, config.preco)  ---- preço do produto
setGlobalStorageValue(26003, config.moeda)  ---- id da moeda
---- Pos
setGlobalStorageValue(26004, nomecidade)  ---- cidade
doCreateNpc(config.npcname, spawnpos)
doBroadcastMessage("[Anunciamento Mercador]\n O npc "..config.npcname.." esta "..nomecidade.." com apenas  "..config.quantidade.." unidade de "..getItemNameById(config.produto).."", 21)
setGlobalStorageValue(26005, spawnpos.x)  ---- posx
setGlobalStorageValue(26006, spawnpos.y)  ---- posy
setGlobalStorageValue(26007, spawnpos.z)  ---- posz
end
return true
end 