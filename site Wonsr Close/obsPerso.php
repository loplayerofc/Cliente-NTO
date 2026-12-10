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
	<div id="visual-info"><div class="name">Informação</div></div>
		
		<div id="visual-info-center">
		<br><br>
Estas informações ainda estão desativadas




<?php
include 'layout/overall/footer.php'; ?>
