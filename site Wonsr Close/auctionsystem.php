<?php require_once 'engine/init.php'; include 'layout/overall/header.php';
require_once 'config.php';

    $cache = new Cache('engine/cache/ingmarket');
    if ($cache->hasExpired()) {
        $inGameAuctions = mysql_select_multi('SELECT `auction_system`.`player`, `auction_system`.`id`, `auction_system`.`item_name`, `auction_system`.`item_id`, `auction_system`.`count`, `auction_system`.`cost`, `auction_system`.`date`, `players`.`name` FROM `auction_system`, `players` WHERE `players`.`id` = `auction_system`.`player` ORDER BY `auction_system`.`id` DESC');
       
        $cache->setContent($inGameAuctions);
        $cache->save();
    } else {
        $inGameAuctions = $cache->load();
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
            <th align="center">
                ID do leilão:
            </td>
            <th class="white">
                Imagem:
            </td>
            <th class="white">
                Nome do Item:
            </td>
            <th class="white">
                Jogador:
            </td>
            <th class="white">
                Quantidade:
            </td>
            <th class="white">
                Preço:
            </td>
            <th class="white">
                Comando de compra:
            </td>
        </tr>
<?php
    if ($inGameAuctions) {
        foreach($inGameAuctions as $auction) {
            $players++;
            if(is_int($players / 2)) {
                $bgcolor = "black";
            } else {
                $bgcolor = "grey";
            }
            $cost = round($auction['cost']/1000, 2);
            ?>

                <tr height="60px">
                    <td>
                        <?php echo $auction['id']; ?>
                    </td>
                    <td>
                        <img src="<?php echo $config['images']['itemsInfo'].'/'; ?><?php echo $auction['item_id']; ?>.gif"/>

                    </td>
                    <td>
                        <?php echo $auction['item_name']; ?>
                    </td>
                    <td>
                        <a href='characterprofile?name=<?php echo $auction['name']; ?>'>
                            <?php echo $auction['name']; ?>
                        </a>
                    </td>
                    <td>
                        <?php echo $auction['count']; ?>
                    </td>
                    <td>
                      <small><?php echo $auction['cost']; ?> JP Ienes</small>
                    </td>
                    <td>
                        !offer buy, <?php echo $auction['id']; ?>
                    </td>
                </tr>
<?php
        }
    } else {
        echo '<tr><td colspan="7">Atualmente não existem leilões.</td></tr>';
    }
    echo '</table>';

include 'layout/overall/footer.php'; ?>