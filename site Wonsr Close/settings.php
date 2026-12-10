<?php
require_once 'engine/init.php';
protect_page();
include 'layout/overall/header.php';
require_once('config.countries.php');

?>
<div id="title" style="position:absolute;"><div class="name">Configurações</div></div>
<div style="width: 95%;padding: 30 5;background-color: #1b120dbf;background-repeat: repeat;margin-left: 13px;margin-top: 50px;">
<?php

if (empty($_POST) === false) {
	// $_POST['']
	/* Token used for cross site scripting security */
	if (!Token::isValid($_POST['token'])) {
		$errors[] = 'O token é inválido.';
	}
	$required_fields = array('new_email', 'new_flag');
	foreach($_POST as $key=>$value) {
		if (empty($value) && in_array($key, $required_fields) === true) {
			$errors[] = 'Você precisa preencher todos os campos.';
			break 1;
		}
	}

	if (empty($errors) === true) {
		if (filter_var($_POST['new_email'], FILTER_VALIDATE_EMAIL) === false) {
			$errors[] = 'Um endereço de e-mail válido é necessário.';
		} else if (user_email_exist($_POST['new_email']) === true && $user_data['email'] !== $_POST['new_email']) {
			$errors[] = 'Esse endereço de email já esta em uso.';
		}
	}
}

if (isset($_GET['success']) === true && empty($_GET['success']) === true) {
	echo '<center><font size="3px">Suas configurações foram atualizadas.</font></center>';
	echo'</div>';
	echo'<div id="title" style="margin-top: -4;"><div class="name"></div></div>';
} else {
	if (empty($_POST) === false && empty($errors) === true) {
		$update_data = array(
			'email' => $_POST['new_email'],
		);

		$update_znote_data = array(
			'flag' => getValue($_POST['new_flag']),
		);

		user_update_account($update_data);
		user_update_znote_account($update_znote_data);
		header('Location: settings.php?success');
		exit();

	} else if (empty($errors) === false) {
		echo output_errors($errors);
	}
	?>

<center>
	<form action="" method="post">
		<ul>
		<li>
			<div class="titulo-menus">
				<br><br>
				<p>Email:</p>
			</div>		
			<input type="email" name="new_email" style="width:38%;margin-bottom: 20px;background-color: #554000;" value="<?php echo $user_data['email']; ?>">
		</li>
			<li>
			<div class="titulo-menus">
				<br><br>
				<p>País:</p>
			</div>	
				<select name="new_flag" id="flag_select" style="width:38%;margin-bottom: 20px;background-color: #554000;">
					<option value="">(Por favor escolha)</option>
					<?php
					foreach(array('pl', 'se', 'br', 'us', 'gb', ) as $c)
						echo '<option value="' . $c . '">' . $config['countries'][$c] . '</option>';

						echo '<option value="">----------</option>';
						foreach($config['countries'] as $code => $c)
							echo '<option value="' . $code . '"' . (isset($user_znote_data['flag']) && $user_znote_data['flag'] == $code ? ' selected' : '') . '>' . $c . '</option>';
					?>
				</select>
			</li>
			<?php
			if ($config['use_captcha']) {
				?>
				<li>
					 <div class="g-recaptcha" data-sitekey="<?php echo $config['captcha_site_key']; ?>"></div>
				</li>
				<?php
			}
			
				/* Form file */
				Token::create();
			?>
			<li>
				<input type="submit" value="Atualizar Configurações" style="width:40%;">
			</li>
		</ul>
	</form>
	</center>
</div>
<div id="title" style="margin-top: -4;"><div class="name"></div></div>
<?php
}
include 'layout/overall/footer.php';
?>
