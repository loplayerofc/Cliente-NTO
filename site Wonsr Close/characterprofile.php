<?php require_once 'engine/init.php'; include 'layout/overall/header.php';

if ($config['log_ip']) {
	znote_visitor_insert_detailed_data(4);
}

if (isset($_GET['name']) === true && empty($_GET['name']) === false) {
	$name = getValue($_GET['name']);
	$user_id = user_character_exist($name);
	
	if ($user_id !== false) {
		$loadOutfits = $config['show_outfits']['characterprofile'];

		if ($config['ServerEngine'] == 'TFS_10') {
			if (!$loadOutfits) {
				$profile_data = user_character_data($user_id,'elo_points', 'account_id', 'name', 'level', 'group_id', 'vocation', 'health', 'healthmax', 'experience', 'mana', 'manamax', 'sex', 'lastlogin');
			} else { // Load outfits
				$profile_data = user_character_data($user_id, 'account_id', 'name', 'level', 'group_id', 'vocation', 'health', 'healthmax', 'experience', 'mana', 'manamax', 'sex', 'lastlogin', 'lookbody', 'lookfeet', 'lookhead', 'looklegs', 'looktype', 'lookaddons');
			}
			$profile_data['online'] = user_is_online_10($user_id);
			
			if ($config['Ach']) {
				$user_id = (int) $user_id;
				$achievementPoints = mysql_select_single("SELECT SUM(`value`) AS `sum` FROM `player_storage` WHERE `key` LIKE '30___' AND `player_id`={$user_id} LIMIT 1");
			}
		} else { // TFS 0.2, 0.3
			if (!$loadOutfits) {
				$profile_data = user_character_data($user_id, 'elo_points','graduation', 'trading', 'name', 'account_id', 'level', 'group_id', 'vocation', 'health', 'healthmax', 'experience', 'mana', 'manamax', 'lastlogin', 'online', 'sex');
			} else { // Load outfits
				if ($config['ServerEngine'] !== 'OTHIRE')
					$profile_data = user_character_data($user_id,'elo_points','graduation', 'trading', 'name', 'account_id', 'level', 'group_id', 'vocation', 'health', 'healthmax', 'experience', 'mana', 'manamax', 'lastlogin', 'online', 'sex', 'lookbody', 'lookfeet', 'lookhead', 'looklegs', 'looktype', 'lookaddons');
				else
					$profile_data = user_character_data($user_id,'elo_points','graduation', 'trading', 'name', 'account_id', 'level', 'group_id', 'vocation', 'health', 'healthmax', 'experience', 'mana', 'manamax', 'lastlogin', 'online', 'sex', 'lookbody', 'lookfeet', 'lookhead', 'looklegs', 'looktype');
			}
		}
		
		$profile_znote_data = user_znote_character_data($user_id, 'created', 'hide_char', 'comment');
		$guild_exist = false;
		if (get_character_guild_rank($user_id) > 0) {
			$guild_exist = true;
			$guild = get_player_guild_data($user_id);
			$guild_name = get_guild_name($guild['guild_id']);
		}

		?>
		<!-- PROFILE MARKUP HERE-->
		<table id="characterProfileTable" class="padraotabela tableDetail">
		<div id="title"><div class="name">Perfil do jogador: <span style="color:#00b142;"><?php echo $profile_data['name']; ?></span></div></div>
		<?php
		if ($profile_data['trading'] == 1) 
		{
		?>
			<li>
			<div id="title"><div class="name"> <img src="publicimages/sistemas/dinheiro.png" style="height: 26; width: 30;"> <span style="color:red;"><?php echo 'Este personagem está a venda';?></span><img src="publicimages/sistemas/dinheiro.png" style="height: 26; width: 30;"></div></div>
			
</li>
	<?php	
		}
?>
		<div id="visual-info-personagens" style="text-align: center;"></div>
		<tbody>
			<thead>
				<tr class="yellow">
					<th style="text-align: center;">
						<?php if ($loadOutfits): ?>
							<div class="outfit">
								<img src="<?php echo $config['show_outfits']['imageGradServer']; ?>/<?php echo $profile_data['graduation']?>.png" style="maxheight: 125; maxwidth: 140;"></br>
								<img src="<?php echo $config['images']['vocationG']; ?>/<?php echo $profile_data['vocation']?>.png" style="height: 96; width: 96;">
							</div>
						<?php endif; 
						$flags = $config['country_flags'];
						if ($flags['enabled'] && $flags['characterprofile']) { 
							$account_data = user_znote_account_data($profile_data['account_id'], 'flag');
							if (strlen($account_data['flag']) > 0):
								?><!-- Player country data -->
								<div class="flag">
									<img src="<?php echo $flags['server'] . '/' . $account_data['flag']; ?>.png">
								</div>
								<?php
							endif;
						}
						?>
					</th>
					<th>
						<h1><?php echo $profile_data['name']; ?></h1>
					</th>
				</tr>
			</thead>
				<!-- Player Position -->
				<?php if ($profile_data['group_id'] > 1): ?>
				<tr>
					<td width="20%" bgcolor="#D4C0A1"style="text-align:center;">Cargo:</td>
						<td><?php echo group_id_to_name($profile_data['group_id']); ?></td>
					</tr>
				<?php endif; ?>
				<!-- Player level -->
				<tr>
					<td width="20%" bgcolor="#D4C0A1"style="text-align:center;">Nível:</td>
					<td><?php echo $profile_data['level']; ?></td>
				</tr>
				<!-- Player vocation -->
				<tr>
					<td width="20%" bgcolor="#D4C0A1"style="text-align:center;">Personagem:</td>
					<td><?php echo vocation_id_to_name($profile_data['vocation']); ?></td>
				</tr>
				<!-- Player Elo Points -->
				<tr>
					<td width="20%" bgcolor="#D4C0A1"style="text-align:center;">Elo Points:</td>
					<td><?php echo $profile_data['elo_points']; ?></td>
				</tr>
				<!-- Player guild -->
				<?php if ($guild_exist): ?>
					<tr>
						<td width="20%" bgcolor="#D4C0A1"style="text-align:center;">Guilda:</td>
						<td><b><?php echo $guild['rank_name']; ?> </b> da <a href="guilds.php?name=<?php echo $guild_name; ?>"><?php echo $guild_name; ?></a></td>
					</tr>
				<?php endif; ?>
				<!-- Player last login -->
				<tr>
					<td width="20%" bgcolor="#D4C0A1"style="text-align:center;">Último Login:</td>
					<td><?php echo ($profile_data['lastlogin'] != 0) ? getClock($profile_data['lastlogin'], true, true) : 'Never.'; ?></td>
				</tr>
				<!-- Achievement start -->
				<?php if ($config['Ach'] && (int)$achievementPoints['sum'] > 0): ?>
					<tr>
						<td width="20%" bgcolor="#D4C0A1"style="text-align:center;">Pontos de conquista:</td>
						<td><?php echo (int)$achievementPoints['sum']; ?></td>
					</tr>
				<?php endif; ?>
				<!-- Display house start -->
				<?php
				if ($config['ServerEngine'] !== 'TFS_02') {
					// Compatibility fix
					$column_town_id = array(
						'OTHIRE' => 'townid',
						'TFS_03' => 'town'
						// Default: town_id
					);
					$column_town_id = (isset($column_town_id[$config['ServerEngine']])) 
					? $column_town_id[$config['ServerEngine']] 
					: 'town_id';

					$houses = mysql_select_multi("
						SELECT `id`, `owner`, `name`, `{$column_town_id}` AS `town_id` 
						FROM `houses` 
						WHERE `owner` = {$user_id};
					");
					
					if ($houses !== false) {
						foreach ($houses as $h): ?>
							<tr>
								<td width="20%" bgcolor="#D4C0A1"style="text-align:center;">Casa:</td>
								<td><?php echo $h['name'] . ', ' . $config['towns'][$h['town_id']]; ?></td>
							</tr>
						<?php endforeach;
					}
				}
				?>
				<!-- Display player status -->
				<tr class="status_<?php echo ($profile_data['online']) ? 'online' : 'offline'; ?>">
					<td width="20%" bgcolor="#D4C0A1"style="text-align:center;">Situação:</td>
					<td><?php echo ($profile_data['online']) ? 'online' : 'offline'; ?></td>
				</tr>
				<!-- Player created -->
				<tr>
					<td width="20%" bgcolor="#D4C0A1"style="text-align:center;">Criada em:</td>
					<td><?php echo getClock($profile_znote_data['created'], true); ?></td>
				</tr>
			<?php
/*/
/   Znote AAC 1.4+ detailed character info (HP, MP, lvL, Exp, skills)
/   HTML code based on code from Gesior
/*/
$tableWidth = 540;
if ($config['TFSVersion'] != 'TFS_10') {
    $playerData = mysql_select_multi("SELECT `value` FROM `player_skills` WHERE `player_id`='$user_id' LIMIT 7;");
    $playerData['fist'] = $playerData[0]['value']; unset($playerData[0]);
    $playerData['club'] = $playerData[1]['value']; unset($playerData[1]);
    $playerData['sword'] = $playerData[2]['value']; unset($playerData[2]);
    $playerData['axe'] = $playerData[3]['value']; unset($playerData[3]);
    $playerData['dist'] = $playerData[4]['value']; unset($playerData[4]);
    $playerData['shield'] = $playerData[5]['value']; unset($playerData[5]);
    $playerData['fish'] = $playerData[6]['value']; unset($playerData[6]);

    $player = mysql_select_single("SELECT `health`, `healthmax`, `mana`, `manamax`, `experience`, `maglevel`, `level` FROM `players` WHERE `id`='$user_id' LIMIT 1;");
    $playerData['magic'] = $player['maglevel'];
    $playerData['exp'] = array(
        'now' => $player['experience'],
        'next' => (int)(level_to_experience($player['level']+1) - $player['experience']),
        'percent' => (int)(($player['experience'] - level_to_experience($player['level'])) / (level_to_experience($player['level']+1) - $player['experience']) * 100)
    );
    $playerData['health'] = array(
        'now' => $player['health'],
        'max' => $player['healthmax'],
        'percent' => (int)($player['health'] / $player['healthmax'] * 100),
    );
    $playerData['mana'] = array(
        'now' => $player['mana'],
        'max' => $player['manamax'],
        'percent' => (int)($player['mana'] / $player['manamax'] * 100),
    );
} else {
    $player = mysql_select_single("SELECT `health`, `healthmax`, `mana`, `manamax`, `experience`, `skill_fist`, `skill_club`, `skill_sword`, `skill_axe`, `skill_dist`, `skill_shielding`, `skill_fishing`, `maglevel`, `level` FROM `players` WHERE `id`='$user_id' LIMIT 1;");
    $playerData = array(
        'fist' => $player['skill_fist'],
        'club' => $player['skill_club'],
        'sword' => $player['skill_sword'],
        'axe' => $player['skill_axe'],
        'dist' => $player['skill_dist'],
        'shield' => $player['skill_shielding'],
        'fish' => $player['skill_fishing'],
        'magic' => $player['maglevel'],
        'exp' => array(
            'now' => $player['experience'],
            'next' => (int)(level_to_experience($player['level']+1) - $player['experience']),
            'percent' => (int)(($player['experience'] - level_to_experience($player['level'])) / (level_to_experience($player['level']+1) - $player['experience']) * 100)
        ),
        'health' => array(
            'now' => $player['health'],
            'max' => $player['healthmax'],
            'percent' => (int)($player['health'] / $player['healthmax'] * 100),
        ),
        'mana' => array(
            'now' => $player['mana'],
            'max' => $player['manamax'],
            'percent' => (int)($player['mana'] / $player['manamax'] * 100),
        )
    );
}
// Incase they have more health/mana than they should due to equipment bonus etc
if ($playerData['exp']['percent'] > 100) $playerData['exp']['percent'] = 100;
if ($playerData['health']['percent'] > 100) $playerData['health']['percent'] = 100;
if ($playerData['mana']['percent'] > 100) $playerData['mana']['percent'] = 100;
//data_dump($playerData, false, "Player Data");
?>

<!-- PLAYER INFO TABLE -->
    <tr>
        <td width="20%" bgcolor="#D4C0A1"style="text-align:center;">
            <b>Vida:</b>
        </td>
        <td bgcolor="#F1E0C6" align="left">
            <?php echo $playerData['health']['now'].'/'.$playerData['health']['max']; ?>
            <div style="width: 50%; height: 3px; border: 1px solid #000;">
                <div style="background: red; width: <?php echo $playerData['health']['percent']; ?>%; height: 3px;">
                </div>
            </div>
        </td>
    </tr>
    <tr>
        <td width="20%" bgcolor="#D4C0A1"style="text-align:center;">
            <b>Chakra:</b>
        </td>
        <td bgcolor="#D4C0A1" align="left">
            <?php echo $playerData['mana']['now'].'/'.$playerData['mana']['max']; ?>
            <div style="width: 50%; height: 3px; border: 1px solid #000;">
                <div style="background: blue; width: <?php echo $playerData['mana']['percent']; ?>%; height: 3px;">
                </div>
            </div>
        </td>
    </tr>
    <tr>
        <td width="20%" bgcolor="#D4C0A1"style="text-align:center;">
            <b>Experiência:</b>
        </td>
        <td bgcolor="#D4C0A1" align="left">
            <?php echo number_format($playerData['exp']['now'], 0, "", " "); ?> Experiência.
        </td>
    </tr>
    <tr>
        <td width="20%" bgcolor="#D4C0A1"style="text-align:center;">
            <b>Próximo level:</b>
        </td>
        <td width="20%" bgcolor="#D4C0A1">
            Precisa de <b><?php echo number_format($playerData['exp']['next'], 0, "", " "); ?> de experiência (<?php echo 100-$playerData['exp']['percent']; ?>%)</b> para o nível <b><?php echo $player['level']+1; ?></b>.
            <div title="99.320604545 %" style="width: 50%; height: 3px; border: 1px solid #000;">
                <div style="background: red; width: <?php echo $playerData['exp']['percent']; ?>%; height: 3px;"></div>
            </div>
        </td>
    </tr>
	<!-- PLAYER SKILLS TABLE -->
    <tr>
	<td width="20%" bgcolor="#D4C0A1"style="text-align:center;"><b>Habilidades:</b></td>
	<td>
	<table width="80%" cellpadding="2" cellspacing="1" style="border: 0px solid #000;"> 
	<tbody>
	<tr>
	    <td><img src="http://wonsr.com.br/publicimages/skills/4.png" alt="Ninjutsu" title="Ninjutsu"></td>
	    <td><img src="http://wonsr.com.br/publicimages/skills/5.png" alt="Taijutsu" title="Taijutsu"></td>
        <td><img src="http://wonsr.com.br/publicimages/skills/3.png" alt="Glove Taijutsu" title="Glove Taijutsu"></td>
        <td><img src="http://wonsr.com.br/publicimages/skills/2.png" alt="Dist Taijutsu" title="Dist Taijutsu"></td>
        <td><img src="http://wonsr.com.br/publicimages/skills/1.png" alt="Sword Taijutsu" title="Sword Taijutsu"></td>
		<td><img src="http://wonsr.com.br/publicimages/skills/6.png" alt="Shield" title="Shield"></td>
	</tr>
	<tr>
	    <td bgcolor="#D4C0A1" align="left">
            <?php echo $playerData['magic']; ?>
        </td>
	    <td bgcolor="#D4C0A1" align="left">
            <?php echo $playerData['fist']; ?>
        </td>
        <td bgcolor="#D4C0A1" align="left">
            <?php echo $playerData['club']; ?>
        </td>
        <td bgcolor="#D4C0A1" align="left">
            <?php echo $playerData['dist']; ?>
        </td>
		<td bgcolor="#D4C0A1" align="left">
            <?php echo $playerData['sword']; ?>
        </td>
		<td bgcolor="#D4C0A1" align="left">
            <?php echo $playerData['shield']; ?>
        </td>
	</tr>
	</tbody>
	</table>
	</td>
	</tr>
	<!-- END detailed character info -->
	<?php
/*/
/   Player character profile EQ shower
/   Based on code from CorneX
/   Written to Znote AAC by Znote.
/   Should work on all TFS versions.
/   Znote AAC 1.4+
/*/

// Item image server
$imageServer = $config['shop']['imageServer'];
$imageType = $config['shop']['imageType'];
if (count($imageType) < 3) $imageType = 'gif';
// Fetch player equipped data
$PEQD = mysql_select_multi("SELECT `player_id`, `pid`, `itemtype`, `count` FROM `player_items` WHERE `player_id`='$user_id' AND `pid`<'11'");
// If player have equipped items
if ($PEQD !== true) {
    // PEQD = Player EQ Data
    $PEQ = array(
        1 => false,
        2 => false,
        3 => false,
        4 => false,
        5 => false,
        6 => false,
        7 => false,
        8 => false,
        9 => false,
        10 => false,
    );
	if ($PEQD == true) {
		$itemsCache = new Cache('engine/cache/items');
$items = $itemsCache->load();
    // Fill player equipments array with fetched data results (PEQD)
    foreach ($PEQD as $EQ) {$PEQ[$EQ['pid']] = "".$config['images']['itemsInfo']."/".$EQ['itemtype'].".{$imageType}";};
	}
    ?>
	    <!-- Fix item positions CSS -->
    <style>
    /* CSS by CorneX */
    .signBgrnd {
        background-image:url('eq/outfit.png');
        background-repeat:no-repeat;
        position:relative;
        margin-top:30px;
        padding:0px;
        height:155px;
        width:320px;
    }
    /* Weapon */
    .signBgrnd .wep {
        position: absolute;
        top: 53px;
        left: 2px;
        width: 32px;
        height: 32px;
    }
    .signBgrnd .wep img {
        background-image:url('eq/bg.png');
        max-width: 100%;
    }
    /* Armor */
    .signBgrnd .arm {
        position: absolute;
        top: 39px;
        left: 39px;
        width: 32px;
        height: 32px;
    }
    .signBgrnd .arm img {
        background-image:url('eq/bg.png');
        max-width: 100%;
    }
    /* Helmet */
    .signBgrnd .helm {
        position: absolute;
        top: 3px;
        left: 39px;
        width: 32px;
        height: 32px;
    }
    .signBgrnd .helm img {
        background-image:url('eq/bg.png');
        max-width: 100%;
    }
    /* legs */
    .signBgrnd .legs {
        position: absolute;
        top: 77px;
        left: 39px;
        width: 32px;
        height: 32px;
    }
    .signBgrnd .legs img {
        background-image:url('eq/bg.png');
        max-width: 100%;
    }
    /* boots */
    .signBgrnd .boots {
        position: absolute;
        top: 114px;
        left: 39px;
        width: 32px;
        height: 32px;
    }
    .signBgrnd .boots img {
        background-image:url('eq/bg.png');
        max-width: 100%;
    }
    /* ring */
    .signBgrnd .ring {
        position: absolute;
        top: 91px;
        left: 2px;
        width: 32px;
        height: 32px;
    }
    .signBgrnd .ring img {
        background-image:url('eq/bg.png');
        max-width: 100%;
    }
    /* amulet */
    .signBgrnd .amulet {
        position: absolute;
        top: 18px;
        left: 3px;
        width: 32px;
        height: 32px;
    }
    .signBgrnd .amulet img {
        background-image:url('eq/bg.png');
        max-width: 100%;
    }
    /* backpack */
    .signBgrnd .backpack {
        position: absolute;
        top: 16px;
        left: 76px;
        width: 32px;
        height: 32px;
    }
    .signBgrnd .backpack img {
        background-image:url('eq/bg.png');
        max-width: 100%;
    }
    /* shield */
    .signBgrnd .shield {
        position: absolute;
        top: 52px;
        left: 76px;
        width: 32px;
        height: 32px;
    }
    .signBgrnd .shield img {
        background-image:url('eq/bg.png');
        max-width: 100%;
    }
    /* arrow */
    .signBgrnd .arrow {
       position: absolute;
       top: 91px;
       left: 76px;
       width: 32px;
       height: 32px;
    }
    .signBgrnd .arrow img {
        background-image:url('eq/bg.png');
        max-width: 100%;
    }
    </style>
    <!-- Render HTML -->
	<td width="10%" bgcolor="#D4C0A1"style="text-align:center;"><b>Trajes/Equipamentos:</b></td>
	<td>
	<table>
	<tbody>
	<tr>
    <div class="signBgrnd">
        <div class="helm">
            <?php
            if ($PEQ[1] != false) {
                ?>
                <img src="<?php echo $PEQ[1]; ?>" alt="Img">
                <?php
            }
            ?>
        </div>
        <div class="amulet">
            <?php
            if ($PEQ[2] != false) {
                ?>
                <img src="<?php echo $PEQ[2]; ?>" alt="Img">
                <?php
            }
            ?>
        </div>
        <div class="wep">
            <?php
            if ($PEQ[6] != false) {
                ?>
                <img src="<?php echo $PEQ[6]; ?>" alt="Img">
                <?php
            }
            ?>
        </div>
        <div class="ring">
            <?php
            if ($PEQ[9] != false) {
                ?>
                <img src="<?php echo $PEQ[9]; ?>" alt="Img">
                <?php
            }
            ?>
        </div>
        <div class="arm">
            <?php
            if ($PEQ[4] != false) {
                ?>
                <img src="<?php echo $PEQ[4]; ?>" alt="Img">
                <?php
            }
            ?>
        </div>
        <div class="legs">
            <?php
            if ($PEQ[7] != false) {
                ?>
                <img src="<?php echo $PEQ[7]; ?>" alt="Img">
                <?php
            }
            ?>
        </div>
        <div class="boots">
            <?php
            if ($PEQ[8] != false) {
                ?>
                <img src="<?php echo $PEQ[8]; ?>" alt="Img">
                <?php
            }
            ?>
        </div>
        <div class="backpack">
            <?php
            if ($PEQ[3] != false) {
                ?>
                <img src="<?php echo $PEQ[3]; ?>" alt="Img">
                <?php
            }
            ?>
        </div>
        <div class="shield">
            <?php
            if ($PEQ[5] != false) {
                ?>
                <img src="<?php echo $PEQ[5]; ?>" alt="Img">
                <?php
            }
            ?>
        </div>
        <div class="arrow">
            <?php
            if ($PEQ[10] != false) {
                ?>
                <img src="<?php echo $PEQ[10]; ?>" alt="Img">
                <?php
            }
            ?>
        </div>
    </div>
	</tr>
	</tbody>
	</table>
	</td>
	</tr>
		</tbody>
	</table>
    <?php
}
?>    <!-- END EQ SHOWER -->
	<div id="visual-info-personagens-bot" style="text-align: center;"></div>

		<!-- Player Comment -->
		<?php if (!empty($profile_znote_data['comment'])): ?>
			<table class="comment">
				<thead>
					<tr class="yellow">
						<td><font class="profile_font" name="profile_font_comment">Comentario:</font></td>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td><?php echo preg_replace('/\v+|\\\r\\\n/','<br/>',$profile_znote_data['comment']); ?></td>
					</tr>
				</tbody>
			</table>
		<?php endif; ?>

		<!-- Achievements start -->
		<?php if ($config['Ach']): 
			$achievements = mysql_select_multi("
				SELECT `player_id`, `value`, `key` 
				FROM `player_storage` 
				WHERE `player_id`='$user_id' 
				AND `key` LIKE '30___';
			");
			$c_achs = $config['achievements'];
			$toggle = array(
				'show' => '<a href="#show">Show</a>',
				'hide' => '<a href="#hide">Hide</a>'
			);
			if ($achievements !== false): ?>
				<h3>Achievements: <label id="ac_label_hide" for="ac_toggle_hide"><?php echo $toggle['show']; ?></label></h3>
				<!-- <div id="accordion">
					<h3>Show/hide player achievements</h3>
					<div>
						
					</div>
				</div><br> -->
				<input type="checkbox" id="ac_toggle_hide" name="ac_toggle_hide">
				<table class="achievements">
					<thead>
						<tr>
							<th>Nome</th>
							<th>Descrição</th>
							<th>Pontos</th>
						</tr>
					</thead>
					<tbody>
						<?php foreach($achievements as $a): ?>
							<tr>
								<td><?php echo $c_achs[$a['key']][0]; ?></td>
								<td><?php echo $c_achs[$a['key']][1]; ?></td>
								<td><?php echo $a['value']; ?></td>
							</tr>
						<?php endforeach; ?>
					</tbody>
				</table>
				<style type="text/css">
					table.achievements,
					#ac_toggle_hide {
						display: none;
					}
					#ac_toggle_hide:checked + table.achievements {
						display: table;
					}
				</style>
				<script type="text/javascript">
					document.getElementById("ac_label_hide").addEventListener("click", function(event){
						event.preventDefault();
						if (document.getElementById("ac_label_hide").innerHTML == "<?php echo str_replace('"', '\"', $toggle['show']); ?>") {
							document.getElementById("ac_label_hide").innerHTML = "<?php echo str_replace('"', '\"', $toggle['hide']); ?>";
							document.getElementById("ac_toggle_hide").checked = true;
						} else {
							document.getElementById("ac_label_hide").innerHTML = "<?php echo str_replace('"', '\"', $toggle['show']); ?>";
							document.getElementById("ac_toggle_hide").checked = false;
						}
					});
				</script>
			<?php endif; ?>
		<?php endif; ?>
<center>		
		<!-- DEATH LIST -->
		<table id="characterprofileTable" class="table table-striped table-hover padraotabela deathlist">
			<thead>
				<tr class="yellow">
					<div id="title"><div class="name">Lista de mortes</div></div>
				</tr>
										<tr class="yellow">
							<th>Data/Hora:</th>
							<th>Morte:</th>
						</tr>
			</thead>
			<tbody>
				<?php
				if ($config['ServerEngine'] == 'TFS_10') {
					$deaths = mysql_select_multi("
						SELECT 
							`player_id`, 
							`time`, 
							`level`, 
							`killed_by`, 
							`is_player`, 
							`mostdamage_by`, 
							`mostdamage_is_player`, 
							`unjustified`, 
							`mostdamage_unjustified` 
						FROM `player_deaths` 
						WHERE `player_id`=$user_id 
						ORDER BY `time` DESC 
						LIMIT 10;
					");

					if ($deaths) {
						foreach ($deaths as $d) {
							$lasthit = ($d['is_player']) 
							? "<a href='characterprofile.php?name=".$d['killed_by']."'>".$d['killed_by']."</a>" 
							: $d['killed_by'];

							?>
							<tr>
								<td><?php echo getClock($d['time'], true, true); ?></td>
								<td>
									<?php 
									echo " Morto no nível   ".$d['level']." pelo {$lasthit}"; 
									if ($d['unjustified']) {
										echo " <font color='red' style='font-style: italic;'>(unjustified)</font>";
									}
									$mostdmg = ($d['mostdamage_by'] !== $d['killed_by']) ? true : false;
									if ($mostdmg) {
										$mostdmg = ($d['mostdamage_is_player']) 
										? "<a href='characterprofile.php?name=".$d['mostdamage_by']."'>".$d['mostdamage_by']."</a>" 
										: $d['mostdamage_by'];
										
										echo "<br>and by $mostdmg.";
										
										if ($d['mostdamage_unjustified']) { 
											echo " <font color='red' style='font-style: italic;'>(unjustified)</font>"; 
										}
									} else { 
										echo " <b>(soloed)</b>"; 
									}
									?>
								</td>
							</tr>
							<?php
						}
					} else {
						?>
						<tr>
							<td colspan="2">Este jogador nunca morreu. (ainda :))</td>
						</tr>
						<?php
					}
				} elseif ($config['ServerEngine'] == 'TFS_02') {
					$array = user_fetch_deathlist($user_id);
					if ($array) {
						foreach ($array as $value): 
							if ($value['is_player'] == 1) {
								$value['killed_by'] = 'player: <a href="characterprofile.php?name='. $value['killed_by'] .'">'. $value['killed_by'] .'</a>';
							} else {
								$value['killed_by'] = 'monster: '. $value['killed_by'] .'.';
							}
							?>
							<tr>
								<td><?php echo getClock($value['time'], true, true); ?></td>
								<td><?php echo ' Morto no nível   '. $value['level'] .' pelo '. $value['killed_by']; ?></td>
							</tr>
						<?php endforeach;
					} else {
						?>
						<tr>
							<td colspan="2">Este jogador nunca morreu. (ainda :))</td>
						</tr>
						<?php
					}
				} elseif (in_array($config['ServerEngine'], array('TFS_03', 'OTHIRE'))) {
					//mysql_select_single("SELECT * FROM players WHERE name='TEST DEBUG';");
					$array = user_fetch_deathlist03($user_id);
					if ($array) {
						// Design and present the list
						foreach ($array as $value):
							$value[3] = user_get_killer_id(user_get_kid($value['id']));
							if ($value[3] !== false && $value[3] >= 1) {
								$namedata = user_character_data((int)$value[3], 'name');
								if ($namedata !== false) {
									$value[3] = $namedata['name'];
									$value[3] = 'jogador(a): <a href="characterprofile.php?name='. $value[3] .'">'. $value[3] .'</a>';
								} else {
									$value[3] = 'jogador deletado.';
								}
							} else {
								$value[3] = user_get_killer_m_name(user_get_kid($value['id']));
								if ($value[3] === false) { 
									$value[3] = 'jogador deletado.'; 
								}
							}
							?>
							<tr>
								<td><?php echo getClock($value['date'], true, true); ?></td>
								<td><?php echo ' Morto no nível  '. $value['level'] .' pelo '. $value[3]; ?></td>
							</tr>
						<?php endforeach;
					} else { 
						?>
						<tr>
							<td colspan="2">Este jogador nunca morreu. (ainda :))</td>
						</tr>
						<?php
					}
				}
				?>
			</tbody>
		</table>
</center>	
		<!-- QUEST PROGRESSION -->
		<?php
		$totalquests = 0;
		$completedquests = 0;
		$firstrun = 1;
		$completaounao = 0;
		$color = 'color:red';
		
		if ($config['EnableQuests'] == true) {
			$sqlquests =  mysql_select_multi("
				SELECT `player_id`, `key`, `value` 
				FROM player_storage 
				WHERE `player_id` = {$user_id}
			");
			if (isset($config['quests']) && !empty($config['quests'])) {
				foreach ($config['quests'] as $cquest) {
					$totalquests = $totalquests + 1;
					foreach ($sqlquests as $dbquest) {
						if ($cquest[0] == $dbquest['key']) {
							$completedquests = $completedquests + 1;
							$completaounao = 1;
							$color = 'color:green';
						}
					}
					if ($cquest[2] == 1) {
							if ($firstrun == 1): ?>
								<table id="characterprofileTable" class="table table-striped table-hover padraotabela">
								
									<thead>
										<tr class="yellow">
											<th>Quest:</th>
											<th>Progressão:</th>
										</tr>
									</thead>
									<tbody>
								<?php
								$firstrun = 0;
							endif;
							$completed = $completedquests / $totalquests * 100;
							?>
							<tr>
								<td style="color:'.$color.'"><?php echo $cquest[1]; ?></td>
								<td id="progress" style="<?php echo $color; ?>"> 
					<span id="percent"><?php if ($completaounao == 1){echo 'Completada';}else{echo'Incompleta';}?></span>
								</td>
							</tr>
							<?php
					}
							$completaounao = 0;
							$color = 'color:red';
				}
			}
		}
		?><div id="title"><div class="name">Quests Concluidas: <?php echo'<span style="color:green">'.$completedquests. ' de ' .$totalquests.'(' .round($completed).'%)</span>';?></div></div><?php
		
		if ($firstrun == 0): ?>
			</tbody></table>
			
		<?php endif; ?>
		<!-- END QUEST PROGRESSION -->

		<!-- CHARACTER LIST -->
		<?php
		if (user_character_hide($profile_data['name']) != 1 && user_character_list_count(user_character_account_id($name)) > 1 && $profile_data['trading'] != 1) 
		{
		?>
			<li>
				<div id="title"><div class="name">Outros personagens visiveis nesta conta</div></div>
				<?php
				$characters = user_character_list(user_character_account_id($profile_data['name']));
				// characters: [0] = name, [1] = level, [2] = vocation, [3] = town_id, [4] = lastlogin, [5] = online
				if ($characters && count($characters) > 0) {
					?>
					<table id="characterprofileTable" class="table table-striped table-hover padraotabela">
						<tr class="yellow">
							<th>Nome:</th>
							<th>Nível:</th>
							<th>Personagem:</th>
							<th>Último Login:</th>
							<th>Status:</th>
						</tr>
						
						<?php
						// Design and present the list
						foreach ($characters as $char) {
							if ($char['name'] != $profile_data['name']) {
								if (hide_char_to_name(user_character_hide($char['name'])) != 'hidden'): ?>
									<tr>
										<td><a href="characterprofile.php?name=<?php echo $char['name']; ?>"><?php echo $char['name']; ?></a></td>
										<td><?php echo (int)$char['level']; ?></td>
										<td><?php echo $char['vocation']; ?></td>
										<td><?php echo $char['lastlogin']; ?></td>
										<td><?php echo $char['online']; ?></td>
									</tr>
								<?php endif;
							}
						}
					?>
					</table>
					<?php
				}/* else {
					echo '<b><font color="green">This player has never died.</font></b>';
				}*/
				?>
			</li>
		<?php
		}
		?>
		<!-- END CHARACTER LIST -->
		
		<!--  <center><p class="address">Você está em: <a href="<?php echo ($config['htwrite']) ? "//" . $_SERVER['HTTP_HOST']."/" . $profile_data['name'] : "//" . $_SERVER['HTTP_HOST'] . "/characterprofile.php?name=" . $profile_data['name']; ?>"><?php echo ($config['htwrite']) ? $_SERVER['HTTP_HOST']."/". $profile_data['name'] : $_SERVER['HTTP_HOST']."/characterprofile.php?name=". $profile_data['name']; ?></a></br><input type="submit" value='Página anterior.' class="btn btn-primary btn-block" onclick='history.go(-1)' /> OU <input type="submit" value='Página Inicial.' class="btn btn-primary btn-block" onclick="location. href= '<?php echo $config['site_url']; ?>' "/></p></center> -->
		
		<?php
	} else {
		echo htmlentities(strip_tags($name, ENT_QUOTES)) . ' não existe.';
	}
} else {
	header('Location: index.php');
}



include 'layout/overall/footer.php'; ?>