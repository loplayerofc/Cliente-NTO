<?php require_once 'engine/init.php';
protect_page();
include 'layout/overall/header.php';
?>



	<link rel="stylesheet" type="text/css" href="/bijuus/CSS/style.css">
	<script src="https://ajax.googleapis.com/ajax/libs/jquery/1.7.2/jquery.min.js" type="text/javascript"></script>
	<script type="text/javascript">
		$(document).ready(function(){
		$(".top").click(function(){
		$("html,body").animate({scrollTop: 0},"slow");
		});
		});
	</script>
	<div id="visual-info"><div class="name">Termos de Doação</div></div>
		
		<div id="visual-info-center" style="text-align:center;">
		<br><br><br>
		
<font color="red"> Doação</font><br>
a) O doador está ciente de que trata-se apenas de uma doação, um modo de ajudar a manter o servidor online.<br>
b) O doador está ciente de que quaisquer metodos de doação não poderá ser reembolsado caso já tenha recebido os pontos corretamente.<br>
c) O doador está ciente que a doação é de livre e espontanea vontade, trata-se de um jogo gratuito sem fins lucrativos que se mantem online através de doaçoes<br><br>
<div id="visual-info"></div>	


<?php include 'layout/overall/footer.php'; ?>
