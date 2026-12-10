<?php require_once 'engine/init.php'; include 'layout/overall/header.php'; 
protect_page();
$pagseguro = $config['pagseguro'];

if ($config['pagseguro']['enabled'] == true) {
?>

<center>
<div id="title"><div class="name">Comprar pontos usando: <span style="color:green;">Picpay</span></div></div>
<?php echo "Informe seu nickname e seu login apos o pagamento";?>
<b><a href="https://picpay.me/jeanfersonsp" style="color:#EBA85F;">CODIGO</a>
		<br><br>
	</center>
	<br>
<?php } ?>

<?php include 'layout/overall/footer.php'; ?>