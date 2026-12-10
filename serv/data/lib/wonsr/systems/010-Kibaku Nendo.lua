local spider = createCombatObject()
setCombatParam(spider, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)
setCombatParam(spider, COMBAT_PARAM_EFFECT, 214)
setCombatParam(spider, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(spider, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(spider, COMBAT_FORMULA_LEVELMAGIC, 0, -3000, 0, -5000)

local owl = createCombatObject()
setCombatParam(owl, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)
setCombatParam(owl, COMBAT_PARAM_EFFECT, 214)
setCombatParam(owl, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(owl, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(owl, COMBAT_FORMULA_LEVELMAGIC, 0, -5000, 0, -8000)

local bird = createCombatObject()
setCombatParam(bird, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)
setCombatParam(bird, COMBAT_PARAM_EFFECT, 214)
setCombatParam(bird, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(bird, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(bird, COMBAT_FORMULA_LEVELMAGIC, 0, -8000, 0, -15000)

local areaSpider = createCombatArea({
        {1, 1, 1},
        {1, 3, 1},
        {1, 1, 1}})
local areaOwl = createCombatArea({
        {0, 0, 1, 0, 0},
        {0, 1, 1, 1, 0},
        {1, 1, 3, 1, 1},
        {0, 1, 1, 1, 0}})
local areaBird = createCombatArea({
        {1, 1, 1, 1, 1},
        {1, 1, 1, 1, 1},
        {1, 1, 3, 1, 1},
        {1, 1, 1, 1, 1},
        {1, 1, 1, 1, 1}})
		
setCombatArea(spider, areaSpider)
setCombatArea(owl, areaOwl)
setCombatArea(bird, areaBird)

local config = {
["Spider"] = {
	limit = 3,
	combat = spider,
},
["Owl"] = {
	limit = 2,
	combat = owl,
},
["Bird"] = {
	combat = bird,
	limit = 1,
},
}

function summonKibakuNendo(cid, name)
local c_Pos = getPlayerPosition(cid)
if canSummonMonsterName(cid, name, config[name].limit) > 0 then -- no summons
local summon = doCreateMonster("explosive"..name, c_Pos)
if summon then
doConvinceCreature(cid, summon)
setPlayerStorageValue(summon, "owner", cid)
setPlayerStorageValue(summon, "name", name)
end
doSendMagicEffect(c_Pos, 111)
else
doPlayerSendCancel(cid, name.." limit exceeded.")
return false
end
return true
end



function blowSummon(uid)
local name = getCreatureName(uid)
if isCreature(uid) and config[name] then
local var = positionToVariant(getCreaturePosition(uid))
doRemoveCreature(uid)
return {combat = config[name].combat, var = var}
end
return false
end

function blowSummons(cid)
for _, summon in pairs (getCreatureSummons(cid)) do
    local parameters = blowSummon(summon) 
    if parameters then
	doCombat(cid, parameters.combat, parameters.var)
	end
end
end