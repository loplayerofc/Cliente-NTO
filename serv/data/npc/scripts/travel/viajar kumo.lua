local keywordHandler = KeywordHandler:new()
local npcHandler = NpcHandler:new(keywordHandler)
NpcSystem.parseParameters(npcHandler)

function onCreatureAppear(cid)				npcHandler:onCreatureAppear(cid) end
function onCreatureDisappear(cid) 			npcHandler:onCreatureDisappear(cid) end
function onCreatureSay(cid, type, msg) 	npcHandler:onCreatureSay(cid, type, msg) end
function onThink() 						npcHandler:onThink() end

local travelNode = keywordHandler:addKeyword({'kumogakure'}, StdModule.travel, {npcHandler = npcHandler, premium = false, level = 300, cost = 500000, destination = {x = 2662, y = 1555, z = 7} })

        keywordHandler:addKeyword({'viagem'}, StdModule.say, {npcHandler = npcHandler, onlyFocus = true, text = 'Então vamos la, levo para {Kumogakure} por [50 Jp Ienes].'})
        -- Makes sure the npc reacts when you say hi, bye etc.
        npcHandler:addModule(FocusModule:new())