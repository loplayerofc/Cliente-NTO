<?php require_once 'engine/init.php'; include 'layout/overall/header.php';

if ($config['log_ip']) {
	znote_visitor_insert_detailed_data(3);
}

// Fetch highscore type
$type = (isset($_GET['type'])) ? (int)getValue($_GET['type']) : 7;
if ($type > 9) $type = 7;

// Fetch highscore vocation
$configVocations = $config['vocations'];
//$debug['configVocations'] = $configVocations;

$vocationIds = array_keys($configVocations);

$vocation = 'all';
if (isset($_GET['vocation']) && is_numeric($_GET['vocation'])) {
	$vocation = (int)$_GET['vocation'];
	if (!in_array($vocation, $vocationIds)) {
		$vocation = "all";
	}
}

// Fetch highscore page
$page = getValue(@$_GET['page']);
if (!$page || $page == 0) $page = 1;
else $page = (int)$page;

$highscore = $config['highscore'];
$loadFlags = ($config['country_flags']['enabled'] && $config['country_flags']['highscores']) ? true : false;
$loadOutfits = ($config['show_outfits']['highscores']) ? true : false;

$rows = $highscore['rows'];
$rowsPerPage = $highscore['rowsPerPage'];

function skillName($type) {
	$types = array(
		1 => "Glove Taijutsu",
		2 => "Sword Taijutsu",
		3 => "Axe Taijutsu",
		4 => "Dist Taijutsu",
		5 => "Shield",
		6 => "Fishing",
		7 => "Experiência", // Hardcoded
		8 => "Ninjutsu", // Hardcoded
		9 => "Taijutsu", // Since 0 returns false I will make 9 = 0. :)
	);
	return $types[(int)$type];
}

function pageCheck($index, $page, $rowPerPage) {
	return ($index < ($page * $rowPerPage) && $index >= ($page * $rowPerPage) - $rowPerPage) ? true : false;
}

$cache = new Cache('engine/cache/highscores');
if ($cache->hasExpired()) {
	$vocGroups = fetchAllScores($rows, $config['ServerEngine'], $highscore['ignoreGroupId'], $configVocations, $vocation, $loadFlags, $loadOutfits);
	$cache->setContent($vocGroups);
	$cache->save();
} else {
	$vocGroups = $cache->load();
}

if ($vocGroups) {
	$vocGroup = (is_array($vocGroups[$vocation])) ? $vocGroups[$vocation] : $vocGroups[$vocGroups[$vocation]];
	?>
	<div id="title"><div class="name">Sistema de Ranqueamneto</div></div>
	<center><h1 style="color:white;">Classificação para <font color="red"><?php echo skillName($type) ."</font>,<font color='red'> ". (($vocation === 'all') ? 'Qualquer Vocação' : vocation_id_to_name($vocation)) ?>.</font></h1></center>
	
	<form action="" method="GET">

		<select name="type" style="width:25%;">
			<option value="7" <?php if ($type == 7) echo "selected"; ?>>Experiência</option>
			<option value="8" <?php if ($type == 8) echo "selected"; ?>>Ninjutsu</option>
			<option value="5" <?php if ($type == 5) echo "selected"; ?>>Shield</option>
			<option value="2" <?php if ($type == 2) echo "selected"; ?>>Sword Taijutsu</option>
			<option value="1" <?php if ($type == 1) echo "selected"; ?>>Glove Taijutsu</option>
			<option value="3" <?php if ($type == 3) echo "selected"; ?>>Axe Taijutsu</option>
			<option value="4" <?php if ($type == 4) echo "selected"; ?>>Dist Taijutsu</option>
			<option value="6" <?php if ($type == 6) echo "selected"; ?>>Fishing</option>
			<option value="9" <?php if ($type == 9) echo "selected"; ?>>Taijutsu</option>
		</select>

		<select name="vocation" style="width:25%;">
			<option value="all" <?php if (!is_int($vocation)) echo "selected"; ?>>Qualquer Personagem</option>
			<?php
			foreach ($configVocations as $v_id => $v_data) {
				if ($v_data['fromVoc'] === false) {
					$selected = (is_int($vocation) && $vocation == $v_id) ? " selected ".$vocation." = ".$v_id."" : "";
					echo '<option value="'. $v_id .'"'. $selected .'>'. $v_data['name'] .'</option>';
				}
			}
			?>
		</select>

		<select name="page" style="width:25%;">
			<?php
			$pages = ceil(min(($highscore['rows'] / $highscore['rowsPerPage']), (count($vocGroup[$type]) / $highscore['rowsPerPage'])));
			for ($i = 0; $i < $pages; $i++) {
				$x = $i + 1;
				if ($x == $page) echo "<option value='".$x."' selected>Page: ".$x."</option>";
				else echo "<option value='".$x."'>Page: ".$x."</option>";
			}
			?>
		</select>

		<input type="submit" value=" Mostrar " class="btn btn-info">
	</form>

	<table id="highscoresTable" class="table table-striped table-hover padraotabela">

		<tr class="yellow">
			<?php if ($loadOutfits) echo "<td>Outfit</td>"; ?>
			<td>Classificação</td>
			<td>Nome</td>
			<td>Personagem</td>
			<td>Nível</td>
			<?php if ($type === 7) echo "<td>Experiência</td>"; ?>
		</tr>

		<?php
		for ($i = 0; $i < count($vocGroup[$type]); $i++) {

			if ($vocGroup[$type] === false) {
				?>
				<tr>
					<td colspan="6">Nada para mostrar aqui.</td>
				</tr>
				<?php
			} else {
				if (pageCheck($i, $page, $rowsPerPage) && ($vocGroup[$type][$i]['name']) != 'Account Manager') {
					$flag = ($loadFlags === true && strlen($vocGroup[$type][$i]['flag']) > 1) ? '<img src="' . $config['country_flags']['server'] . '/' . $vocGroup[$type][$i]['flag'] . '.png">  ' : '';
					?>
					<tr>
						<?php if ($loadOutfits): ?>
							<td class="outfitColumn"><img src="<?php echo $config['show_outfits']['imageServer2']; ?>/<?php echo ($vocGroup[$type][$i]['vocation'] +1)?>.png" style="height: 65; width: 65;"></td>
						<?php endif; ?>
						<td><?php echo $i+1; ?></td>
						<td><?php echo $flag; ?><a href="characterprofile.php?name=<?php echo $vocGroup[$type][$i]['name']; ?>"><?php echo $vocGroup[$type][$i]['name']; ?></a></td>
						<td><?php echo vocation_id_to_name($vocGroup[$type][$i]['vocation']); ?></td>
						<td><?php echo $vocGroup[$type][$i]['value']; ?></td>
						<?php if ($type === 7) echo "<td>". $vocGroup[$type][$i]['experience'] ."</td>"; ?>
					</tr>
					<?php
				}
			}

		}
		?>
	</table>
	<?php
}
include 'layout/overall/footer.php'; ?>