			<?php
			require_once 'engine/init.php';
			$executa_query = mysql_select_single("SELECT COUNT(*) FROM auction_system");
			$executa_query2 = mysql_select_single("SELECT COUNT(*) FROM auction_char WHERE trade = 0");
			$intensmercado = implode(",", $executa_query);
			$vendapersonagens = implode(",", $executa_query2);
			?>
					<h1 class="top">Novidades</h1>
					<ul id="left_menu">
						<li><a href="index.php" direct="0"><img src="layout/images/pin-red.png">Novidades!!</a></li>
						<li><a href="changelog.php" direct="0"><img src="layout/images/pin-red.png">Atualizações</a></li>
					<h1 class="top">Conta</h1>
					<ul id="left_menu">
					<li><a href="termos.php" direct="0"><img src="layout/images/pin-red.png">Termos</a></li>
					<?php if (user_logged_in() === true) { ?>
						<li><a href="myaccount.php" direct="0"><img src="layout/images/pin-red.png">Minha Conta</a></li>

						<li><a href="createcharacter.php" direct="0"><img src="layout/images/pin-red.png">Criar Personagem</a></li>
						<li><a href="changepassword.php" direct="0"><img src="layout/images/pin-red.png">Mudar Senha</a></li>
						<?php if (is_admin($user_data)) { ?>
							<li><a href="sub.php?page=admin" direct="0"><img src="layout/images/pin-red.png">Painel Administrador</a></li>
						<?php } ?>
						<li><a href="logout.php" direct="0"><img src="layout/images/pin-red.png">Sair</a></li>
					<?php } else { ?>
						<li><a href="sub.php?page=login" direct="0"><img src="layout/images/pin-red.png">Entrar</a></li>										
						<li><a href="register.php" direct="0"><img src="layout/images/pin-red.png">Criar Conta</a></li>
						<li><a href="recovery.php" direct="0"><img src="layout/images/pin-red.png">Recuperar Conta</a></li>
					<?php } ?>
					<h1 class="top">Comunidade</h1>
					<ul id="left_menu">
						<li><a href="sub.php?page=search" direct="0"><img src="layout/images/pin-red.png">Procurar Jogador</a></li>
						<li><a href="onlinelist.php" direct="0"><img src="layout/images/pin-red.png">Quem esta online?</a></li>
						<li><a href="guilds.php" direct="0"><img src="layout/images/pin-red.png">Guildas</a></li>
						<li><a href="deaths.php" direct="0"><img src="layout/images/pin-red.png">Últimas Mortes</a></li>
						
						
						
					<?php if ($config['guildwar_enabled'] === true) { ?>
						<li><a href="guildwar.php" direct="0"><img src="layout/images/pin-red.png">Guerra de Guildas</a></li>
					<?php } ?>
					<h1 class="top">Informações</h1>
					<li><a href="vocationinfo.php" direct="0"><img src="layout/images/pin-red.png">Vocações</a></li>
					<li><a href="mapa.php" direct="0"><img src="layout/images/pin-red.png">Mapa</a></li>
					
					<li><a href="systems.php" direct="0"><img src="layout/images/pin-red.png">Sistemas/Dicas</a></li>
						<?php if ($config['items'] == true) { ?><li><a href="items.php" direct="0"><img src="layout/images/pin-red.png">Itens</a></li><?php } ?>
						<?php if ($config['items'] == true) { ?><li><a href="monster_loot.php" direct="0"><img src="layout/images/pin-red.png">Monstros</a></li><?php } ?>
					<h1 class="top">Loja</h1>
					<ul id="left_menu">
						<li><a href="shop.php" direct="0" style="color:#bd0000"><img src="layout/images/pin-red.png">Loja Vip</a></li>
						<li><a href="donateforms.php" direct="0" style="color:#007300"><img src="layout/images/pin-red.png" >Fazer Doação</a></li>
						<?php echo '<li><a href="auctionsystem.php" direct="0" style="color:#d29f00;"><img src="layout/images/pin-red.png">Mercado de Itens (<span style="color:white;">'.$intensmercado.'</span>)</a></li>'; ?>
						<?php if ($config['shop_auction'] == true) { echo '<li><a href="auctionChar.php" direct="0" style="color:#bd0000;"><img src="layout/images/pin-red.png">Venda de Personagens (<span style="color:white;">'.$vendapersonagens.'</span>)</a></li>';} ?>
					</ul>