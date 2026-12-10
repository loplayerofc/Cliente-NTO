<?php require_once 'engine/init.php';

protect_page();

include 'layout/overall/header.php'; ?>

<div id="title" style="position:absolute;"><div class="name">Alterar Senha</div></div>
<div style="width: 95%;padding: 30 5;background-color: #1b120dbf;background-repeat: repeat;margin-left: 13px;margin-top: 50px;">

<?php

if (empty($_POST) === false) {
	/* Token used for cross site scripting security */
	if (!Token::isValid($_POST['token'])) {
		$errors[] = 'Token is invalid.';
	}
	
	$required_fields = array('current_password', 'new_password', 'new_password_again');
	
	foreach($_POST as $key=>$value) {
		if (empty($value) && in_array($key, $required_fields) === true) {
			$errors[] = 'Você precisa preencher todos os campos.';
			break 1;
		}
	}
	
	$pass_data = user_data($session_user_id, 'password');
	//$pass_data['password'];
	// $_POST['']
	
	// .3 compatibility
	if ($config['ServerEngine'] == 'TFS_03' && $config['salt'] === true) {
		$salt = user_data($session_user_id, 'salt');
	}
	if (sha1($_POST['current_password']) === $pass_data['password'] || $config['ServerEngine'] == 'TFS_03' && $config['salt'] === true && sha1($salt['salt'].$_POST['current_password']) === $pass_data['password']) {
		if (trim($_POST['new_password']) !== trim($_POST['new_password_again'])) {
			$errors[] = 'Suas novas senhas não coincidem.';
		} else if (strlen($_POST['new_password']) < 6) {
			$errors[] = 'Suas novas senhas devem ter pelo menos 6 caracteres.';
		} else if (strlen($_POST['new_password']) > 100) {
			$errors[] = 'Suas novas senhas devem ter menos de 100 caracteres.';
		}
	} else {
		$errors[] = 'Sua senha atual está incorreta.';
	}
}


if (isset($_GET['success']) && empty($_GET['success'])) {
	echo '<center>Sua senha foi alterada.<br>Você precisará fazer login novamente com a nova senha.';
	echo'</div>';
	echo'<div id="title" style="margin-top: -4;"><div class="name"></div></div>';
	include 'layout/overall/footer.php';
	session_destroy();
	header("refresh:2;url=index.php");
	exit();
} else {
	if (empty($_POST) === false && empty($errors) === true) {
		//Posted the form without errors
		if ($config['ServerEngine'] == 'TFS_02' || $config['ServerEngine'] == 'TFS_10' || $config['ServerEngine'] == 'OTHIRE') {
			user_change_password($session_user_id, $_POST['new_password']);
		} else if ($config['ServerEngine'] == 'TFS_03') {
			user_change_password03($session_user_id, $_POST['new_password']);
		}
		header('Location: changepassword.php?success');
	} else if (empty($errors) === false){
		echo '<font color="red"><b>';
		echo output_errors($errors);
		echo '</b></font>';
	}
	?>

<center>
	<form action="" method="post">
		<ul>
		<li>
			<div class="titulo-menus">
				<br><br>
				<p>Senha Atual</p>
			</div>		
			<input type="password" name="current_password" style="width:38%;margin-bottom: 20px;background-color: #554000;">
		</li>	
		<li>
			<div class="titulo-menus">
				<br><br>
				<p>Nova Senha:</p>
			</div>		
			<input type="password" name="new_password" style="width:38%;margin-bottom: 20px;background-color: #554000;">
		</li>
		<li>
			<div class="titulo-menus">
				<br><br>
				<p>Repita a Senha:</p>
			</div>		
			<input type="password" name="new_password_again" style="width:38%;margin-bottom: 20px;background-color: #554000;">
		</li>
		<li>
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
				<input type="submit" value="Alterar Senha" style="width:40%;">
			</li>
		</ul>
	</form>
	</center>
	</div>
	<div id="title" style="margin-top: -4;"><div class="name"></div></div>
<?php
}
include 'layout/overall/footer.php'; ?>