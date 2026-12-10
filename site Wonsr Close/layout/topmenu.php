			<?php
			require_once 'engine/init.php';
			$executa_query = mysql_select_single("SELECT COUNT(*) FROM auction_system");
			$string = implode(",", $executa_query);
			?>
			
			<li><a href="index.php" direct="0">Inicial</a></li>
			<?php echo '<li><a href="auctionsystem.php" direct="0" style="color:#ecb302;">Mercado de Itens ( <span style="color:white;">'.$string.' </span>)</a></li>';?>
			<li><a href="forum.php" direct="1">Fórum</a></li>
			<li><a href="downloads.php" direct="0" style="color:green;}">Baixar Jogo</a></li>
			<li><a href="register.php" direct="0">Registrar</a></li>
			<li><a href="highscores.php" direct="0">Ranqueamento</a></li>