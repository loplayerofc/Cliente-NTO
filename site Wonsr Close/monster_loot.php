<?php require_once 'engine/init.php'; include 'layout/overall/header.php'; ?>

<script type="text/javascript" src="layout/tools/tipped.js"></script>
<link rel="stylesheet" type="text/css" href="layout/tools/tipped.css"/>
<script>
	$(document).ready(function() {
		Tipped.create('.tooltip');
	});
</script>

<table id="1" class="padraotabela2">
	<div id="title"><div class="name">Monstros</div></div>
        <tr class="yellow">
                <td>Imagem:</td>
                <td>Monster:</td>
				<td>Health:</td>
				<td>Exp:</td>
				<td>Loot:</td>
        </tr>
 
<?php
 
	$items = simplexml_load_file('engine/XML/items.xml') or die('<b>Could not load items!</b>'); 
	foreach($items->item as $v) 
		$itemList[(int)$v['id']] = $v['name']; 
     
	if(isset($_GET['lootrate'])) { 
		$config = parse_ini_file('engine/XML/config.lua'); 
		$lootRate = $config['rate_loot']; 
	} 
 
	$monsters = simplexml_load_file('engine/XML/monster/monsters.xml') or die('<b>Could not load monsters!</b>'); 
	foreach($monsters->monster as $monster) { 
		$loot = simplexml_load_file('engine/XML/monster/' . $monster['file']); 
		
		if($loot) {
 if($item = $loot->loot->item) { 
					$level = 0;
			echo '<tr>';
           
		 foreach($loot->look as $monsterinfo){echo '<td><img  src="'.$config['images']['outfits'].'/'.$monsterinfo['type'].'.png" alt = "m" title="outfit"></td>';
			echo '<td>'. $monster['name'] .'</td>';   
    foreach($loot->health as $monsterinfo)	 {echo '<td>'; echo $monsterinfo['max']; echo '</td>';}
  echo '<td>'; echo $loot['experience']; echo '</td>'; 
  echo '<td>';
    foreach($item as $monsterinfo) { 
        $chance = $monsterinfo['chance']; 
        if(!$chance) 
            $chance = $monsterinfo['chance1']; 

$desc = '';
$desc = ''.$desc.''.$itemList[(int)$monsterinfo['id']].'';
$desc = ''.$desc.'<br>Chance: '.($chance/1000).'%';
$desc = ''.$desc.'<br>Count Max: '.($monsterinfo['countmax'] ? $monsterinfo['countmax'] : 1).'';

echo str_repeat("... ", $level) . '<img  src="'.$config['images']['itemsInfo'].'/'.$monsterinfo['id'].'.gif" class="tooltip" alt = "'.$itemList[(int)$monsterinfo['id']].'" width="32" height="32" border="0" title="'.$desc.'">';    

   } echo '</td>';
		
		 }
	
			
				echo '</tr>';
			}
		} 			}				
                ?>
</table>

<?php include 'layout/overall/footer.php'; ?>
