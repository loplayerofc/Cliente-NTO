<?php require_once 'engine/init.php'; include 'layout/overall/header.php'; ?>

<?php 
###### MONSTER LOOT CHECKER ###### 
###### VERSION: 1.5 

$otdir = $config['server_path']; 

// In percent (highest first). 
$rarity = array( 
    'Not Rare'    => 7, 
    'Semi Rare'    => 2, 
    'Rare'        => 0.5, 
    'Very Rare' => 0 
); 
?> 
<script language="javascript"> 
     function toggleVisibility(obj) { 
         var el = document.getElementById('d' + obj.id); 
         var name = obj.innerHTML.substring(4); 
      
         if(el.style.display == 'none') { 
             obj.innerHTML = '[ -]'; 
             el.style.display = 'block'; 
         } else { 
             obj.innerHTML = '[+]'; 
             el.style.display = 'none'; 
         } 
         obj.innerHTML += ' ' + name; 
     } 
 </script>  

<?php 
    if(isset($_GET['lootrate'])) 
        $add = '&lootrate'; 
    echo '<a href="' . htmlspecialchars($_SERVER['PHP_SELF'] . ($add ? '?lootrate' : '')) . '">Hide None</a> | '; 
    echo '<a href="?hidefail' . $add . '">Hide Not Found</a> | '; 
    echo '<a href="?hideempty' . $add . '">Hide Monsters Without Loot</a> | '; 
    echo '<a href="?hideempty&hidefail' . $add . '">Hide All</a> | ';
	echo '<a href="monsters_loot.php">Use Normal Loot Rate</a> | ';
	echo '<a href="?lootrate">Use Server Loot Rate</a>';
?>
<br><br>

<table id="1" class="padraotabela2">
	<div id="title"><div class="name">Ofertas dos Jogadores</div></div>
        <tr class="yellow">
                <td>Imagem:</td>
                <td>Monster:</td>
				<td>Loot:</td>
        </tr>
 
<?php
 
	$items = simplexml_load_file($otdir . '/data/items/items.xml') or die('<b>Could not load items!</b>'); 
	foreach($items->item as $v) 
		$itemList[(int)$v['id']] = $v['name']; 
     
	if(isset($_GET['lootrate'])) { 
		$config = parse_ini_file($otdir . '/config.lua'); 
		$lootRate = $config['rate_loot']; 
	} 
 
	$monsters = simplexml_load_file($otdir . '/data/monster/monsters.xml') or die('<b>Could not load monsters!</b>'); 
	foreach($monsters->monster as $monster) { 
		$loot = simplexml_load_file($otdir . '/data/monster/' . $monster['file']); 
		
		if($loot) {
 if($item = $loot->loot->item) { 
					$level = 0;
			echo '<tr>';
            echo '<td>img</td>';
			echo '<td>'. $monster['name'] .'</td>';
			echo '<td>';
    foreach($item as $test) { 
        $chance = $test['chance']; 
        if(!$chance) 
            $chance = $test['chance1']; 

       printLoot($level, $test['id'], $test['countmax'], $chance); 
        foreach($test as $k => $v) 
            addLoot($v->item, $level + 1); 
    }			
			echo '</td>';
				echo '</tr>';
			}
		} 			}				
                ?>
</table>
<?php			

// function RareColor($name){
// $rest = substr("$name",0,3);
// $color = '';
// if (($rest) == '[N]'){
// $color = '01DF01';
// }
// if (($rest) == '[R]'){
// $color = '2E64FE';
// }
// if (($rest) == '[E]'){
// $color = 'CC2EFA';
// }
// if (($rest) == '[L]'){
// $color = 'FFFFFF';
// }
// return $color;
// }
function printLoot($level, $itemid, $count, $chance) { 
$itemServer = 'http://'.$_SERVER['HTTP_HOST'].'/publicimages/items/';
  global $itemList, $rarity; 
    $chance /= 1000; 
    if(isset($_GET['lootrate'])) { 
        global $lootRate; 
        $chance *= $lootRate; 
    }
$desc = '';
$desc = ''.$desc.''.$itemList[(int)$itemid].'';
$desc = ''.$desc.'
Chance: '.$chance.'';
$desc = ''.$desc.'
Count Max: '.($count ? $count : 1).'';


	 
    foreach($rarity as $lootRarity => $percent){ 
        if($chance >= $percent) {
		 echo str_repeat("... ", $level) . '' . ($count ? $count : 1) . '<img  src="'.$itemServer.(int)$itemid.'.gif" alt = "img" title="'.$desc.'">';          
		 // echo str_repeat("... ", $level) . '<u>' . ($count ? $count : 1) . '</u> <span style="color: #7878FF; font-weight: bold;">' . $itemList[(int)$itemid] . '<br>';          
            // echo str_repeat("... ", $level) . '<span style="color: #'.RareColor($itemList[(int)$itemid]).'; font-weight: bold;">' . $itemList[(int)$itemid] . '<br>'; 
            break; 
        } 
    } 
} 
?> 
<?php include 'layout/overall/footer.php'; ?>
