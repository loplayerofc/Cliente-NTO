<div id="title" style="position:absolute;"><div class="name">Entrar</div></div>
<div style="width: 95%;padding: 30 5;background-color: #1b120dbf;background-repeat: repeat;margin-left: 13px;margin-top: 30px;">
<center>
	<form action="login.php" method="post">
	<ul id="login">
			<div class="titulo-menus">
				<br><br>
				<p>Nome de usuário:</p>
			</div>
			<input type="text" name="username" style="width:38%;">
		</li>
		<li>
			<div class="titulo-menus">
				<br><br>
				<p>Senha:</p>
			</div>		
			<input type="password" name="password" style="width:38%;margin-bottom: 20px;">
		</li>			<li>
		<li>
			<input type="submit" value="Entrar na Conta" style="width: 40%;">
		</li>
		<?php
			/* Form file */
			Token::create();
		?>
	</ul>
	</form>
	</center>
	</div>
	<div id="title"><div class="name"><font size="3" style="color: #856441;">- Perdeu seu <a href="recovery.php?mode=username">nome</a> ou <a href="recovery.php?mode=password">senha</a>?</font></div></div>