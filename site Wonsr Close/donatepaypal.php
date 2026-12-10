<?php require_once 'engine/init.php'; include 'layout/overall/header.php'; 
protect_page();

if ($config['pagseguro']['enabled'] == true) {
?>
<center>
<div id="title"><div class="name">Comprar pontos usando: <span style="color:green;">Paypal</span></div></div>
<form action="https://www.paypal.com/donate" method="post" target="_top">
<input type="hidden" name="hosted_button_id" value="9K6YSEDDT5WL8" />
<input type="image" src="https://www.paypalobjects.com/en_US/i/btn/btn_donateCC_LG.gif" border="0" name="submit" title="PayPal - The safer, easier way to pay online!" alt="Donate with PayPal button" />
<img alt="" border="0" src="https://www.paypal.com/en_BR/i/scr/pixel.gif" width="1" height="1" />
</form>
	</center>
	<br>
<?php } ?>

<?php include 'layout/overall/footer.php'; ?>