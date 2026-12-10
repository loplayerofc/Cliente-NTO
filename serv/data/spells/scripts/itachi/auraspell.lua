local AURASYSTEM_STORAGE2 = 200001 -- STORAGE DE CONTROLE
local AURASYSTEM_AURA_DELAY = 0.1


local AURASYSTEM_CONFIG = {
        DURATION = 40, -- O tempo de duração da aura
        DELAY = 0.1, -- O delay, quanto menor, mais rápida a aura será.
        DAMAGE = {-3100, -3800} -- O dano da aura
}

local AURASYSTEM_DIRECTIONS = {
        [NORTH] = {
                {0, 0}, {1, 0}, {1, 1}, {1, 2}, {0, 2}, {-1, 2}, {-1, 1}, {-1, 0}
        },
        [EAST] = {
                {0, 0}, {0, 1}, {-1, 1}, {-2, 1}, {-2, 0}, {-2, -1}, {-1, -1}, {0, -1}
        },
        [SOUTH] = {
                {0, 0}, {-1, 0}, {-1, -1}, {-1, -2}, {0, -2}, {1, -2}, {1, -1}, {1, 0}
        },
        [WEST] = {
                {0, 0}, {0, -1}, {1, -1}, {2, -1}, {2, 0}, {2, 1}, {1, 1}, {0, 1}
        }
}

local AURASYSTEM_COUNT = 1

function doPlayerCastAura(cid, position)
        local PLAYER_LOOKDIRECTION = getCreatureLookDirection(cid)
        local tmp = AURASYSTEM_DIRECTIONS[PLAYER_LOOKDIRECTION][AURASYSTEM_COUNT]
        local position = getPositionByDirection(getThingPosition(cid), PLAYER_LOOKDIRECTION, 1)

        position.x = position.x + tmp[1]
        position.y = position.y + tmp[2]
        doAreaCombatHealth(cid, COMBAT_ENTONDAMAGE, position, 0, AURASYSTEM_CONFIG.DAMAGE[1], AURASYSTEM_CONFIG.DAMAGE[2], 272)

        if getCreatureStorage(cid, AURASYSTEM_STORAGE2) > os.time() then
                addEvent(doPlayerCastAura, AURASYSTEM_CONFIG.DELAY * 1000, cid)
        end

        AURASYSTEM_COUNT = AURASYSTEM_COUNT + 1
        if AURASYSTEM_COUNT > #AURASYSTEM_DIRECTIONS[PLAYER_LOOKDIRECTION] then
                AURASYSTEM_COUNT = 1
        end
    return true
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
doCreatureSetStorage(cid, AURASYSTEM_STORAGE2, os.time() + AURASYSTEM_CONFIG.DURATION)
return doPlayerCastAura(cid)
end