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
				if ($type["voc"]) {
				$outfits["vocation"] = $outfit["voc"];
				}
				// Get spell types
				// if (!in_array($type, $types)) {
					// $types[] = $type;
					// $type_attr[$type] = array();
				// }

				// $attributes = array();

				// foreach ($outfit->attributes() as $aName => $aValue)
				// $attributes["$aName"] = "$aValue";
				
				// foreach (array_keys($attributes) as $attr) {
					// if (!in_array($attr, $type_attr[$type]))
						// $type_attr[$type][] = $attr;
				// }	
				// $outfitid = (isset($attributes['id'])) ? $attributes['id'] : 1000;
					// foreach ($type_attr[$type] as $att)
						// $outfits[$type][$outfitid][$att] = (isset($attributes[$att])) ? $attributes[$att] : false;
			}	
			
			$outfitsCache->setContent($outfits);
			$outfitsCache->save();
			
		} else {
			echo "<p><strong>Falha ao carregar o arquivo engine / XML / outfit.xml.</strong></p>";
		}
	} else {
		$outfits = $outfitsCache->load();
		?>
		<form action="">
			<input type="submit" name="update" value="Atualizar outfits">
		</form>
		<?php
	}
	// END SPELLS XML TO PHP ARRAY
} else {
	$outfits = $outfitsCache->load();
}
// End loading spell list

if ($outfits) {
	// Preparing data
	// $configVoc = $config['vocations'];
	// $types = array_keys($outfits);
	// $itemServer = 'http://'.$config['shop']['imageServer'].'/';
	

} else {
	?>
	<p>No momento, as Outfits não foram carregadas no site pelo administrador do servidor.</p>
	<?php
}

include 'layout/overall/footer.php'; ?>