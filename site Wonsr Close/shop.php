<?php require_once 'engine/init.php';
include 'layout/overall/header.php';

if (isset($_GET['callback']) && $_GET['callback'] === 'processing') {
	echo '<script>alert("Seu pagamento está sendo processado pelo PagSeguro...");</script>';
}

// Import from config:
$shop = $config['shop'];
if ($shop['loginToView'] === true) protect_page();
$loggedin = user_logged_in();

if ($shop['enabled']) {
?>
 <html>
<head>
<style>
body {
	color: white;
}
p {
	color: white;
}
</style>
</head>
<body>
</body>
</html>
<div id="title"><div class="name">Shop Virtual</div></div>
<?php
if ($loggedin === true) {
	if (!empty($_POST['buy']) && $_SESSION['shop_session'] == $_POST['session']) {
		if ($user_znote_data['points'] >= $buy['points']) {
			?><td>Você tem <span style="color:red;"><?php echo (int)($user_znote_data['points'] - $buy['points']); ?></span> pontos. (<a href="buypoints.php">Comprar Pontos</a>).</td><?php
		} else {
			?><td>Você tem <span style="color:red;"><?php echo $user_znote_data['points']; ?></span> pontos. (<a href="buypoints.php">Comprar Pontos</a>).</td><?php
		}
	} else {
		?><td>Você tem <span style="color:red;"><?php echo $user_znote_data['points']; ?></span> pontos. (<a href="buypoints.php">Comprar pontos</a>).</td><?php
	}
	if ($config['shop_auction']['characterAuction']) {
		?>
		<p>Interessado em comprar personagens? <a href="auctionChar.php">página de comprar de personagens!</a></p>
		<?php
	}
} else {
	?><p>Você presisa estar logado para usar a loja.</p><?php
}
// Render a bunch of tables (one for each category)
?>
    <?php include 'layout/overall/menu.php'; ?>

<?php if ($shop['enableShopConfirmation']) { ?>
<script src="http://code.jquery.com/jquery-latest.min.js" type="text/javascript"></script>
<?php }

	// Store current timestamp to prevent page-reload from processing old purchase
	$_SESSION['shop_session'] = time();

} else echo '<h1>Sistema de comprar de pontos desativado.</h1><p>Desculpe, esta funcionalidade esta desativada.</p>';
include 'layout/overall/footer.php'; ?>

