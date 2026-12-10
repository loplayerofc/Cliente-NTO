<?php require_once 'engine/init.php'; include 'layout/overall/header.php';
 
 if($config['items'] == true) {
 
// Loading equipable items list
$itemsCache = new Cache('engine/cache/items');
if (user_logged_in() && is_admin($user_data)) {
	if (isset($_GET['update'])) {
		echo "<p><strong>Logged in as admin, loading engine/XML/items.xml file and updating cache.</strong></p>";
		// ITEMS XML TO PHP ARRAY
		$itemsXML = simplexml_load_file("engine/XML/items.xml");
		if ($itemsXML !== false) {
			$types = array();
			$type_attr = array();
			$groups = array();
 
			// This empty array will eventually contain all items grouped by type and indexed by item type
			$items = array();
 
			// Loop through each XML item object
			foreach ($itemsXML as $type => $item) {
				// Get item types
				if (!in_array($type, $types)) {
					$types[] = $type;
					$type_attr[$type] = array();
				}
				// Get item attributes
				$attributes = array();
				// Extract attribute values from the XML object and store it in a more manage friendly way $attributes
				foreach ($item->attributes() as $aName => $aValue)
					$attributes["$aName"] = "$aValue";
				// Remove unececsary attributes
				if (isset($attributes['plural'])) unset($attributes['plural']);
				//if (isset($attributes['id'])) unset($attributes['id']);
				//if (isset($attributes['fromid'])) unset($attributes['fromid']);
				//if (isset($attributes['toid'])) unset($attributes['toid']);
				if (isset($attributes['editorsuffix'])) unset($attributes['editorsuffix']);
				if (isset($attributes['article'])) unset($attributes['article']);
				// Populate type attributes
				foreach (array_keys($attributes) as $attr) {
					if (!in_array($attr, $type_attr[$type]))
						$type_attr[$type][] = $attr;
				}
 
				// Loop through every <attribute> object inside the <item> object
				$item_attributes = array();
				$iai = array();
				
				foreach ($item as $attribute) {
					foreach ($attribute->attributes() as $aName => $aValue) {
						if($aName == 'key') {
							$attribute_attributes["$aName"] = "$aValue";
							$iai[] = $attribute_attributes[$aName];
						}
					}
				}
				foreach ($item as $attribute) {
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
				
				// Add items with slotType or weaponType (TFS 1.x default)
				if(isset($attributes['id'])) $id = (isset($attributes['id'])) ? $attributes['id'] : false;
				if(isset($attributes['fromid'])) $id = (isset($attributes['name'])) ? $attributes['name'] : false;
				if (isset($item_attributes['slotType']) || isset($item_attributes['weaponType'])) {
					$items[$type][$id] = array('attributes' => $item_attributes);
					
					// Populate item array with potential relevant attributes for the item type
					foreach ($type_attr[$type] as $att)
						$items[$type][$id][$att] = (isset($attributes[$att])) ? $attributes[$att] : false;
				}
						
						
				$save = array($items);
				
				
			}
			$itemsCache->setContent($items);
			$itemsCache->save();
		} else {
			echo "<p><strong>Failed to load engine/XML/items.xml file.</strong></p>";
		}
	} else {
		$items = $itemsCache->load();
		?>
		<form action="">
			<input type="submit" name="update" value="Generate new cache">
		</form>
		<?php
	}
	// END ITEMS XML TO PHP ARRAY
} else {
	$items = $itemsCache->load();
}
// End loading items list
 
if ($items) {
	// Preparing data
	$types = array_keys($items);
	$itemServer = 'http://'.$_SERVER['HTTP_HOST'].'/publicimages/items/';
 
	//slotType values and names
	if(isset($_GET['slot'])) {
		switch($_GET['slot']) {
			case 'helmet':
				$slottype = 'head';
				$slottype_name = 'Helmets';
				break;
			case 'sword':
				$slottype = 'sword';
				$slottype_name = 'Swords';
				break;
			case 'distance':
				$slottype = 'distance';
				$slottype_name = 'Distance Weapons';
				break;
			case 'wand':
				$slottype = 'wand';
				$slottype_name = 'Wands & Rods';
				break;
			case 'armor':
				$slottype = 'body';
				$slottype_name = 'Armors';
				break;
			case 'club':
				$slottype = 'club';
				$slottype_name = 'Clubs';
				break;
			case 'ammunition':
				$slottype = 'ammunition';
				$slottype_name = 'Ammunition';
				break;
			case 'book':
				$slottype = 'shield';
				$slottype_name = 'Spellbooks';
				break;
			case 'legs':
				$slottype = 'legs';
				$slottype_name = 'Legs';
				break;
			case 'axe':
				$slottype = 'axe';
				$slottype_name = 'Axes';
				break;
			case 'necklace':
				$slottype = 'necklace';
				$slottype_name = 'Amulets & Necklaces';
				break;
			case 'feet':
				$slottype = 'feet';
				$slottype_name = 'Boots';
				break;
			case 'shield':
				$slottype = 'shield';
				$slottype_name = 'Shields & Spellbooks';
				break;
			case 'backpack':
				$slottype = 'backpack';
				$slottype_name = 'Backpacks';
				break;
			case 'ring':
				$slottype = 'ring';
				$slottype_name = 'Rings';
				break;
			default:
				$slottype_name = 'null';
				break;
		}
	}
 
	// Render HTML
	if(isset($_GET['slot']) && ($slottype_name == 'null')) header("Location:items.php");
	?>
<script type="text/javascript" src="layout/tools/tipped.js"></script>
<link rel="stylesheet" type="text/css" href="layout/tools/tipped.css"/>
<script>
	$(document).ready(function() {
		Tipped.create('.tooltip');
	});
</script>
 	<div id="visual-info"><div class="name">Items <span style="color:#00b142;"><?php if (isset($_GET['slot'])) echo ' ('.$slottype_name.')';?></span></div></div>
		
		<div id="visual-info-center">
		<br><br><br>
	<?php if(empty($_GET['slot'])) { ?>
	<table>
		<tbody>
			<tr> 
                <td style="text-align:center;"><a href="?slot=necklace">Amulets<br><img src="<?php echo $itemServer.'2138.gif'; ?>" /></a></td>			
				<td style="text-align:center;"><a href="?slot=helmet">Helmets<br><img src="<?php echo $itemServer.'10080.gif'; ?>" /></a></td>
				<td style="text-align:center;"><a href="?slot=backpack">Backpacks<br><img src="<?php echo $itemServer.'9774.gif'; ?>" /></a></td>
			</tr>
			<tr>
				<td style="text-align:center;"><a href="?slot=club">Gloves<br><img src="<?php echo $itemServer.'2391.gif'; ?>" /></a></td>
				<td style="text-align:center;"><a href="?slot=armor">Armors<br><img src="<?php echo $itemServer.'10079.gif'; ?>" /></a></td>
				<td style="text-align:center;"><a href="?slot=shield">Shields<br><img src="<?php echo $itemServer.'11202.gif'; ?>" /></a></td>
			</tr>
			<tr>
				<td style="text-align:center;"><a href="?slot=ring">Rings<br><img src="<?php echo $itemServer.'11198.gif'; ?>" /></a></td>
				<td style="text-align:center;"><a href="?slot=legs">Legs<br><img src="<?php echo $itemServer.'10078.gif'; ?>" /></a></td>
				<td style="text-align:center;"><a href="?slot=distance">Distance<br><img src="<?php echo $itemServer.'7430.gif'; ?>" /></a></td>
			</tr>
			<tr>
			<td style="text-align:center;"><a href="?slot=sword">Swords<br><img src="<?php echo $itemServer.'2658.gif'; ?>" /></a></td>
			 <td style="text-align:center;"><a href="?slot=feet">Boots<br><img src="<?php echo $itemServer.'10077.gif'; ?>" /></a></td>
			</tr>
		</tbody>
	</table>
	<?php } else {  ?>
<?php	foreach ($items['item'] as $select) { 

			$attributes = array();
			$extradef = NULL;
			$element = NULL;
				if (!empty($select['id'])) $itemid = $select['id'];
				else $itemid = $select['fromid'];
			
			if (!empty($select['attributes'])) {
				foreach ($select['attributes'] as $att => $value) {
					if($att == 'slotType' || $att == 'weaponType') $slotType = $value;
						if(!empty($slotType) && $slotType == $slottype) $show = true;
						else $show = false;
				}
			}
				
			if($show == true) { ?>
			<tr>
				
				<td>
				<?php
				$desc = 'Nome: '.$select['name'].'';
							  {						
					foreach ($select['attributes'] as $array => $value) {
					$extra = NULL;
					if($value > 0) $extra = '+'; 				 
						switch ($array) {
						case 'weight':
						$desc = ''.$desc.'
<br>Peso: '.intval($value/100).'.'.substr($value, -2).' oz';
						break;
						case 'containerSize':
						$desc = ''.$desc.'
<br>Slots: '.$value.'';
						break;
						case 'armor':
						$desc = ''.$desc.'
<br>Armor: '.$value.'';
						break;
						case 'attack':
						$desc = ''.$desc.'
<br>Atk: '.$value.'';
							if($element != NULL) $desc = ''.$desc.' 
('.$element.')';
						break;
						case 'defense':
						$desc = ''.$desc.'
<br>Def: '.$value.'';
							if($extradef != NULL) $desc = ''.$desc.' 
('.$extradef.')';
						break;
						case 'skillFist':
						$desc = ''.$desc.'
<br>Taijutsu: '.$extra.$value.'';
						break;
						case 'skillAxe':
						$desc = ''.$desc.'
<br>Axe: '.$extra.$value.'';
						break;
						case 'skillSword':
						$desc = ''.$desc.'
<br>Sword: '.$extra.$value.'';
						break;
						case 'skillClub':
						$desc = ''.$desc.'
<br>Glove: '.$extra.$value.'';
						break;
						case 'skillDist':
						$desc = ''.$desc.'
<br>Dist: '.$extra.$value.'';
						break;
						case 'skillShield':
						$desc = ''.$desc.'
<br>Shield: '.$extra.$value.'';
						break;
						case 'range':
						$desc = ''.$desc.'
'.$array.': '.$value.'';
						break;
						case 'shootType':
						$desc = ''.$desc.'
<br>Shoot Type: '.$value.'';
						break;
						case 'hitChance':
						$desc = ''.$desc.'
<br>Hit: '.$extra.$value.'%';
						break;
						case 'magiclevelpoints':
						$desc = ''.$desc.'
<br>Ninjutsu: '.$extra.$value.'';
						break;
						case 'absorbPercentAll':
						$desc = ''.$desc.'
<br>Protection All: '.$extra.$value.'%';
						break;
						case 'speed':
						$desc = ''.$desc.'
<br>Speed: '.$extra.($value/2).'';
						break;
						case 'charges':
						$desc = ''.$desc.'
<br>Charges: '.$value.'';
						break;
						case 'description':
						$desc = ''.$desc.'
<br>Desc: '.$value.'';
						break;					
				    
	}
				}
					if (!empty($itemServer.$itemid)) 
					{
					// if(strpos($select['name'],'N')) {
					// echo'<img style="position:absolute; z-index: 2;" src="'.$itemServer.'normal.png" title="'.$desc.'">';
		
					echo'<img  src="'.$itemServer.$itemid.'.gif" alt = "m" class="tooltip" title="'.$desc.'">';
					// }
					 // else {
   // echo'<img src="'.$itemServer.$itemid.'.gif" alt = "Img" title="'.$desc.'">';
					// }
					}
					}
			?>	<tr>
					
					
<?php
			}
		} ?>

				
	<?php
	}
} else { ?>
	<h1>Items</h1>
	<p>Items have currently not been loaded into the website by the server admin.</p>
<?php }
} else {
	echo 'Items\' page not enabled.';}
	
include 'layout/overall/footer.php'; 
?>
