<?php require_once 'engine/init.php';
protect_page();
include 'layout/overall/header.php';

?>


<div id="visual-info"><div class="name">Vocação do dia</div></div>
<div id="visual-info-center">
		<br><br><br>
<?php
$light = '#EBF8FF';
$dark = '#070707';
{
echo '
<div>
 <br> 
 
<h1><font color=#FE9A2E><b _moz-rs-heading="">Como funciona?<br></font></h1></b> 
<b> Todos os dias às 00:00 uma vocação é escolhida aleatóriamente pelo jogo.</br><br>
 
<h1><font color=#FE9A2E><b _moz-rs-heading="">Qual a vantagem da vocação do dia?<br></font></h1></b> 
<b> Todos os players que jogarem com a vocação do dia, terão seu ninjutsu aumentado em 30, até o momento da proxima vocação.</br>
<br> 
<h1><font color=#FE9A2E><b _moz-rs-heading="">Ex:<br></font></h1></b>
<h1><font color=#FE9A2E><b>Vocação do dia : </font><font color=#F2720A>Naruto<br><br></font></h1></b> 
<b> Se um player com personagem <font color=#F2720A>Naruto</font> logar, ele receberá 30 pontos de skill ninjutsu.</br><br>   
</div>
';
}
?>

</div>
	<div id="visual-info"></div>	

<?php
include 'layout/overall/footer.php'; ?>
