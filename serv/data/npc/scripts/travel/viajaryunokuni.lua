local keywordHandler = KeywordHandler:new()
local npcHandler = NpcHandler:new(keywordHandler)
NpcSystem.parseParameters(npcHandler)

function onCreatureAppear(cid)				npcHandler:onCreatureAppear(cid) end
function onCreatureDisappear(cid) 			npcHandler:onCreatureDisappear(cid) end
function onCreatureSay(cid, type, msg) 	npcHandler:onCreatureSay(cid, type, msg) end
function onThink() 						npcHandler:onThink() end

local travelNode = keywordHandler:addKeyword({'cidade'}, StdModule.travel, {npcHandler = npcHandler, premium = false, level = 200, cost = 0, destination = {x = 2539, y = 1759, z = 7} })

        keywordHandler:addKeyword({'yu no kuni'}, StdModule.say, {npcHandler = npcHandler, onlyFocus = true, text = 'Nossa {cidade} possui otimas fontes termais, não cobramos a viagem porem para se deliciar em nossas fontes deve pagar uma taxa de 15 Jp Ienes, garanto que ira adorar nossas fontes!'})
	 -- Makes sure the npc reacts when you say hi, bye etc.
        npcHandler:addModule(FocusModule:new())