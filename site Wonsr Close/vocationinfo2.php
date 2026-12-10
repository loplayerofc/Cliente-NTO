<?php require_once 'engine/init.php'; include 'layout/overall/header.php';
?>

<div id="title"><div class="name">Procurar Jutsus</div></div><?php
// Loading spell list
$spellsCache = new Cache('engine/cache/spells');
if (user_logged_in() && is_admin($user_data)) {
	if (isset($_GET['update1'])) {
		echo "<p><strong>Efetuou login como administrador, carregando o arquivo engine / XML / spells.xml e atualizando o cache.</strong></p>";
		// SPELLS XML TO PHP ARRAY
		$spellsXML = simplexml_load_file("engine/XML/spells.xml");
		if ($spellsXML !== false) {
			$types = array();
			$type_attr = array();
			$groups = array();

			// This empty array will eventually contain all spells grouped by type and indexed by spell name
			$spells = array();
            $spelldi = 0;
			// Loop through each XML spell object
			foreach ($spellsXML as $type => $spell) {
			 $spelldi = $spelldi + 1;
				// Get spell types
				if (!in_array($type, $types)) {
					$types[] = $type;
					$type_attr[$type] = array();
				}
				// Get spell attributes
				$attributes = array();
				// Extract attribute values from the XML object and store it in a more manage friendly way $attributes
				foreach ($spell->attributes() as $aName => $aValue)
				$attributes["$aName"] = "$aValue";
				// Remove unececsary attributes
				if (isset($attributes['script'])) unset($attributes['script']);
				// if (isset($attributes['spellid'])) unset($attributes['spellid']);
				//if (isset($attributes['id'])) unset($attributes['id']);
				//if (isset($attributes['conjureId'])) unset($attributes['conjureId']);
				if (isset($attributes['function'])) unset($attributes['function']);
				// Populate type attributes
				foreach (array_keys($attributes) as $attr) {
					if (!in_array($attr, $type_attr[$type]))
						$type_attr[$type][] = $attr;
				}
				// Get spell groups
				if (isset($attributes['group'])) {
					if (!in_array($attributes['group'], $groups))
						$groups[] = $attributes['group'];
				}
				// Get spell vocations			
				$vocations = array();
				foreach ($spell->vocation as $vocation) {
					foreach ($vocation->attributes() as $attributeName => $attributeValue) {
						if ("$attributeName" == "name") {
							$vocId = vocation_name_to_id("$attributeValue");
							$vocations[] = ($vocId !== false) ? $vocId : "$attributeValue";
						} elseif ("$attributeName" == "id") {
							$vocations[] = (int)"$attributeValue";
						}
					}
				}
				// Exclude monster spells (Monster spells looks like this on the ORTS data pack)
		
// Será interpretado como TRUE imprimindo o texto.
                $attributes['spellid'] = $spelldi;
				$words = (isset($attributes['words'])) ? $attributes['words'] : false;
				// Also exclude "house spells" such as aleta sio.
				
				$name = (isset($attributes['name'])) ? $attributes['name'] : 2;
				if (substr($words, 0, 3) !== '###' && substr($name, 0, 5) !== 'House') {
					// Build full spell list where the spell name is the key to the spell array.
					$spells[$type][$name] = array('vocations' => $vocations);
					// Populate spell array with potential relevant attributes for the spell type 
					foreach ($type_attr[$type] as $att)
						$spells[$type][$name][$att] = (isset($attributes[$att])) ? $attributes[$att] : false;
						
				}
				// {
					// $spells[$type][$name] = $spelldi;
						// }
			}
			// Sort the spell list properly
			foreach (array_keys($spells) as $type) {
				usort($spells[$type], function ($a, $b) {
					if (isset($a['lvl']))
						return $a['lvl'] - $b['lvl'];
					if (isset($a['maglv']))
						return $a['maglv'] - $b['maglv'];
					return -1;
				});
			}		
			$spellsCache->setContent($spells);
			$spellsCache->save();
		} else {
			echo "<p><strong>Falha ao carregar o arquivo engine / XML / spells.xml.</strong></p>";
		}
	} else {
		$spells = $spellsCache->load();
		?>
		<form action="">
			<input type="submit" name="update1" value="Atualizar Spells">
		</form>
		<?php
	}
	// END SPELLS XML TO PHP ARRAY
} else {
	$spells = $spellsCache->load();
}
// End loading spell list

$outfitsCache = new Cache('engine/cache/outfits');
if (user_logged_in() && is_admin($user_data)) {
	if (isset($_GET['update2'])) {
		echo "<p><strong>Efetuou login como administrador, carregando o arquivo engine / XML / outfits.xml e atualizando o cache.</strong></p>";
		// SPELLS XML TO PHP ARRAY
		$outfitsXML = simplexml_load_file("engine/XML/outfits.xml");
		if ($outfitsXML !== false) {
			$types = array();
			$type_attr = array();

			// This empty array will eventually contain all spells grouped by type and indexed by spell name
			$outfits = array();
			// Loop through each XML spell object
			foreach ($outfitsXML as $type => $outfit) {
				// Get spell types
				if (!in_array($type, $types)) {
					$types[] = $type;
					$type_attr[$type] = array();
				}
				// Get spell attributes
				$attributes = array();
				// Extract attribute values from the XML object and store it in a more manage friendly way $attributes
				foreach ($outfit->attributes() as $aName => $aValue)
				$attributes["$aName"] = "$aValue";
				foreach ($outfit as $attribute) {
					foreach ($attribute->attributes() as $aName => $aValue)
					$attributes["$aName"] = "$aValue";
				}
				// Populate type attributes
				foreach (array_keys($attributes) as $attr) {
					if (!in_array($attr, $type_attr[$type]))
						$type_attr[$type][] = $attr;
				}
					foreach ($type_attr[$type] as $att)
						$outfits[$type][$attributes['id']][$att] = (isset($attributes[$att])) ? $attributes[$att] : false;
			}	
			$outfitsCache->setContent($outfits);
			$outfitsCache->save();
		} 
      else {
			echo "<p><strong>Falha ao carregar o arquivo engine / XML / spells.xml.</strong></p>";
		}
	} else {
		$outfits = $outfitsCache->load();
		?>
		<form action="">
			<input type="submit" name="update2" value="Atualizar Outfits">
		</form>
		<?php
	}
	// END SPELLS XML TO PHP ARRAY
} else {
	$outfits = $outfitsCache->load();
}
// END LOAD OUTFITS
if ($spells) {
	// Preparing data
	$configVoc = $config['vocations'];
	$types = array_keys($spells);

	// Filter spells by vocation
	$getVoc = (isset($_GET['pdt_id'])) ? getValue($_GET['pdt_id']) : 'all';
	if ($getVoc !== 'all') {
		$getVoc = (int)$getVoc;		
		foreach ($types as $type)
			foreach ($spells[$type] as $name => $spell)
				if (!empty($spell['vocations']))
					if (!in_array($getVoc, $spell['vocations']))
						unset($spells[$type][$name]);
	}

	// Render HTML
	?>
		
		<link rel="stylesheet" type="text/css" href="layout/css/style.css">
        <script type="text/javascript" src="layout/js/selection.js"></script>
        <center>
            <div class="Text">
                <br>Selecione o personagem desejado:</div>
            <div class="caixa" style="width: 600px;height: 279px;overflow: auto;">
			
                <table border="0" cellspacing="10" cellpadding="0">
				<?php $y = 0; $i = 0; foreach ($config['info_vocations'] as $id) { 
				 if ($i == 0){echo'<tr>';}; $i++; $y++?>
                        <td>
                            <table style="width:115px;" border="0" cellspacing="0" cellpadding="0">
                                <tr style="height:75px;">
                                    <td><?php echo'
                                        <div id="i' . $id . '" class="pdt_cls" style="background-image:url('.$config['images']['selectVocation'].'/' . $id . '.png), url('.$config['images']['selectDonateForm'].'/back.png);">
                                            <div id="b' . $id . '" class="pdt_blc" value="' . $id . '" onclick="selectpdt('. $id . ');"></div>
                                        </div>'?>
                                    </td>
                                </tr>

                                <tr>
                                    <td>
                                        <center>
                                            <div class="pdt_nme"><?php echo vocation_id_to_name($id); ?></div>
                                        </center>
                                    </td>
                                </tr>

                            </table>
                        </td>
                        <td>
                            <div style="width:20px;"></div>
                        </td>
					<?php  if ($i == 3){ echo'</tr>'; $i = 0;}; }; ?>
                </table>
            </div>
			
            <br>
			<form action="#spells" class="filter_spells" >
                <div style="height:20px;"></div>
				<input id="pdt_id" name="pdt_id" type="hidden" value="0" />
                <input id="Button" type="submit" value="Ver os jutsus">
            </form>
			<br>
			<br>
             <link rel="stylesheet" href="/layout/styleCss/bootstrap.min.css">
			<script src="/layout/j_s/jquery.min.js"></script>
			<script src="/layout/j_s/bootstrap.min.js"></script>
			<style>
				body { 
					font-family: "Helvetica Neue",Helvetica,Arial,sans-serif;
					color: #88745B;
					background-color: #000;
				}
				h1 {
					font-size: 12px;
					margin: 0px;
				}
				.btn-group-lg>.btn, .btn-lg {
					padding: 6px 8px;
					font-size: 14px;
					line-height: 1.45;
					border-radius: 6px;
				}
				.btn-info {
					color: #fff;
					background-color: #242015;
					border-color: #1a1108;
				}
				.btn-info:hover{
					color: #fff;
					background-color: #3c3524;
					border-color: #1a1108;
				}	
				.btn-info:active{
					color: #fff;
					background-color: #3c3524 !important;
					border-color: #1a1108 !important;
				}	
				.btn-info:focus{
					color: #fff;
					background-color: #200f07 !important;
					border-color: #1a1108 !important;
					outline: 2px auto #FFF !important;
				}
				.modal-content{
					color: #FFF;
					background-color: #31231b;
				}
				.btn-default {
					color: #FFF;
					background-color: #18110e;
				}
				.btn-default:active {
					outline: 2px auto #FFF !important;
				}	
				.btn-default:focus {
					outline: 2px auto #FFF !important;
				}	
				.modal-dialog {
					margin: 300px auto;
				}				
			</style>
<?php if ($getVoc == 'all') { ?>
<div id="visual-info"><div class="name" id="spell_instant">Jutsus Basicos</div></div>
	<br><br>
		<table class="tabelado" cellspacing="0">
		<tbody>
			<tr class="yellow">
				<td><center>Jutsu</center></td>
				<td><center>Level</center></td>
				<td><center>Chakra</center></td>
				<td><center>Exaustao</center></td>
			</tr>
			<?php foreach ($spells['instant'] as $spell): ?>
             <?php if (!empty($spell['desc'])) $desc = $spell['desc']; else $desc = 'No momento não há descrição';?>			
				<?php if (empty($spell['vocations']) && (empty($spell['needlearn']) || ($spell['needlearn']) != 1))  {
			echo '<div class="modal fade" id="'.$spell['spellid'].'" role="dialog">';
			echo '<div class="modal-dialog">';
				echo '<!-- Modal content-->';
					echo '<div class="modal-content">';
					echo '<div class="modal-header">';
						echo '<button type="button" class="close" data-dismiss="modal">&times;</button>';
						echo '<h4 class="modal-title">'.$spell['name'].'</h4>';
					echo '</div>';
					echo '<div class="modal-body">';
					echo '<p> '.$desc.'</p>';				
					echo '</div>';
					echo '<div class="modal-footer">';
					echo '<button type="button" class="btn btn-default" data-dismiss="modal">Close</button>';
					echo '</div>';
				echo '</div>';
				echo '</div>';
		echo '	</div>';
					echo '<tr>';
					echo '<td>'; echo '<button type="button" class="btn btn-info btn-lg" data-toggle="modal" data-target="#'.$spell['spellid'].'">'.$spell['name'].'</button>';echo '</td>';
					echo '<td>'; echo $spell['lvl']; echo '</td>';
					echo '<td>'; echo $spell['mana']; echo '</td>';	
					echo '<td>'; echo $spell['exhaustion']; echo '</td>'; echo '</tr>';}?>							
			<?php endforeach; ?> 
		</tbody>

	</table>
		<br><br>
<?php };?> 
<?php
if ($outfits && $getVoc != 'all') {?>
 <link rel="stylesheet" type="text/css" href="layout/CSS/style.css">
 <script type="text/javascript" src="layout/JS/outfits.js"></script> 
 
<br><div class="Text" style="">Outfits</div>
            <div class="caixaoutfit">
                <table border="0" cellspacing="1" cellpadding="0">
				<?php $y = 0; $i = 0; foreach ($outfits['outfit'] as $looktype)  { 
				if ($looktype['voc'] == $getVoc) {
				 if ($i == 0){echo'<tr>';}; $i++; $y++?>
                        <td>
                            <table border="0" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td><?php echo'
                                        <div id="i' . $looktype['id'] . '" class="outfit_cls" style="background-image:url('.$config['images']['outfits'].'/' . $looktype['lookType'] . '.png), url(/buycoins/images/background.png);">                                        
                                        </div>'?>
                                    </td>
                                </tr>

                                <tr>
                                    <td>
                                        <center>
                                            <div class="outfit_nme"><?php echo $looktype['lvl']; ?></div>
                                        </center>
                                    </td>
                                </tr>

                            </table>
                        </td>
						
                        <td>
                            <div style="width:50px;"></div>
                        </td>
					<?php  if ($i == 3){ echo'</tr>'; $i = 0;}; }}; ?>
                </table>
            </div>
			<br>
			<br>
			<br>
<?php }?> 	

<?php if ($getVoc !== 'all' && ($configVoc[$getVoc]['name'] == 'Uchiha Obito' || $configVoc[$getVoc]['name'] == 'Rikudou Obito')) { ?>
	<form action="#spells" class="filter_spells">
		<label for="pdt_id">Selecione o modo:</label>
		<select id="pdt_id" name="pdt_id">
			<option value="130">Normal</option>
			<option value="132">Rikudou</option>
		</select>
		<input type="submit" value="Ver os jutsus">
	</form>
	<br>
<?php };?>


<?php if ($getVoc !== 'all' && ($configVoc[$getVoc]['name'] == 'Uchiha Madara' || $configVoc[$getVoc]['name'] == 'Rikudou Madara')) { ?>
	<form action="#spells" class="filter_spells">
		<label for="pdt_id">Selecione o modo:</label>
		<select id="pdt_id" name="pdt_id">
			<option value="140">Normal</option>
			<option value="142">Rikudou</option>
		</select>
		<input  type="submit" value="Ver os jutsus">
	</form>
	<br>
<?php };?>



<?php if ($getVoc !== 'all') { ?>
	<div id="visual-info"><div class="name" id="spell_instant">Jutsus:<span style="color:#00b142;"><?php if ($getVoc !== 'all')  echo ' ('.$configVoc[$getVoc]['name'].')';else echo ' todos os personagens.'; ?></span></div></div>
	<br><br>
	<table class="tabelado" cellspacing="0">
		<tbody>
		  <tr class="yellow">
				<td><center>Jutsu</center></td>
				<td><center>Level</center></td>
				<td><center>Chakra</center></td>
				<td><center>Exaustao</center></td>
			</tr>
			<?php foreach ($spells['instant'] as $spell): ?>
             <?php if (!empty($spell['desc'])) $desc = $spell['desc']; else $desc = 'No momento não há descrição';?>			
				<?php if (!empty($spell['vocations']) && ($spell['vocations']) != [0])  {
			echo '<div class="modal fade" id="'.$spell['spellid'].'" role="dialog">';
			echo '<div class="modal-dialog">';
				echo '<!-- Modal content-->';
					echo '<div class="modal-content">';
					echo '<div class="modal-header">';
						echo '<button type="button" class="close" data-dismiss="modal">&times;</button>';
						echo '<h4 class="modal-title">'.$spell['name'].'</h4>';
					echo '</div>';
					echo '<div class="modal-body">';
					echo '<p> '.$desc.'</p>';				
					echo '</div>';
					echo '<div class="modal-footer">';
					echo '<button type="button" class="btn btn-default" data-dismiss="modal">Close</button>';
					echo '</div>';
				echo '</div>';
				echo '</div>';
		echo '	</div>';
					echo '<tr>';
					echo '<td>'; echo '<button type="button" class="btn btn-info btn-lg" data-toggle="modal" data-target="#'.$spell['spellid'].'">'.$spell['name'].'</button>';echo '</td>';
					echo '<td>'; echo $spell['lvl']; echo '</td>';
					echo '<td>'; echo $spell['mana']; echo '</td>';				
					echo '<td>'; echo $spell['exhaustion']; echo '</td>'; echo '</tr>';}?>							
			<?php endforeach; ?> 
		</tbody>

	</table>

	<?php };?> 
	<a href="#spells">Ir para o topo</a>
	<?php
} else {
	?>
	<p>No momento, os feitiços não foram carregados no site pelo administrador do servidor.</p>
	<?php
}

/* Debug tests
foreach ($spells as $type => $spells) {
	data_dump($spells, false, "Type: $type");
}

// All spell attributes?
'group', 'words', 'lvl', 'maglv', 'charges', 'allowfaruse', 'blocktype', 'mana', 'soul', 'prem', 'aggressive', 'range', 'selftarget', 'needtarget', 'blockwalls', 'needweapon', 'exhaustion', 'groupcooldown', 'needlearn', 'casterTargetOrDirection', 'direction', 'params', 'playernameparam', 'conjureId', 'reagentId', 'conjureCount', 'vocations'
*/
include 'layout/overall/footer.php'; ?>