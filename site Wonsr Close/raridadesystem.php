<?php require_once 'engine/init.php';
protect_page();
include 'layout/overall/header.php';

?>

<div id="visual-info"><div class="name">Raridade System</div></div>
<div id="visual-info-center">
<br><br>
                <?php
                echo '<tr class="special">';
				echo '<font color="#FF0040" size=3><br><td><td><td>Sistema disponivel apenas em helmets, armors, legs e boots!</font>';
				echo '<font color="#FE9A2E" size=3><br><br>O que é?</font>';
				echo '<br>É um sistema baseado em um mesmo item de quatro formas diferentes <span style="color: #01DF01;">[N](Normal)</span>, <span style="color: #2E64FE;">[R](Rare)</span>, <span style="color: #CC2EFA;">[E](Epic)</span>, <span style="color: #FFFFFF;">[L](Legendary)</span>.<br><br>';
				 echo '<td><img src="'.$config['site_url'].'/publicimages/items/12441.gif" title="[N]Minato Yondaime Tunic"></td>     ';
				 echo '<td><img src="'.$config['site_url'].'/publicimages/items/13556.gif" title="[R]Minato Yondaime Tunic"></td>     ';
				 echo '<td><img src="'.$config['site_url'].'/publicimages/items/13557.gif" title="[E]Minato Yondaime Tunic"></td>     ';
				 echo '<td><img src="'.$config['site_url'].'/publicimages/items/13558.gif" title="[L]Minato Yondaime Tunic"></td>';
				
				echo '<font color="#FE9A2E" size=3><br><br>Como funciona?</font>';
				echo '<br>Items com uma raridade maior que a normal, possuem status mais alto em relaçâo ao estagio anterior.';
				echo '<font color="FFBF00" size=2><br>Ex: </font>';
				echo '<font color="#01DF01">[N]Admin Tunic: +1 All Skills, </font>';
				echo '<font color="#2E64FE">[R]Admin Tunic: +2 All Skills, </font>';
				echo '<font color="#CC2EFA">[E]Admin Tunic: +3 All Skills, </font>';
				echo '<font color="#FFFFFF">[L]Admin Tunic: +4 All Skills.</font>';
				
				
				echo '<font color="#FE9A2E" size=3><br><br>Como obter as raridades?</font>';
				echo '<font color="FFBF00" size=2><br>Items de Quests: </font>';
				echo 'Todos os items de quests podem vim aleatoriamente em uma das 4 formas, so depende da sua sorte';
				echo '<font color="FFBF00" size=2><br>Items de Donate: </font>';
				echo 'Assim como no sistema de quests, após comprar 1 item ele pode vim aleatoriamente em uma das 4 formas, so depende da sua sorte';
				echo '<font color="FFBF00" size=2><br>Items de Loot: </font>';
				echo 'Da mesma forma que os de quests, todos os items de loot podem vim aleatoriamente em uma das 4 formas, so depende da sua sorte.';
			
                echo '<td>';
				
                ?>
		</div>
	<div id="visual-info"></div>				
 
<?php
include 'layout/overall/footer.php'; ?>