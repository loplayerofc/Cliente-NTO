<?php require_once 'engine/init.php'; include 'layout/overall/header.php';
 
 if($config['monsters'] == true) {
 
// Loading equipable items list
$MonstersCache = new Cache('engine/cache/monsters');
if (user_logged_in() && is_admin($user_data)) {
	if (isset($_GET['update'])) {
		echo "<p><strong>Logged in as admin, loading engine/XML/monster/monsters.xml file and updating cache.</strong></p>";
		// ITEMS XML TO PHP ARRAY
		$monsterXML = simplexml_load_file("engine/XML/monster/monsters.xml");
		if ($monsterXML !== false) {
			$types = array();
			$type_attr = array();
			$groups = array();
           
			// This empty array will eventually contain all items grouped by type and indexed by item type
			$monsters = array();
 
			// Loop through each XML monster object
			foreach ($monsterXML as $type => $monster) {
				// Get monster types
				if (!in_array($type, $types)) {
					$types[] = $type;
					$type_attr[$type] = array();
				}
				// Get monster attributes
				$attributes = array();
				// Extract attribute values from the XML object and store it in a more manage friendly way $attributes
				foreach ($monster->attributes() as $aName => $aValue) {
					$attributes["$aName"] = "$aValue";
				}
				
				$item_attributes = array();
				$iai = array();
				
				foreach ($monster as $attribute) {
					foreach ($attribute->attributes() as $aName => $aValue) {
							$attribute_attributes["$aName"] = "$aValue";
							$iai[] = $attribute_attributes[$aName];
					}
				}
				
				foreach ($monster as $attribute) {
					foreach ($attribute->attributes() as $aName => $aValue) {
						$attribute_attributes["$aName"] = "$aValue";
						if(in_array($attribute_attributes[$aName], $iai)) {
							$whatis = $attribute_attributes[$aName];
						} else {
							$item_attributes[$whatis] = (isset($attribute_attributes[$aName])) ? $attribute_attributes[$aName] : false;
						}
					}
				}
				foreach (array_keys($attributes) as $attr) {
					if (!in_array($attr, $type_attr[$type]))
						$type_attr[$type][] = $attr;
				}
				
				
		 $monsterInfoXML = simplexml_load_file("engine/XML/monster/".$attributes['name'].".xml");
		if ($monsterInfoXML !== false) {
			$attributess = array();
			foreach ($monsterInfoXML as $type => $monsterr) {
				foreach ($monsterr->attributes() as $aName => $aValue) {
					$attributess["$aName"] = "$aValue";
				    
				}
            $item_attributesss = array();				
			$iais = array();
				
				foreach ($monster as $attributei) {
					foreach ($attributei->attributes() as $aName => $aValue) {
							$attribute_attributes2["$aName"] = "$aValue";
							$iais[] = $attribute_attributes2[$aName];
					}
				}
				
				
			foreach ($monster as $attributei) {
					foreach ($attributei->attributes() as $aName => $aValue) {
						$attribute_attributes2["$aName"] = "$aValue";
						if(in_array($attribute_attributes2[$aName], $iais)) {
							$whatis = $attribute_attributes2[$aName];
						} else {
							$item_attributesss[$whatis] = (isset($attribute_attributes2[$aName])) ? $attribute_attributes2[$aName] : false;
						}
					}
				}
				foreach (array_keys($attributess) as $attr) {
					if (!in_array($attr, $type_attr[$type]))
						$type_attr[$type][] = $attr;
				}
			}
		}
		
		
				// Add items with slotType or weaponType (TFS 1.x default)
				{
					// Populate monster array with potential relevant attributes for the monster type
					foreach ($type_attr[$type] as $att)
						$monsters[$type][($attributes['name'])][$att] = (isset($attributes[$att])) ? $attributes[$att] : false;
				}
	

             
						
				$save = array($monsters);
			}
				
			$MonstersCache->setContent($monsters);
			$MonstersCache->save();
		} else {
			echo "<p><strong>Failed to load engine/XML/monsters.xml file.</strong></p>";
		}
	} else {
		$monsters = $MonstersCache->load();
		?>
		<form action="">
			<input type="submit" name="update" value="Generate new cache">
		</form>
		<?php
	}
	// END ITEMS XML TO PHP ARRAY
} else {
	$monsters = $MonstersCache->load();
}
// End loading items list
	?>
 	<div id="visual-info"><div class="name">Monsters</div></div>
		
		<div id="visual-info-center">
		<br><br><br>
				
	<?php
if ($monsters) {
	} 
else { ?>
	<p>Monsters have currently not been loaded into the website by the server admin.</p>
<?php }
 } else {
	echo 'Monsters\' page not enabled.';
}
include 'layout/overall/footer.php'; 
?>
