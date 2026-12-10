<div id="playersonline">
			<?php
			$status = true;
			if ($config['status']['status_check']) {
				@$sock = fsockopen ($config['status']['status_ip'], $config['status']['status_port'], $errno, $errstr, 1);
				if(!$sock) {
					echo "<center><img src='layout/images/offline.png'/></center><br/>";
					$status = false;
				}
				else {
					$info = chr(6).chr(0).chr(255).chr(255).'info';
					fwrite($sock, $info);
					$data='';
					while (!feof($sock))$data .= fgets($sock, 1024);
					fclose($sock);
					echo "<center><img src='layout/images/online.png'/></center><br/>";
				}
			}
			if ($status) {
				?>
				<div style="padding: 10;"><span><a href="onlinelist.php">Players online: 
					<span style="color:"><?php echo user_count_online(); ?></span></a></span></div>
				<?php
			}
			?>
		</div>
		
		<div id="vocationday">
			<?php
			$vocationday = mysql_select_single("SELECT `value` FROM `global_storage` WHERE `key`= 25000 LIMIT 1;");
			$vocationname = mysql_select_single("SELECT `value` FROM `global_storage` WHERE `key`= 25002 LIMIT 1;");
			if (!empty ($vocationday['value'] && $vocationname['value']))
				{ $vocationday2 = implode("value",$vocationday); $vocationname2 = implode("value",$vocationname);
			}else {$vocationday2 = 0; $vocationname2 = 'Ainda não foi sorteado.';}
			echo "<center><img src='".$config['show_outfits']['imageServer2']."/".$vocationday2.".png' style='margin-top: -25px;height: 80px;width: 80px;'/></center><br/>";
			
			
				?>
				
				<div style="width: 200;text-align: -webkit-center;top: -9;margin-left: -26;"><a href="vocationday.php" style="width: 160px;">Personagem do dia: <span style="color:white"><?php echo $vocationname2; ?></span></div>
				<?php
			?>
		</div>