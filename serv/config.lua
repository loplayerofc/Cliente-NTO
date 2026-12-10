-- Account manager
	accountManager = false
	namelockManager = true
	newPlayerChooseVoc = false
	newPlayerSpawnPosX = 1
	newPlayerSpawnPosY = 1
	newPlayerSpawnPosZ = 7
	newPlayerTownId = 1
	newPlayerLevel = 8
	newPlayerMagicLevel = 0
	generateAccountNumber = false
	generateAccountSalt = false
	enableCast = true
	
	-- Combat settings
stairhopDelay = 1000

-- Item Usage
timeBetweenActions = 200
timeBetweenExActions = 0
timeBetweenCustomActions = 500


-- Blessings
		blessings = true
		blessingOnlyPremium = false
		blessingReductionBase = 30
		blessingReductionDecrement = 5
		eachBlessReduction = 8
			useFairfightReduction = false
			fairFightTimeRange = 30
			pvpBlessingThreshold = 50

-- Limits on frags / Time
fragsLimit = 24 * 60 * 60
fragsSecondLimit = 1 * 24 * 60 * 60
fragsThirdLimit = 1 * 24 * 60 * 60

-- Red Skull Config
fragsToRedSkull = 25
fragsSecondToRedSkull = 99999
fragsThirdToRedSkull = 99999
redSkullLength = 1 * 24 * 60 * 60

-- Party System
experienceShareRadiusX = 90
experienceShareRadiusY = 90
experienceShareRadiusZ = 1
experienceShareLevelDifference = 3 / 4
extraPartyExperienceLimit = 20
extraPartyExperiencePercent = 15
experienceShareActivity = 5 * 60 * 1000

-- Stamina---------------------------------------------------------------------------------------
    staminaSystem = true
	rateStaminaLoss = 1
	rateStaminaGain = 5
	rateStaminaThresholdGain = 10
	staminaRatingLimitTop = 35 * 60
	staminaRatingLimitBottom = 14 * 60
	staminaLootLimit = 14 * 60
	rateStaminaAboveNormal = 1.5
	rateStaminaUnderNormal = 1.0
	staminaThresholdOnlyPremium = false
---------------------------------------------------------------------------------------------------

-- Black Skull Config
fragsToBlackSkull = 35
fragsSecondToBlackSkull = 99999
fragsThirdToBlackSkull = 99999
blackSkulledDeathHealth = 40
blackSkulledDeathMana = 0
blackSkullLength = 3 * 24 * 60 * 60
useBlackSkull = true

-- Banishment Config
	-- killsBanLength works only if useBlackSkull option is disabled.
notationsToBan = 4
warningsToFinalBan = 5
warningsToDeletion = 6
banLength = 2 * 24 * 60 * 60
killsBanLength = 7 * 24 * 60 * 60
finalBanLength = 30 * 24 * 60 * 60
ipBanLength = 365 * 24 * 60 * 60
fragsToBanishment = 25
fragsSecondToBanishment = 70
fragsThirdToBanishment = 99

-- Battle
	-- NOTE: showHealth/ManaChangeForMonsters inherites from showHealth/ManaChange.
	protectionLevel = 275
	pvpTileIgnoreLevelAndVocationProtection = true
	hotkeyAimbotEnabled = true
	pzLocked = 60 * 1000
	huntingDuration = 20 * 1000
	criticalHitMultiplier = 1
	displayCriticalHitNotify = true
	removeWeaponAmmunition = true
	removeWeaponCharges = true
	removeRuneCharges = true
	whiteSkullTime = 10 * 60 * 1000
	useFragHandler = true
	noDamageToSameLookfeet = false
	showHealthChange = true
	showManaChange = true
	showHealthChangeForMonsters = true
	showManaChangeForMonsters = true
	fieldOwnershipDuration = 5 * 1000
	stopAttackingAtExit = true
	loginProtectionPeriod = 5 * 1000
	deathLostPercent = 10
	deathContainerId = 1987
	gainExperienceColor = 215
	addManaSpentInPvPZone = true
	recoverManaAfterDeathInPvPZone = true
	squareColor = 0
	broadcastBanishments = true
	maxViolationCommentSize = 60
	violationNameReportActionType = 2
	removeChargesFromRunes = true
	removeChargesFromPotions = true
	timeToDecreaseFrags = 24 * 60 * 60 * 1000
	stairJumpExhaustion = 1 * 1000
	-- experienceByKillingPlayers = false
	-- rateExperienceFromPlayers = 1
	-- expFromPlayersLevelRange = 200
	skipItemsVersionCheck = true
	pushCreatureDelay = 1 * 500
	ingameGuildManagement = false
	elfProtectionTarget = true
	advancedFragList = false
    noDamageToGuildMates = false
			-- if true then no damage, if false then damage
	noDamageToPartyMembers = false
			-- if true then no damage, if false then damage
	playerFollowExhaust = 2000
			
			
			
-- Connection Config
-- NOTE: maxPlayers set to 0 means no limit
worldId = 0
ip = ""
worldType = "open" -- NOTE: valid values for worldType are: "pvp", "no-pvp" and "pvp-enforced"
bindOnlyGlobalAddress = false
loginPort = 7171
gamePort = "7172"
statusPort = 7171
loginOnlyWithLoginServer = false
maxPlayers = 550
onePlayerOnlinePerAccount = false
allowClones = false
statusTimeout = 5 * 1000
replaceKickOnLogin = true
packetsPerSecond = 500

-- Messages
displayGamemastersWithOnlineCommand = false
serverName = "Wonsr"
motd = "Bem vindo ao Shinobi Online!"
loginMessage = "Bem-vindo ao WO-Naruto-Shinobi-Returns Online!"


-- Version Manual
clientVersionMin = 860
clientVersionMax = 860
clientVersionStr = "Only clients with protocol 8.60 allowed!"

-- Deaths
-- NOTE: Leave deathLosePercent as -1 if you want to use the default
-- death penalty formula. For the old formula, set it to 10. For
-- no skill/experience loss, set it to 0.
deathLosePercent = -1


-- Item Usage
timeBetweenActions = 100
timeBetweenExActions = 1000

-- Map
-- NOTE: set mapName WITHOUT .otbm at the end
mapName = "nowo.otbm"
mapAuthor = "Jeff"

-- MySQL
sqlType = "mysql"
sqlHost = "localhost"
sqlPort = 3306
sqlUser = "root"
sqlPass = ""
sqlDatabase ="wonsr"
sqlFile = "otxserver.s3db"
sqlKeepAlive = 0
mysqlReadTimeout = 10
mysqlWriteTimeout = 10
mysqlReconnectionAttempts = 3
encryptionType = "sha1"
	
-- Misc.
freePremium = false
kickIdlePlayerAfterMinutes = 10
maxMessageBuffer = 5
emoteSpells = true
classicEquipmentSlots = false
allowWalkthrough = true
classicAttackSpeed = false
exhaustionNPC = true
exhaustionInSecondsNPC = 0.5

-- Outfits
	allowChangeOutfit = true
	allowChangeColors = true
	allowChangeAddons = true
	disableOutfitsForPrivilegedPlayers = false
	addonsOnlyPremium = true

-- Rates
-- NOTE: rateExp is not used if you have enabled stages in data/XML/stages.xml
experienceStages = true
rateExp = 1.0
rateSkill = 4.0
rateLoot = 1.0
rateMagic = 1.0
rateSpawn = 1.0

formulaLevel = 3.0
formulaMagic = 0.4

-- Monster rates
rateMonsterHealth = 1.0
rateMonsterAttack = 0.8
rateMonsterDefense = 1.7

-- Monsters
deSpawnRange = 2
deSpawnRadius = 50

-- Scripts
warnUnsafeScripts = true
convertUnsafeScripts = true

-- Startup
-- NOTE: defaultPriority only works on Windows and sets process
-- priority, valid values are: "normal", "above-normal", "high"
defaultPriority = "high"
startupDatabaseOptimization = true

-- Global save
	globalSaveEnabled = false
	globalSaveHour = 5
	globalSaveMinute = 0
	shutdownAtGlobalSave = false
	cleanMapAtGlobalSave = false
	closeInstanceOnShutdown = false
	
-- Houses
	buyableAndSellableHouses = true
	houseNeedPremium = false
	bedsRequirePremium = false
	levelToBuyHouse = 200
	housesPerAccount = 2
	houseRentAsPrice = true
	housePriceAsRent = true
	housePriceEachSquare = 45000
	houseRentPeriod = "monthly"
	houseCleanOld = 0
	guildHalls = true
	houseSkipInitialRent = true
	houseProtection = true

-- Limits
	idleWarningTime = 14 * 60 * 1000
	idleKickTime = 15 * 60 * 1000
	reportsExpirationAfterReads = 1
	playerQueryDeepness = 2
	tileLimit = 5
	protectionTileLimit = 5
	houseTileLimit = 10
-- Status server information
ownerName = "Projeto Shinobi"
ownerEmail = "wonsr2019@gmail.com"
url = "www.wonsr.com"
location = "Brazil"


--Logs
dataDirectory = "data/"
logsDirectory = "data/logs/"

logPlayersStatements = false
allowBlockSpawn = false
teleportAllSummons = true
---- By Jeanferson
AutoLoot_BlockIDs = "" -- adicione ids separado por ; ex: "1111;2222;3333"
AutoLoot_MoneyIDs = "2148;2152;2160;18149" -- adicione os ids dos itens moeda, caso seja os 3 normais pode retirar essa linha
AutoLoot_MaxItem = 5 --  quantidade de itens maximo na lista
rareSystem = true
rateLootRare = 1.0  
rateBonusPremium = 0
