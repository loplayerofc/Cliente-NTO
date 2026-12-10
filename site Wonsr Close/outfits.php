<?php require_once 'engine/init.php'; include 'layout/overall/header.php';
?><div id="title"><div class="name">Outfits</div></div><?php
// Loading spell list
$outfitsCache = new Cache('engine/cache/outfits');
if (user_logged_in() && is_admin($user_data)) {
	if (isset($_GET['update'])) {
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
		} else {
			echo "<p><strong>Falha ao carregar o arquivo engine / XML / spells.xml.</strong></p>";
		}
	} else {
		$outfits = $outfitsCache->load();
		?>
		<form action="">
			<input type="submit" name="update" value="Gerar novo cache">
		</form>
		<?php
	}
	// END SPELLS XML TO PHP ARRAY
} else {
	$outfits = $outfitsCache->load();
}
// End loading spell list

if ($outfits) {
	?> <link rel="stylesheet" type="text/css" href="layout/CSS/style.css">
        <script type="text/javascript" src="layout/JS/outfits.js"></script> <?php
$outfitServer = 'http://'.$_SERVER['HTTP_HOST'].'/publicimages/items/';


						?> <div class="Text">
                <br>Outfits:</div>
            <div class="caixaoutfit">
                <table border="0" cellspacing="10" cellpadding="0">
				<?php $y = 0; $i = 0; foreach ($outfits['outfit'] as $looktype)  { 
				if ($looktype['voc'] == 10) {
				 if ($i == 0){echo'<tr>';}; $i++; $y++?>
                        <td>
                            <table border="0" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td><?php echo'
                                        <div id="i' . $looktype['id'] . '" class="outfit_cls" style="background-image:url(/layout/images/outfits/' . $looktype['lookType'] . '.png)">                                        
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
                            <div style="width:20px;"></div>
                        </td>
					<?php  if ($i == 3){ echo'</tr>'; $i = 0;}; }}; ?>
                </table>
            </div>
							<?php		
			}
else {
	?>
	<p>No momento, as outfits não foram carregadas no site pelo administrador do servidor.</p>
	<?php
}

include 'layout/overall/footer.php'; ?>