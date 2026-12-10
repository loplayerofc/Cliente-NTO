<?php require_once 'engine/init.php';
protect_page();
include 'layout/overall/header.php'; 
#region CANCEL CHARACTER DELETE
$undelete_id = @$_GET['cancel_delete_id'];
if($undelete_id) {
	$undelete_id = (int)$undelete_id;
	$undelete_q1 = mysql_select_single('SELECT `character_name` FROM `znote_deleted_characters` WHERE `done` = 0 AND `id` = ' . $undelete_id . ' AND `original_account_id` = ' . $session_user_id . ' AND NOW() < `time`');
	if($undelete_q1) {
		mysql_delete('DELETE FROM `znote_deleted_characters` WHERE `id` = ' . $undelete_id);
		echo 'Pending delete of ' . $undelete_q1['character_name'] . ' has been successfully cancelled.<br/>';
	}
}
#endregion
if (!empty($_POST['cancel'])) {
$id_offer = (int)$_POST['cancel'];
$offer = mysql_select_single("SELECT `owner_new`,`owner_old`,`char_name`,`char_id`, `trade` FROM `auction_char` WHERE `offer_id`='$id_offer';");
if ($offer && ($offer['trade']) == 0){
cancel_char_sell($id_offer,$offer['char_id'],$offer['owner_old']);
echo '<font color="green" size="4">Você cancelou a venda do seu personagem</font> <font color="red" size="4">' . $offer['char_name'] . '</font>';
}
else {if ($offer['trade'] == 1){echo '<font color="green" size="4">O personagem ' . $offer['char_name'] . ' ja foi vendido</font>';}}
}
// Variable used to check if main page should be rendered after handling POST (Change comment page)
$render_page = true;

// Handle POST
if (!empty($_POST['selected_character'])) {
	if (!empty($_POST['action'])) {
		// Validate token
		if (!Token::isValid($_POST['token'])) {
			exit();
		}
		// Sanitize values
		$action = getValue($_POST['action']);
		$char_name = getValue($_POST['selected_character']);

		// Handle actions
		switch($action) {
			// Change character comment PAGE2 (Success).
			case 'update_comment':
				if (user_character_account_id($char_name) === $session_user_id) {
					user_update_comment(user_character_id($char_name), getValue($_POST['comment']));
					echo 'Comentário atualizado com sucesso.';
				}
				break;
			// end

			// Hide character
			case 'toggle_hide':
				$hide = (user_character_hide($char_name) == 1 ? 0 : 1);
				if (user_character_account_id($char_name) === $session_user_id) {
					user_character_set_hide(user_character_id($char_name), $hide);
				}
				break;
			// end

			// DELETE character
			case 'delete_character':
				if (user_character_account_id($char_name) === $session_user_id) {
					$charid = user_character_id($char_name);
					if ($charid !== false) {
						if ($config['ServerEngine'] === 'TFS_10') {
							if (!user_is_online_10($charid)) {
								if (guild_leader_gid($charid) === false) user_delete_character_soft($charid);
								else echo 'O personagem é o líder de uma guilda; você deve dissolver a guilda ou mudar de liderança antes de excluir o personagem.';
							} else echo 'Character must be offline first.';
						} else {
							$chr_data = user_character_data($charid, 'online');
							if ($chr_data['online'] != 1) {
								if (guild_leader_gid($charid) === false) user_delete_character_soft($charid);
								else echo 'O personagem é o líder de uma guilda; você deve dissolver a guilda ou mudar de liderança antes de excluir o personagem.';
							} else echo 'O personagem deve estar offline primeiro.';
						}
					}
				}
				break;
			// end

			// CHANGE character name
			case 'change_name':
				$oldname = $char_name;
				$newname = isset($_POST['newName']) ? getValue($_POST['newName']) : '';

				$player = false;
				if ($config['ServerEngine'] === 'TFS_10') {
					$player = mysql_select_single("SELECT `id`, `account_id` FROM `players` WHERE `name` = '$oldname'");
					$player['online'] = (user_is_online_10($player['id'])) ? 1 : 0;
				} else $player = mysql_select_single("SELECT `id`, `account_id`, `online` FROM `players` WHERE `name` = '$oldname'");

				// Check if user is online
				if ($player['online'] == 1) {
					$errors[] = 'O personagem deve estar offline primeiro.';
				}

				// Check if player has bough ticket
				$accountId = $player['account_id'];
				$order = mysql_select_single("SELECT `id`, `account_id` FROM `znote_shop_orders` WHERE `type`='4' AND `account_id` = '$accountId' LIMIT 1;");
				if ($order === false) {
					$errors[] = 'Não encontrou nenhum bilhete de mudança de nome, compre-o em nossa <a href="shop.php">loja!</a>';
				}

				// Check if player and account matches
				if ($session_user_id != $accountId || $session_user_id != $order['account_id']) {
					if (empty($errors)) {
						$errors[] = 'Falha ao sincronizar sua conta. :|';
					}
				}

				$newname = validate_name($newname);
				if ($newname === false) {
					$errors[] = 'Seu nome não pode conter mais de 2 palavras.';
				} else {
					if (empty($newname)) {
						$errors[] = 'Por favor insira um nome!';
					} else if (user_character_exist($newname) !== false) {
						$errors[] = 'Desculpe, esse nome de personagem já existe.';
					} else if (!preg_match("/^[a-zA-Z_ ]+$/", $newname)) {
						$errors[] = 'Seu nome pode conter apenas a-z, A-Z e espaços.';
					} else if (strlen($newname) < $config['minL'] || strlen($newname) > $config['maxL']) {
						$errors[] = 'O nome do seu personagem deve estar entre ' . $config['minL'] . ' - ' . $config['maxL'] . ' caracteres.';
					} else if (!ctype_upper($newname{0})) {
						$errors[] = 'A primeira letra de um nome deve ser uma letra maiúscula!';
					}

					// name restriction
					$resname = explode(" ", $_POST['newName']);
					foreach($resname as $res) {
						if(in_array(strtolower($res), $config['invalidNameTags'])) {
							$errors[] = 'Seu nome de usuário contém uma palavra restrita.';
						} else if(strlen($res) == 1) {
							$errors[] = 'Palavras muito curtas em seu nome.';
						}
					}
				}

				if (!empty($newname) && empty($errors)) {
					echo 'Você alterou o nome do seu personagem para ' . $newname . '.';
					mysql_update("UPDATE `players` SET `name`='$newname' WHERE `id`='".$player['id']."' LIMIT 1;");
					mysql_delete("DELETE FROM `znote_shop_orders` WHERE `id`='".$order['id']."' LIMIT 1;");

				} else if (!empty($errors)) {
					echo '<font color="red"><b>';
					echo output_errors($errors);
					echo '</b></font>';
				}

				break;
			// end

// Sell character 
			case 'sell_char':
				$valor = isset($_POST['preco']) ? getValue($_POST['preco']) : 0;

				$player = false;
				if ($config['ServerEngine'] === 'TFS_10') {
					$player = mysql_select_single("SELECT `id`, `account_id` FROM `players` WHERE `name` = '$char_name'");
					$player['online'] = (user_is_online_10($player['id'])) ? 1 : 0;
				} else $player = mysql_select_single("SELECT `id`, `account_id`, `online`, `level`, `vocation` FROM `players` WHERE `name` = '$char_name'");

				// Check if user is online
				if ($player['online'] == 1) {
					$errors[] = 'O personagem deve estar offline primeiro.';
				}

				// Check if player has bough ticket
				$accountId = $player['account_id'];
				$nivel = $player['level'];
				$voc = $player['vocation'];
				$playid = $player['id'];
				// $order = mysql_select_single("SELECT `id`, `account_id` FROM `znote_shop_orders` WHERE `type`='12' AND `account_id` = '$accountId' LIMIT 1;");
				// if ($order === false) {
					// $errors[] = 'Não encontrou nenhum bilhete de mudança de nome, compre-o em nossa <a href="shop.php">loja!</a>';
				// }

				// Check if player and account matches
				// if ($session_user_id != $accountId || $session_user_id != $order['account_id']) {
					// if (empty($errors)) {
						// $errors[] = 'Falha ao sincronizar sua conta. :|';
					// }
				// }

				if ($valor < 10) {
					$errors[] = 'Valor minimo 10 pontos.';
				}
				$check= mysql_select_single("SELECT `trading` FROM `players` WHERE `id`='$playid';");
				if ($check['trading'] == 1) {
					$errors[] = 'O personagem '.$char_name.' ja foi colocado à venda.';
				}
				if (empty($errors)) {
					echo '<font color="green" size="4">Você colocou seu personagem <font color="red" size="4">' . $char_name . '</font> a venda por <font color="red" size="4">' . $valor . '</font> pontos.</font>';
					mysql_update("UPDATE `players` SET `trading`= '1' WHERE `id`='$playid' LIMIT 1;");
                    mysql_update("UPDATE `players` SET `account_id` = '1' WHERE `id`='$playid' LIMIT 1;");
					mysql_insert("INSERT INTO `auction_char` (`char_name`,`char_id`, `level`, `vocation_id`, `cost`, `date`, `owner_old`) VALUES ('$char_name','$playid','$nivel','$voc','$valor', '$time', '$accountId')");
					// mysql_delete("DELETE FROM `znote_shop_orders` WHERE `id`='".$order['id']."' LIMIT 1;");

				} else if (!empty($errors)) {
					echo '<font color="red"><b>';
					echo output_errors($errors);
					echo '</b></font>';
				}

				break;
			// end
			// Change character sex
			case 'change_gender':
				if (user_character_account_id($char_name) === $session_user_id) {
					$char_id = (int)user_character_id($char_name);
					$account_id = user_character_account_id($char_name);

					if ($config['ServerEngine'] == 'TFS_10') {
						$chr_data['online'] = user_is_online_10($char_id) ? 1 : 0;
					} else $chr_data = user_character_data($char_id, 'online');
					if ($chr_data['online'] != 1) {
						// Verify that we are not messing around with data
						if ($account_id != $user_data['id']) die("Quê? Algo deu errado, tente registrar novamente.");

						// Fetch character tickets
						$tickets = shop_account_gender_tickets($account_id);
						if ($tickets !== false || $config['free_sex_change'] == true) {
							// They are allowed to change gender
							$last = false;
							$infinite = false;
							$tks = 0;
							// Do we have any infinite tickets?
							foreach ($tickets as $ticket) {
								if ($ticket['count'] == 0) $infinite = true;
								else if ($ticket > 0 && $infinite === false) $tks += (int)$ticket['count'];
							}
							if ($infinite === true) $tks = 0;
							$dbid = (int)$tickets[0]['id'];
							// If they dont have unlimited tickets, remove a count from their ticket.
							if ($tickets[0]['count'] > 1) { // Decrease count
								$tks--;
								$tkr = ((int)$tickets[0]['count'] - 1);
								shop_update_row_count($dbid, $tkr);
							} else if ($tickets[0]['count'] == 1) { // Delete record
								shop_delete_row_order($dbid);
								$tks--;
							}

							// Change character gender:
							//
							user_character_change_gender($char_name);
							echo 'Você mudou com sucesso o gênero no personagem'. $char_name .'.';
							if ($tks > 0) echo '<br>Você tem '. $tks .' ingressos de mudança de gênero restantes.';
							else if ($infinite !== true) echo '<br>Você está sem ingressos.';
						} else echo 'Você não tem bilhetes de gênero para qualquer personagem, compre-os na <a href="shop.php">Loja</a>!';
					} else echo 'Seu personagem deve estar offline.';
				}
				break;
			// end

			// Change character comment PAGE1:
			case 'change_comment':
				$render_page = false; // Regular "myaccount" page should not render
				if (user_character_account_id($char_name) === $session_user_id) {
					$comment_data = user_znote_character_data(user_character_id($char_name), 'comment');
					?>
					<!-- Changing comment MARKUP -->
					<h1>Mudar comentário em:</h1>
					<form action="" method="post">
						<ul>
							<li>
								<input name="action" type="hidden" value="update_comment">
								<input name ="selected_character" type="text" value="<?php echo $char_name; ?>" readonly="readonly">
							</li>
							<li>
								<font class="profile_font" name="profile_font_comment">comentário:</font> <br>
								<textarea name="comment" cols="70" rows="10"><?php echo $comment_data['comment']; ?></textarea>
							</li>
							<?php
								/* Form file */
								Token::create();
							?>
							<li><input type="submit" value="Atualizar comentário"></li>
						</ul>
					</form>
					<?php
				}
				break;
			//end
		}
	}
}

if ($render_page) {
	$char_count = user_character_list_count($session_user_id);
	$pending_delete = user_pending_deletes($session_user_id);
	if ($pending_delete) {
		foreach($pending_delete as $delete) {
			if(new DateTime($delete['time']) > new DateTime())
				echo '<b>CUIDADO!</b> Seu personagem com o nome de <b><span style="color: #EBA85F;">' . $delete['character_name'] . '</span> será deletado em ' . $delete['time'] . '</b>. <a href="myaccount.php?cancel_delete_id=' . $delete['id'] . '">Cencelar esta operação</a><br/>';
			else {
				user_delete_character(user_character_id($delete['character_name']));
				mysql_update('UPDATE `znote_deleted_characters` SET `done` = 1 WHERE `id` = '. $delete['id']. '');
				echo '<b>Personagem ' . $delete['character_name'] . ' acabou de ser deletado</b>. Esta operação foi solicitada pelo proprietário desta conta.';
				$char_count--;
			}
		}
	}

	?>
	<center>
	<div id="myaccount">
		<div id="title"><div class="name">Minha Conta</div></div>
		<p style="color: white;">Bem-vindo à página da sua conta,<span style="color: red;"> <?php if ($config['ServerEngine'] !== 'OTHIRE') echo $user_data['name']; else echo $user_data['id']; ?></span><br>
			<?php if ($config['ServerEngine'] !== 'OTHIRE') {
			echo 'Você tem <span style="color: red;">' .$user_data['premdays']. '</span> dias restantes da conta premium.'; 
			} else {
				if ($user_data['premend'] != 0) {
					echo 'Sua conta premium durará até ';
					echo date("d/m/Y", $user_data['premend']);
				} else {
					echo 'Você não tem dias de conta premium.';
				}				
			} ?></p>
		<?php
		if ($config['ServerEngine'] === 'TFS_10' && $config['twoFactorAuthenticator']) {

			$query = mysql_select_single("SELECT `secret` FROM `accounts` WHERE `id`='".(int)$session_user_id."' LIMIT 1;");
			$status = ($query['secret'] === NULL) ? false : true;
			?><p>Segurança da conta com autenticação de dois fatores: <a href="twofa.php"><?php echo ($status) ? 'Ativado' : 'Desativado'; ?></a></p><?php
		}
		?>
		<div id="titlewood"><div class="wood"></div></div>
		<h2 style="color:white;font-family:Arial;font-weight: bold;font-size: 12px;">Você tem: <span style="color: green;font-weight: bold;"><?php echo $char_count; ?></span> personagens.</h2>
		<?php
		// Echo character list!
		$char_array = user_character_list($user_data['id']);
		$sellchar = get_account_char_sell($user_data['id']);
		// Design and present the list
		if ($char_array) {
			?>
			<table id="myaccount" class="table table-striped table-hover padraotabela">
				<tr class="yellow">
					<th>NOME</th><th>NÍVEL</th><th>PERSONAGEM</th><th>STATUS</th><th>OCULTAR</th>
				</tr>
				<?php
				$characters = array();
				foreach ($char_array as $value) {
					// characters: [0] = name, [1] = level, [2] = vocation, [3] = town_id, [4] = lastlogin, [5] = online
					echo '<tr>';
					echo '<td><a href="characterprofile.php?name='. $value['name'] .'">'. $value['name'] .'</a></td><td>'. $value['level'] .'</td><td>'. $value['vocation'] .'</td><td>'. $value['online'] .'</td><td>'. hide_char_to_name(user_character_hide($value['name'])) .'</td>';
					echo '</tr>';
					$characters[] = $value['name'];
				}
			?>
			</table>
			<!-- FORMS TO EDIT CHARACTER-->
			<div id="title" style="position:absolute;"><div class="name">Modificações</div></div>
			<div style="width: 95%;padding: 5 5;background-color: #1b120dbf;background-repeat: repeat;">
			<form action="" method="post">
				<table id="myaccount" class="padraotabela" style="margin-bottom: 10;margin-top: 50px;">
					<tr>
						<td>
						Selecionar:
							<select id="selected_character" name="selected_character" class="form-control" style="width:36%;"> 
							<?php
							for ($i = 0; $i < $char_count; $i++) {
								if (user_character_hide($characters[$i]) == 1) {
									echo '<option value="'. $characters[$i] . '">'. $characters[$i] .'</option>'; 	
								} else {
									echo '<option value="'. $characters[$i] . '">'. $characters[$i] .'</option>'; 	
								}
							}
							?>
							</select>
						</td>
						<td>
						Modificar:
							<select id="action" name="action" class="form-control" onChange="changedOption(this)" style="width:36%;">
								<option value="none" selected>Selecionar Ação</option>
								<option value="toggle_hide">Ocultar Personagem</option>
								<option value="change_comment">Alterar Comentário</option>
								<option value="sell_char">Vender</option>
								<option value="change_name">Mudar o Nome</option>
								<option value="delete_character" class="needconfirmation">Excluir Personagem</option>
								
							</select>
						</td>
						<td id="submit_form">
							<?php
								/* Form file */
								Token::create();
							?>
							<input id="submit_button" type="submit" value="Enviar" class="btn btn-primary btn-block"></input>
						</td>
					</tr>
				</table>
			</form>
			</div>		
			<div id="title"><div class="name"></div></div>
						
				<?php if ($sellchar) { ?>
			<div id="title" style="position:absolute;"><div class="name">Personagens a venda</div></div>
			<div style="width: 95%;background-color: #1b120dbf;background-repeat: repeat;">
	<br><br>
		<table id="myaccount" class="padraotabela" style="margin-bottom: 8;margin-top: 30px;">
		<tbody>
			<tr class="yellow">
				<td><center>Char</center></td>
				<td><center>Level</center></td>
				<td><center>Preço</center></td>
				<td><center>Ação</center></td>
			</tr>
			<?php foreach ($sellchar as $char): ?>
			<tr>
			<td><a href="characterprofile.php?name=<?php echo $char['char_name']; ?>"><?php echo $char['char_name']; ?></a></td>
			<td><?php echo $char['level']; ?></td>
			<td><?php echo $char['cost']; ?></td>
            <td> <form action="" method="POST">
             <input type="hidden" name="cancel" value="<?php echo (int)$char['offer_id']; ?>">
             <input type="submit" value="  Cancelar  "  class="needdconfirmation" data-item-name="<?php echo $char['char_name']; ?>">
             </form></td>
				</tr>			
			<?php endforeach; ?> 
		</tbody>

	</table>
<div id="title" style="margin-left: -18px;" ><div class="name"></div></div>
<?php };?>

			<?php
		} else {
			echo 'Você não possui caracteres. Por que você não <a href="createcharacter.php">cria um</a>?';
		}
		?>
	</div>
	</center>
	<script>
		function changedOption(e) {
			// If selection is 'Change name' add a name field in the form
			// Else remove name field if it exists
			if (e.value == 'change_name') {
				var lastCell = document.getElementById('submit_form');
				var x = document.createElement('TD');
				x.id = "new_name";
				x.innerHTML = '<input type="text" name="newName" placeholder="New Name" class="form-control">';
				lastCell.parentNode.insertBefore(x, lastCell);
			} else {
				var child = document.getElementById('new_name');
				if (child) {
					child.parentNode.removeChild(child);
				}
			}
            if (e.value == 'sell_char') {
				var lastCell = document.getElementById('submit_form');
				var x = document.createElement('TD');
				x.id = "preco";
				x.innerHTML = '<input type="text" name="preco" placeholder="Preço" class="form-control">';
				lastCell.parentNode.insertBefore(x, lastCell);
			} else {
				var child = document.getElementById('preco');
				if (child) {
					child.parentNode.removeChild(child);
				}
			}			
		}
            
	</script>
	<script src="http://code.jquery.com/jquery-latest.min.js" type="text/javascript"></script>
<script>
    $(document).ready(function(){
        $(".needdconfirmation").each(function(e){
            $(this).click(function(e){
                var itemname = $(this).attr("data-item-name");
                                var r = confirm("Você deseja mesmo cancelar a venda do personagem "+itemname+"?")
                                if(r == false){
                                        e.preventDefault();
                                }                      
            });
        });
    });
</script>
	
	<script src="engine/js/jquery-1.10.2.min.js" type="text/javascript"></script>
	<script>
		$(document).ready(function(){
			$("#submit_button").click(function(e){
				if ($("#action").find(":selected").attr('class') == "needconfirmation") {
					var r = confirm("Deseja realmente excluir esse personagem: "+$('#selected_character').find(":selected").text()+"?")
					if (r == false) {
						e.preventDefault();
					}
				}
			});
		});
	</script>
	

	<?php
}
include 'layout/overall/footer.php';
?>