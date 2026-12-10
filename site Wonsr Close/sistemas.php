<link rel="stylesheet" href="layout/css/sistemas.css" type="text/css" />


<div id="title"><div class="name">Guildas Dominantes</div></div>
<table class="tableinicio" border="0" cellspacing="0" cellpadding="0" width="100%">
    <tr>

    <?php 
   $guilds = mysql_select_multi('SELECT `g`.`id` AS `id`, `g`.`name` AS `name`, COUNT(`g`.`name`) as `frags` FROM `killers` k LEFT JOIN `player_killers` pk ON `k`.`id` = `pk`.`kill_id` LEFT JOIN `players` p ON `pk`.`player_id` = `p`.`id` LEFT JOIN `guild_ranks` gr ON `p`.`rank_id` = `gr`.`id` LEFT JOIN `guilds` g ON `gr`.`guild_id` = `g`.`id` WHERE `k`.`unjustified` = 1 AND `k`.`final_hit` = 1 GROUP BY `name` ORDER BY `frags` DESC, `name` ASC LIMIT 0, 5;');
        if (!empty($guilds)) {
             foreach ($guilds as $guild) {
				if($guild['frags'] > 0){
					                echo ' <td align="center" style="width:20%;">
				<a style="color: #fff6d6;display: inline;" href="guilds.php?name='.$guild['name'].'">';
                           echo ' <span style="color: #007d36;">Frags:</span><span style="color: #ffa100">'.$guild['frags'].'</span><br/>';
						    ?>   <img style="padding-bottom: 3px;padding-top: 3px;" src="<?php logo_exists($guild['name'])?>" width="52" height="52" border="0" ><br/>	 <?php 
                           echo '<center><b><span style="width="10"">'.$guild['name'].'</span></center></a></b>
                 </td>';
				}
								
					}
		}else echo "<center><font color=''>Ainda não há guildas dominantes.</font></center>";
				 ?>

   </tr>
 </table>
	


<div id="title"><div class="name">Graduação Shinobi</div></div>               
<table class="tableinicio" border="0" cellspacing="0" cellpadding="0" width="100%">

    <tr>
 <?php
    $elo = mysql_select_multi('SELECT `name`,`graduation`, `vocation`, `elo_points` FROM `players` WHERE `elo_points` > 0 AND `group_id` < ' . $config['highscore']['ignoreGroupId'] . ' ORDER BY `elo_points` DESC LIMIT 5;');
	
  if ( !empty( $elo ) ) {
   foreach($elo as $elopoints)

    {
        echo '

             <td align="center" style="width:20%;">
                <a style="color: #007d36" href="characterprofile.php?name=' . $elopoints['name'] .'"><img src="' . $config['images']['graduation'] . '/'. $elopoints['graduation'] . '.png" width="75" height="75" border="0"></br><img src="' . $config['images']['vocationG'] . '/'. $elopoints['vocation'] . '.png" width="70" height="70" border="0">
                <br /><b>' . $elopoints['name'] . '</a><br/>
		          <p style="color:#ffa100;display:inline;padding: 0 0 10px 0;" align="center">' .$elopoints['elo_points']. '</p>
				 <p style="color:#fff6d6;display:inline;padding: 0 0 10px 0;">pontos</p></b></a><br />
            </td>';

    }
  }
  else {
	  echo "<center><font color=''>Ainda não existem ninjas graduados</font></center>";
  }
  ?>
  
</table>