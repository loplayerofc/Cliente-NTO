<?php
require_once 'engine/init.php';
include 'layout/overall/header.php';

#################################################################################

##                            CONFIGURATION PAGE                               ##

#################################################################################

##              -= YOU MAY NOT REMOVE OR CHANGE THIS NOTICE =-                  #

## ---------------------------------------------------------------------------- #

## Script created by  Kavvson (http://otland.net/members/kavvson/) and MiPo91   #

## Author & developer:  MiPo91 and Kavvson                                      #

##                                                                              #

## Helpers:                    MiPo91      <http://www.otland.net>              #

#################################################################################

########################

##      Connection    ##

########################

## Leave these values ##

########################
 

echo'<div class="message"><div class="title">Top Fragers</div> <div class="content">

                   

<table id="principal" border="0" cellspacing="2" cellpadding="4" width="100%">

    <tr>';

$i = 0;

foreach(mysql_select_multi('SELECT `p`.`name` AS `name`, `vocation`, COUNT(`p`.`name`) as `frags`
 FROM `killers` k
 LEFT JOIN `player_killers` pk ON `k`.`id` = `pk`.`kill_id`
 LEFT JOIN `players` p ON `pk`.`player_id` = `p`.`id`
WHERE `k`.`unjustified` = 1 AND `k`.`final_hit` = 1
 GROUP BY `name`
 ORDER BY `frags` DESC, `name` ASC
 LIMIT 20') as $player)

    {
$i = $i + 1;
        $Points = $player['frags'];

        echo '

             <td style="padding-right:20px;padding-top:3px" align="center">


                <a href="characterprofile.php?name=' . $player['name'] .'"><img src="'.$config['site_url'].'/publicimages/vocations/' . $player['vocation'] . '.gif" width="90" height="90" border="0">

                <br /><b>' . $player['name'] . '
					</a>
		<br/><p style="color:#CFB13B;display:inline;padding: 0 0 3px 0;" align="center">' .$Points. '</p>

        <p style="color:#B15C00;display:inline;padding: 0 0 3px 0;font-weight: bold;">Frags.</p></b></a><br />
            </td>';

    }

echo'   </tr>

</table>';

    if(empty($i)) {

        echo "<center><font color='red'>Ainda não há fragers.</font></center>";

    }

echo "</div>";

echo "</div><br/>";
include 'layout/overall/footer.php';
?>