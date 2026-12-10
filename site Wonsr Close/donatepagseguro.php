<?php require_once 'engine/init.php'; include 'layout/overall/header.php'; 
protect_page();

$name = $user_data['name'];

if ($config['pagseguro']['enabled'] == true) {
?>

<div id="title"><div class="name">Comprar pontos usando: <span style="color:green;">PagSeguro</span></div></div>

		<form target="pagseguro" method="post" action="dntpagseguro.php">
			<input type="hidden" name="reference" value="<?php echo (int)$session_user_id; ?>">
			<table width="100%" class="table table-striped table-bordered table-condensed padraotabela">

				<tbody>
					<tr id="">
						<td width="50%">Sua conta:</td>
						<td><strong><?php echo $user_data['name'];?></strong></td>
					</tr>
					<tr id="">
						<td width="50%">Pontos:</td>
						<td><input name="itemCount" type="number" min="1" size="1" maxlength="5" value="1"></td>
					</tr>
					<tr id="">
						<td colspan="2">
							<center><input class="enviarformu" type="submit" value="Finalizar doação com PagSeguro" name="Finalizar"/></center>
						</td>
					</tr>
				</tbody>
			</table>
		</form>
		<b><span style="color:#ff0000;">OBS:</span></b><span style="color:#CFCFCF;"> Os pontos serão entregues <b>automaticamente</b> logo após a <u>aprovação</ u> feita pelo PagSeguro.</span><?php } ?>

<?php include 'layout/overall/footer.php'; ?>