<?php require_once 'engine/init.php';
protect_page();
include 'layout/overall/header.php';

?>


<div id="visual-info"><div class="name">Anti-Red</div></div>
		
		<div id="visual-info-center">
		<br><br>
<?php
$light = '#EBF8FF';
$dark = '#070707';
{
echo '
<div>
 <br> 
 
<h1><font color=#FE9A2E><b _moz-rs-heading="">Como funciona?<br></font></h1></b> 
<b><br> No lado superior direito do seu cliente possui uma kunai, quando estiver vermelha seu pvp estara ligado e voce podera fragar, se estiver branca, seu pvp estara desligado e voce evita algum trap red.</br>
 </font>
 
<br>  
</div>
';
}
?>
	<table width=50%  cellpadding="1" cellspacing="1"><tr align="center"> 
	<td><?php echo'<img src="http://127.0.0.1/publicimages/sistemas/pvptodo.png" alt="Locazição" title="Localizção">'?></td>
	<td><?php echo'<img src="http://127.0.0.1/publicimages/sistemas/pvpoff.png" alt="PvP Off" title="PvP Desativado">'?></td>
	<td><?php echo'<img src="http://127.0.0.1/publicimages/sistemas/pvpon.png" alt="PvP On" title="PvP Ativado">'?></td>
	</tr><tr align="center"> 
    </table></td>
	</div>
	<div id="visual-info"></div>
<?php
include 'layout/overall/footer.php'; ?>
