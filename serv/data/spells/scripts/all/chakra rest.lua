local combat = createCombatObject() 
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_MANADRAIN) 
setCombatParam(combat, COMBAT_PARAM_EFFECT, 5) 
setCombatParam(combat, COMBAT_PARAM_TARGETCASTERORTOPMOST, 1) 
setCombatParam(combat, COMBAT_PARAM_AGGRESSIVE, 0) 
setCombatParam(combat, COMBAT_PARAM_DISPEL, CONDITION_PARALYZE) 
--setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, 0.6, -20, 1.0, 0) 

function onGetFormulaValues(cid, level, maglevel) 
    min = (level * 2 + maglevel * 3) * 7.2 - 25 
    max = (level * 2 + maglevel * 3) * 7.5 
     
    if min < 1050 then 
        min = 1050 
    end 

    return min, max 
end 

setCombatCallback(combat, CALLBACK_PARAM_LEVELMAGICVALUE, "onGetFormulaValues") 

	local area = {
        {1, 1, 1}, 
        {1, 2, 1},
        {1, 1, 1}, 
    }
	
local function isAreaTrainer(cid)
    for _, pos in pairs(getPosfromArea(cid, area)) do
    local creature = getTopCreature(pos).uid
	    if isMonster(creature) and getCreatureName(creature) == "Trainer" then
	    return true
	    end
    end
return false
end

function onCastSpell(cid, var) 
if not isAreaTrainer(cid) then doPlayerSendCancel(cid,"Somente em area de trainer") return false end
return doCombat(cid, combat, var)
end  