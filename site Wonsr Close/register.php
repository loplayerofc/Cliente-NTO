<?php
require_once 'engine/init.php';
logged_in_redirect();
include 'layout/overall/header.php';
require_once('config.countries.php');

if (empty($_POST) === false) {
	// $_POST['']
	$required_fields = array('username', 'password', 'password_again', 'email', 'selected');
	foreach($_POST as $key=>$value) {
		if (empty($value) && in_array($key, $required_fields) === true) {
			$errors[] = 'Você precisa preencher todos os campos.';
			break 1;
		}
	}

	// check errors (= user exist, pass long enough
	if (empty($errors) === true) {
		/* Token used for cross site scripting security */
		if (!Token::isValid($_POST['token'])) {
			$errors[] = 'O token é inválido.';
		}

		if ($config['use_captcha']) {
			if(!verifyGoogleReCaptcha($_POST['g-recaptcha-response'])) {
				$errors[] = "Por favor, confirme que você não é um robô.";
			}
		}

		if (user_exist($_POST['username']) === true) {
			$errors[] = 'Desculpe, esse nome de usuário já existe.';
		}

		// Don't allow "default admin names in config.php" access to register.
		$isNoob = in_array(strtolower($_POST['username']), $config['page_admin_access']) ? true : false;
		if ($isNoob) {
			$errors[] = 'Este nome de conta está bloqueado para registro.';
		}
		if ($config['ServerEngine'] !== 'OTHIRE' && $config['client'] >= 830) {
		    if (preg_match("/^[a-zA-Z0-9]+$/", $_POST['username']) == false) {
		        $errors[] = 'O nome da sua conta pode conter apenas caracteres a-z, A-Z e 0-9.';
		    }
		} else {
		    if (preg_match("/^[0-9]+$/", $_POST['username']) == false) {
		        $errors[] = 'Sua conta pode conter apenas os números de 0 a 9.';
		    }
		    if ((int)$_POST['username'] < 100000 || (int)$_POST['username'] > 999999999) {
		        $errors[] = 'O número da sua conta deve ter um valor entre 6 e 8 números.';
		    }
		}
		// name restriction
		$resname = explode(" ", $_POST['username']);
		foreach($resname as $res) {
			if(in_array(strtolower($res), $config['invalidNameTags'])) {
				$errors[] = 'Seu nome de usuário contém uma palavra restrita.';
			}
			else if(strlen($res) == 1) {
				$errors[] = 'Palavras muito curtas em seu nome.';
			}
		}
		if (strlen($_POST['username']) > 32) {
			$errors[] = 'O nome da sua conta deve ter menos de 33 caracteres.';
		}
		// end name restriction
		if (strlen($_POST['password']) < 6) {
			$errors[] = 'Sua senha deve ter pelo menos 6 caracteres.';
		}
		if (strlen($_POST['password']) > 100) {
			$errors[] = 'Sua senha deve ter menos de 100 caracteres.';
		}
		if ($_POST['password'] !== $_POST['password_again']) {
			$errors[] = 'Suas senhas não coincidem.';
		}
		if (filter_var($_POST['email'], FILTER_VALIDATE_EMAIL) === false) {
			$errors[] = 'Um endereço de e-mail válido é necessário.';
		}
		if (user_email_exist($_POST['email']) === true) {
			$errors[] = 'Esse endereço de email já esta em uso.';
		}
		if ($_POST['selected'] != 1) {
			$errors[] = 'Você só pode ter uma conta se aceitar as regras.';
		}
		if (validate_ip(getIP()) === false && $config['validate_IP'] === true) {
			$errors[] = 'Falha ao reconhecer o seu endereço IP. (Não é um endereço IPv4 válido).';
		}
	        if (strlen($_POST['flag']) < 1) {
                        $errors[] = 'Por favor, escolha o país.';
                }
	}
}

?>
<div id="title" style="position:absolute;"><div class="name">Registrar-se</div></div>
<div style="width: 95%;padding: 30 5;background-color: #1b120dbf;background-repeat: repeat;margin-left: 13px;margin-top: 50px;">
<?php
if (isset($_GET['success']) && empty($_GET['success'])) {
	if ($config['mailserver']['register']) {
		?>
		<h1>Autenticação de e-mail necessária</h1>
		<p>Enviámos um email com um link de ativação para o seu endereço de email enviado.</p>
		<p>Se você não conseguir encontrar o e-mail dentro de 5 minutos, verifique seu <strong>caixa de entrada de lixo eletrônico / lixo (filtro de spam)</strong> pois pode estar mal alocado lá.</p>
		<?php
	} else echo 'Parabéns! Sua conta foi criada. Agora você pode fazer login para criar um personagem.';
} elseif (isset($_GET['authenticate']) && empty($_GET['authenticate'])) {
	// Authenticate user, fetch user id and activation key
	$auid = (isset($_GET['u']) && (int)$_GET['u'] > 0) ? (int)$_GET['u'] : false;
	$akey = (isset($_GET['k']) && (int)$_GET['k'] > 0) ? (int)$_GET['k'] : false;
	// Find a match
	$user = mysql_select_single("SELECT `id`, `active` FROM `znote_accounts` WHERE `account_id`='$auid' AND `activekey`='$akey' LIMIT 1;");
	if ($user !== false) {
		$user = (int) $user['id'];
		$active = (int) $user['active'];
		// Enable the account to login
		if ($active == 0) {
			mysql_update("UPDATE `znote_accounts` SET `active`='1' WHERE `id`= $user LIMIT 1;");
		}
		echo '<center><h1>Parabéns!</h1> <p>Sua conta foi criada. Agora você pode fazer <a href"#">login</a> para criar um personagem.</p><center>';
		echo'</div>';
		echo'<div id="title" style="margin-top: -4;"><div class="name"></div></div>';
		include 'layout/overall/footer.php';
	} else {
		echo '<center><h1>Falha na autenticação</h1> <p>O link de ativação está incorreto ou sua conta já está ativada.</p></center>';
		echo'</div>';
		echo'<div id="title" style="margin-top: -4;"><div class="name"></div></div>';
		include 'layout/overall/footer.php';
	}
} else {
	if (empty($_POST) === false && empty($errors) === true) {
		if ($config['log_ip']) {
			znote_visitor_insert_detailed_data(1);
		}

		//Register
		if ($config['ServerEngine'] !== 'OTHIRE') {
			$register_data = array(
				'name'		=>	$_POST['username'],
				'password'	=>	$_POST['password'],
				'email'		=>	$_POST['email'],
				'created'	=>	time(),
				'ip'		=>	getIPLong(),
				'flag'		=> 	$_POST['flag'],
				'premdays'		=> 	3
			);
		} else {
			$register_data = array(
				'id'		=>	$_POST['username'],
				'password'	=>	$_POST['password'],
				'email'		=>	$_POST['email'],
				'created'	=>	time(),
				'ip'		=>	getIPLong(),
				'flag'		=> 	$_POST['flag'],
				'premdays'		=> 	3
			);			
		}	

		user_create_account($register_data, $config['mailserver']);
		if (!$config['mailserver']['debug']) header('Location: register.php?success');
		exit();
		//End register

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
				<p>Nome da conta:</p>
			</div>		
			<input type="text" name="username" style="width:38%;margin-bottom: 20px;">
		</li>	
		<li>
			<div class="titulo-menus">
				<br><br>
				<p>Senha:</p>
			</div>		
			<input type="password" name="password" style="width:38%;margin-bottom: 20px;">
		</li>
		<li>
			<div class="titulo-menus">
				<br><br>
				<p>Repita a Senha:</p>
			</div>		
			<input type="password" name="password_again" style="width:38%;margin-bottom: 20px;">
		</li>
		<li>
			<div class="titulo-menus">
				<br><br>
				<p>Email:</p>
			</div>		
			<input type="email" name="email" style="width:38%;margin-bottom: 20px;">
		</li>
			<li>
			<div class="titulo-menus">
				<br><br>
				<p>País:</p>
			</div>	
				<select name="flag" style="width:38%;margin-bottom: 20px;background-color: ;">
					<option value="">(Por favor Selecione)</option>
					<?php
					foreach(array('pl', 'se', 'br', 'us', 'gb', ) as $c)
						echo '<option value="' . $c . '">' . $config['countries'][$c] . '</option>';

						echo '<option value="">----------</option>';
						foreach($config['countries'] as $code => $c)
							echo '<option value="' . $code . '">' . $c . '</option>';
					?>
				</select>
			</li>
			<li>
						<div class="titulo-menus">
				<br><br>
				<p>Regras:</p>
			</div>
				<font size="2" color="#b38f00">Você concorda em seguir as <a>regras</a> do servidor?<br></font>
				<select name="selected" style="width:38%;margin-bottom: 20px;">
				  <option value="0">Não sou capaz de opinar...</option>
				  <option value="1">Sim.</option>
				  <option value="2">Não.</option>
				</select>
			</li>
						<?php
			if ($config['use_captcha']) {
				?>
			<li>
				<div class="titulo-menus">
					<br><br>
					<p>Tu é?:</p>
				</div>	
				<br>
				<div class="g-recaptcha" data-sitekey="<?php echo $config['captcha_site_key']; ?>"></div>
				<br>				
			</li>
				<?php
			}
			?>
			<?php
				/* Form file */
				Token::create();
			?>
			<li>
				<input type="submit" value="Criar Conta" style="width:40%;">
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
