local keywordHandler = KeywordHandler:new()
local npcHandler = NpcHandler:new(keywordHandler)
NpcSystem.parseParameters(npcHandler)

function onCreatureAppear(cid)				npcHandler:onCreatureAppear(cid) end
function onCreatureDisappear(cid) 			npcHandler:onCreatureDisappear(cid) end
function onCreatureSay(cid, type, msg) 	npcHandler:onCreatureSay(cid, type, msg) end
function onThink() 						npcHandler:onThink() end

local travelNode = keywordHandler:addKeyword({'west desert'}, StdModule.travel, {npcHandler = npcHandler, premium = false, level = 175, cost = 20000, destination = {x = 2781, y = 2157, z = 7} })
local travelNode = keywordHandler:addKeyword({'south island'}, StdModule.travel, {npcHandler = npcHandler, premium = false, level = 150, cost = 70000, destination = {x = 1708, y = 2301, z = 7} })
local travelNode = keywordHandler:addKeyword({'south florest'}, StdModule.travel, {npcHandler = npcHandler, premium = false, level = 100, cost = 20000, destination = {x= 2063, y=2327, z= 7} })
local travelNode = keywordHandler:addKeyword({'west florest'}, StdModule.travel, {npcHandler = npcHandler, premium = false, level = 225, cost = 150000, destination = {x = 2787, y = 2415, z = 7} })


        keywordHandler:addKeyword({'aventurar'}, StdModule.say, {npcHandler = npcHandler, onlyFocus = true, text = 'Então vamos la, posso leva-lo para {west desert} por [2 Jp Ienes], {South Island} por [7 Jp Ienes], {South Florest} por [2 Jp Ienes] e para {West Florest} por [15 Jp Ienes], vamos la?'})
        -- Makes sure the npc reacts when you say hi, bye etc.
        npcHandler:addModule(FocusModule:new())