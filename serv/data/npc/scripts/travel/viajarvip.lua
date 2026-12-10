local keywordHandler = KeywordHandler:new()
local npcHandler = NpcHandler:new(keywordHandler)
NpcSystem.parseParameters(npcHandler)

function onCreatureAppear(cid)				npcHandler:onCreatureAppear(cid) end
function onCreatureDisappear(cid) 			npcHandler:onCreatureDisappear(cid) end
function onCreatureSay(cid, type, msg) 	npcHandler:onCreatureSay(cid, type, msg) end
function onThink() 						npcHandler:onThink() end

local travelNode = keywordHandler:addKeyword({'konohagakure'}, StdModule.travel, {npcHandler = npcHandler, premium = true, level = 1, cost = 0, destination = {x = 2027, y = 2008, z = 7} })
local travelNode = keywordHandler:addKeyword({'sunagakure'}, StdModule.travel, {npcHandler = npcHandler, premium = true, level = 150, cost = 0, destination = {x = 1393, y = 2104, z = 7} })
local travelNode = keywordHandler:addKeyword({'kirigakure'},StdModule.travel, {npcHandler = npcHandler, premium = true, level = 300, cost = 0, destination = {x = 2215, y = 2438, z = 7} })
local travelNode = keywordHandler:addKeyword({'amegakure'}, StdModule.travel, {npcHandler = npcHandler, premium = true, level = 225, cost = 0, destination = {x= 1572, y=2144, z= 7} })
local travelNode = keywordHandler:addKeyword({'getsugakure'}, StdModule.travel, {npcHandler = npcHandler, premium = true, level = 1, cost = 0, destination = {x = 3144, y = 1796, z = 7} })
local travelNode = keywordHandler:addKeyword({'yu no kuni'}, StdModule.travel, {npcHandler = npcHandler, premium = true, level = 200, cost = 0, destination = {x = 2539, y = 1759, z = 7} })
local travelNode = keywordHandler:addKeyword({'kumogakure'}, StdModule.travel, {npcHandler = npcHandler, premium = true, level = 300, cost = 0, destination = {x = 2662, y = 1555, z = 7} })
local travelNode = keywordHandler:addKeyword({'iwagakure'}, StdModule.travel, {npcHandler = npcHandler, premium = true, level = 200, cost = 0, destination = {x = 970, y = 1599, z = 7} })
local travelNode = keywordHandler:addKeyword({'tetsugakure'}, StdModule.travel, {npcHandler = npcHandler, premium = true, level = 200, cost = 0, destination = {x = 3430, y = 1122, z = 5} })



        keywordHandler:addKeyword({'viajar'}, StdModule.say, {npcHandler = npcHandler, onlyFocus = true, text = 'Irei te acompanhar ate {KonohaGakure}, {SunaGakure}, {KiriGakure}, {AmeGakure}, {KumoGakure}, {IwaGakure} e para nossas cidade exclusiva {GetsuGakure} [VIP] {TetsuGakure} [VIP].'})
        -- Makes sure the npc reacts when you say hi, bye etc.
        npcHandler:addModule(FocusModule:new())