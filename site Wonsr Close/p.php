<?php require_once 'engine/init.php'; include 'layout/overall/header.php';

    $cache = new Cache('engine/cache/charmarket');
    if ($cache->hasExpired()) {
    $inGameAuctionsChar = mysql_select_multi('SELECT `auction_char`.`char_name`, `auction_char`.`id`, `auction_char`.`owner`, `auction_char`.`level`, `auction_char`.`vocation_id`, `auction_char`.`cost`, `auction_char`.`date` FROM `auction_char`, `players` WHERE `players`.`name` = `auction_char`.`char_name` ORDER BY `auction_char`.`id` DESC');

        // $inGameAuctionsChar = mysql_select_multi('SELECT `auction_system`.`player`, `auction_system`.`id`, `auction_system`.`item_name`, `auction_system`.`item_id`, `auction_system`.`count`, `auction_system`.`cost`, `auction_system`.`date`, `players`.`name` FROM `auction_system`, `players` WHERE `players`.`id` = `auction_system`.`player` ORDER BY `auction_system`.`id` DESC');
       
        $cache->setContent($inGameAuctionsChar);
        $cache->save();
    } else {
        $inGameAuctionsChar = $cache->load();
    }
    $players = 0;   
?>
<div id="title"><div class="name">Sistema de Trocas Offline</div></div>
    <table border="0" cellspacing="1" cellpadding="4" width="100%" class="padraotabela">
        <tr>
            <th>
                <b>Instruções<b>
            </th>
        </tr>
        <tr>
            <td align="center">
                <h2>Comandos</h2><br/><b>!offer add, itemName, itemPrice, itemCount</b><br/>
                    <small>Exemplo: !offer add, plate armor, 500, 1</small><br/><br/>
                    <b>!offer buy, AuctionID</b><br/><small>Exemplo: !offer buy, 1943</small><br /><br/>
                    <b>!offer remove, AuctionID</b><br/><small>Exemplo: !offer remove, 1943</small><br /><br/>
                    <b>!offer withdraw</b><br/><small>Use este comando para obter dinheiro com itens vendidos.</small>
            </td>
        </tr>
    </table><br/>
<div id="title"><div class="name">Ofertas dos Jogadores</div></div>
    <table width="100%" class="table table-striped table-bordered table-condensed padraotabela">
        <tr>
            <th class="white">
                Imagem:
            </td>
            <th class="white">
                Char:
            </td>
            <th class="white">
                Preço:
            </td>
			<th class="white">
                Ação:
            </td>
        </tr>
<?php
    if ($inGameAuctionsChar) {
        foreach($inGameAuctionsChar as $auction) {
            $players++;
            if(is_int($players / 2)) {
                $bgcolor = "black";
            } else {
                $bgcolor = "grey";
            }
            ?>

                <tr>
                    <td>
					<img src="<?php echo $config['show_outfits']['imageServer2']; ?>/<?php echo $auction['vocation_id']?>.png" style="height: 96; width: 96;">
                    </td>
                    <td>
                    <a href='characterprofile.php?name=<?php echo $auction['char_name']; ?>'>
                            <?php echo $auction['char_name']; ?>
                        </a>
                    </td>
                    <td>
                    <?php echo $auction['cost']; ?>
                    </td>
                </tr>
				<form action="" method="POST">
                        <input type="hidden" name="buy" value="<?php echo (int)$key; ?>">
                        <input type="submit" value="  Comprar  "  class="needconfirmation" data-item-name="<?php echo $offers['description']; ?>" data-item-cost="<?php echo $offers['points']; ?>">
                </form>
<?php
        }
    } else {
        echo '<tr><td colspan="7">Atualmente não existem characters no shop.</td></tr>';
    }
    echo '</table>';

include 'layout/overall/footer.php'; ?>