<?php require_once 'engine/init.php'; include 'layout/overall/header.php';
protect_page();
$shop = $config['shop_auction'];
    $cache = new Cache('engine/cache/charmarket');
    if ($cache->hasExpired()) {
    $inGameAuctionsChar = mysql_select_multi('SELECT `auction_char`.`char_name`,`auction_char`.`char_id`, `auction_char`.`offer_id`, `auction_char`.`level`, `auction_char`.`vocation_id`, `auction_char`.`cost`, `auction_char`.`date` FROM `auction_char`, `players` WHERE `players`.`name` = `auction_char`.`char_name` AND `auction_char`.`trade` = 0 ORDER BY `auction_char`.`offer_id` DESC');

        // $inGameAuctionsChar = mysql_select_multi('SELECT `auction_system`.`player`, `auction_system`.`id`, `auction_system`.`item_name`, `auction_system`.`item_id`, `auction_system`.`count`, `auction_system`.`cost`, `auction_system`.`date`, `players`.`name` FROM `auction_system`, `players` WHERE `players`.`id` = `auction_system`.`player` ORDER BY `auction_system`.`id` DESC');
       
        $cache->setContent($inGameAuctionsChar);
        $cache->save();
    } else {
        $inGameAuctionsChar = $cache->load();
    }

if (!empty($_POST['buy'])) {
$cid = (int)$user_data['id'];
$player_points = (int)$user_znote_data['points'];
$id_compra = (int)$_POST['buy'];
$offerInfo = mysql_select_single("SELECT `owner_new`,`owner_old`, `char_name`, `char_id`, `trade`, `offer_id`, `level`, `cost` FROM `auction_char` WHERE `offer_id`='$id_compra';");
	if (($offerInfo['owner_old']) == $cid) {
		$errors[] = 'Este personagem já pertence a você';
	}
	if (($offerInfo['trade']) != 0) {
		$errors[] = 'O Personagem já foi comprado';
	}
	if ($player_points < $offerInfo['cost']) {
		$errors[] = 'Você não possui pontos sufucientes';
	}
	
    if (empty($errors)) {
		$check= mysql_select_single("SELECT `points` FROM `znote_accounts` WHERE `account_id`='".$offerInfo['owner_old']."';");
		$addpoints = ($check['points'] + $offerInfo['cost']);
		$newpoints = ($player_points - $offerInfo['cost']);
		mysql_update("UPDATE `auction_char` SET `trade` = '1' WHERE `offer_id`='$id_compra';");
		mysql_update("UPDATE `players` SET `trading` = '0' WHERE `id`='".$offerInfo['char_id']."';");
		mysql_update("UPDATE `players` SET `account_id` = '$cid' WHERE `id`='".$offerInfo['char_id']."';");
		mysql_update("UPDATE `auction_char` SET`owner_new` = '$cid' WHERE `offer_id`='$id_compra';");
		mysql_update("UPDATE `znote_accounts` SET `points` = '$newpoints' WHERE `account_id`='$cid';");
		mysql_update("UPDATE `znote_accounts` SET `points` = '$addpoints' WHERE `account_id`='".$offerInfo['owner_old']."';");
		echo '<font color="green" size="4">Você comprou o personagem '.$offerInfo['char_name'].' por '.$offerInfo['cost'].' pontos</font></br>';
		} else {
		echo '<font color="red"><b>';
		echo output_errors($errors);
		echo '</b></font>';
		}
}


if (!empty($inGameAuctionsChar)) {
if ($shop['characterAuction']) {
?>
<table id="1" class="padraotabela2">
	<div id="title"><div class="name">Ofertas dos Jogadores</div></div>
        <tr class="yellow">
                <td>Imagem:</td>
                <td>Char:</td>
				<td>Level:</td>
				<td>Colocado em:</td>
                <td width="60px">Preço:</td>
                <td>Ação:</td>
        </tr>
                <?php
                foreach ($inGameAuctionsChar as $auction) {
                echo '<tr class="special">';
                if ($config['show_outfits']['imageServer2']) echo '<td><img  src="'.$config['show_outfits']['imageServer2'].'/'.$auction['vocation_id'].'.png" width="90" height="90" alt="img"></td>';
                echo '<td><a href="characterprofile.php?name='. $auction['char_name'] .'"';
				echo '<td>'. $auction['char_name'] .'</td></a>';
				echo '<td>'. $auction['level'] .'</td>';
				echo '<td>'. getClock($auction['date'], true, true).'</td>';
				echo '<td>'. $auction['cost'] .'</td>';
                echo '<td>';
                ?>
                <form action="" method="POST">
                        <input type="hidden" name="buy" value="<?php echo (int)$auction['offer_id']; ?>">
                        <input type="submit" value="  Comprar  "  class="needconfirmation" data-item-name="<?php echo $auction['char_name']; ?>" data-item-cost="<?php echo $auction['cost']; ?>">
                </form>
                <?php
				 echo '</td>';
                echo '</tr>';
                }
							
                ?>
</table>
 

<?php if ($shop['needconfirmation']) { ?>
<script src="http://code.jquery.com/jquery-latest.min.js" type="text/javascript"></script>
<script>
    $(document).ready(function(){
        $(".needconfirmation").each(function(e){
            $(this).click(function(e){
                var itemname = $(this).attr("data-item-name");
                var itemcost = $(this).attr("data-item-cost");
                                var r = confirm("Você deseja mesmo comprar o personagem "+itemname+" por "+itemcost+" pontos?")
                                if(r == false){
                                        e.preventDefault();
                                }                      
            });
        });
    });
</script>
<?php }
} else echo '<h1>Buy Characters system disabled.</h1><p>Sorry, this functionality is disabled.</p>';
} else echo '<h1>Não há personagens a venda no momento.</h1>';

include 'layout/overall/footer.php'; ?>