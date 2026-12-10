local keywordHandler = KeywordHandler:new()
local npcHandler = NpcHandler:new(keywordHandler)
NpcSystem.parseParameters(npcHandler)

function onCreatureAppear(cid)				npcHandler:onCreatureAppear(cid) end
function onCreatureDisappear(cid) 			npcHandler:onCreatureDisappear(cid) end
function onCreatureSay(cid, type, msg) 	npcHandler:onCreatureSay(cid, type, msg) end
function onThink() 						npcHandler:onThink() end

local travelNode = keywordHandler:addKeyword({'konohagakure'}, StdModule.travel, {npcHandler = npcHandler, premium = false, level = 1, cost = 10000, destination = {x = 2027, y = 2008, z = 7} })
local travelNode = keywordHandler:addKeyword({'sunagakure'}, StdModule.travel, {npcHandler = npcHandler, premium = false, level = 150, cost = 100000, destination = {x = 1393, y = 2104, z = 7} })
local travelNode = keywordHandler:addKeyword({'kirigakure'},StdModule.travel, {npcHandler = npcHandler, premium = false, level = 300, cost = 250000, destination = {x = 2215, y = 2438, z = 7} })
local travelNode = keywordHandler:addKeyword({'iwagakure'}, StdModule.travel, {npcHandler = npcHandler, premium = false, level = 200, cost = 150000, destination = {x = 970, y = 1599, z = 7} })


        keywordHandler:addKeyword({'viagem'}, StdModule.say, {npcHandler = npcHandler, onlyFocus = true, text = 'Então Meu Jovem Aventureiro, posso te levar para algumas cidades cobrando uma pequena taxa por viagem, deseja ir para onde? {KonohaGakure} por [1 jp Ienes], {SunaGakure} por [10 jp Ienes] , {KiriGakure} por [25 jp Ienes] ou {IwaGakure} por [15 jp Ienes]'})
        -- Makes sure the npc reacts when you say hi, bye etc.
        npcHandler:addModule(FocusModule:new())