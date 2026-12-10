<?php require_once 'engine/init.php'; include 'layout/overall/header.php';
protect_page();
$shop = $config['shop'];
    $cache = new Cache('engine/cache/charmarket');
    if ($cache->hasExpired()) {
    $inGameAuctionsChar = mysql_select_multi('SELECT `auction_char`.`char_name`,`auction_char`.`char_id`, `auction_char`.`id`,`auction_char`.`trade`, `auction_char`.`level`, `auction_char`.`vocation_id`, `auction_char`.`cost`, `auction_char`.`date` FROM `auction_char`, `players` WHERE `players`.`name` = `auction_char`.`char_name` ORDER BY `auction_char`.`id` DESC');

        // $inGameAuctionsChar = mysql_select_multi('SELECT `auction_system`.`player`, `auction_system`.`id`, `auction_system`.`item_name`, `auction_system`.`item_id`, `auction_system`.`count`, `auction_system`.`cost`, `auction_system`.`date`, `players`.`name` FROM `auction_system`, `players` WHERE `players`.`id` = `auction_system`.`player` ORDER BY `auction_system`.`id` DESC');
       
        $cache->setContent($inGameAuctionsChar);
        $cache->save();
    } else {
        $inGameAuctionsChar = $cache->load();
    }
    $players = 0;

if (!empty($_POST['buy'])) {
$time = time();
$player_points = (int)$user_znote_data['points'];
$buy = false;
 $CharBuy = mysql_select_multi('SELECT `auction_char`.`char_name`, `auction_char`.`id`,`auction_char`.`trade`, `auction_char`.`level`, `auction_char`.`vocation_id`, `auction_char`.`cost`, `auction_char`.`date` FROM `auction_char`, `players` WHERE `players`.`id` = "'.$_POST['buy'].'" ORDER BY `auction_char`.`id` DESC');
	   if ($CharBuy) {
        foreach($CharBuy as $char) {
			
if ($player_points >= $char['cost']) {
echo '<font color="red" size="4">You need more points,'.$player_points.' this offer cost '.$char['cost'].'points.</font>';
}
	   }
}
}



if ($shop['enabled']) {
?>
<table id="1" class="padraotabela">
	<div id="title"><div class="name">Ofertas dos Jogadores</div></div>
        <tr class="yellow">
                <td>Imagem:</td>
                <td>Char:</td>
				<td>Level:</td>
                <td width="100px">Preço:</td>
                <td>Ação:</td>
        </tr>
                <?php
                foreach ($inGameAuctionsChar as $auction) {
                echo '<tr class="special">';
                if ($config['show_outfits']['imageServer2']) echo '<td><img src="'.$config['show_outfits']['imageServer2'].'/'.$auction['vocation_id'].'.png" alt="img"></td>';
                echo '<td><a href="characterprofile.php?name='. $auction['char_name'] .'"';
				echo '<td>'. $auction['char_name'] .'</td></a>';
				echo '<td>'. $auction['level'] .'</td>';
				echo '<td>'. $auction['cost'] .'</td>';
                echo '<td>';
                ?>
                <form action="" method="POST">
                        <input type="hidden" name="buy" value="<?php echo (int)$auction['char_id']; ?>">
                        <input type="submit" value="  Comprar  "  class="needconfirmation" data-item-name="<?php echo $auction['char_name']; ?>" data-item-cost="<?php echo $auction['cost']; ?>">
                </form>
                <?php
                echo '</tr>';
                }
				
				
                ?>
</table>
 

<?php if ($shop['enableShopConfirmation']) { ?>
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
} else echo '<h1>Buy Points system disabled.</h1><p>Sorry, this functionality is disabled.</p>';

include 'layout/overall/footer.php'; ?>