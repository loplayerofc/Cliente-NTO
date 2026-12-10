<?php require_once 'engine/init.php'; include 'layout/overall/header.php'; 
protect_page();
$pagseguro = $config['pagseguro'];

if ($config['pagseguro']['enabled'] == true) {
?>

<center>
<div id="title"><div class="name">Comprar pontos usando: <span style="color:green;">Mercado Pago</span></div></div>
<?php echo "Envie o saldo para o gmail: jeffersonsp2000@gmail.com";?>
		<br><?php echo "Envie o comprovante para : wonsr2019@gmail.com";?>
		<br>
		<?php echo "Informe seu nickname e seu login apos o pagamento";?>
		<br>
	</center>
	<br>
<?php } ?>

<?php include 'layout/overall/footer.php'; ?>