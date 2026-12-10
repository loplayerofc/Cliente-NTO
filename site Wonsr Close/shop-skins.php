<?php require_once 'engine/init.php';
protect_page();
include 'layout/overall/header.php';
 
// Import from config:
$shop = $config['shop'];
$shop_list = $config['shop_outfits'];
 
if (!empty($_POST['buy'])) {
        $time = time();
        $player_points = (int)$user_znote_data['points'];
        $cid = (int)$user_data['id'];
        // Sanitizing post, setting default buy value
        $buy = false;
        $post = (int)$_POST['buy'];
       
        foreach ($shop_list as $key => $value) {
                if ($key === $post) {
                        $buy = $value;
                }
        }
        if ($buy === false) die("Error: Shop offer ID mismatch.");
       
        // Verify that user can afford this offer.
        if ($player_points >= $buy['points']) {
                $data = mysql_select_single("SELECT `points` FROM `znote_accounts` WHERE `account_id`='$cid';");
                if (!$data) die("0: Account is not converted to work with Znote AAC");
                $old_points = $data['points'];
                if ((int)$old_points != (int)$player_points) die("1: Failed to equalize your points.");
                // Remove points if they can afford
                // Give points to user
                $expense_points = $buy['points'];
                $new_points = $old_points - $expense_points;
                $update_account = mysql_update("UPDATE `znote_accounts` SET `points`='$new_points' WHERE `account_id`='$cid'");
               
                $data = mysql_select_single("SELECT `points` FROM `znote_accounts` WHERE `account_id`='$cid';");
                $verify = $data['points'];
                if ((int)$old_points == (int)$verify) die("2: Failed to equalize your points.". var_dump((int)$old_points, (int)$verify, $new_points, $expense_points));
               
                // Do the magic (insert into db, or change sex etc)
                // If type is 2 or 3
                if ($buy['type'] == 5) {
                        mysql_insert("INSERT INTO `znote_shop_orders` (`account_id`, `type`, `itemid`, `count`, `time`) VALUES ('$cid', '". $buy['type'] ."', '". $buy['itemid'] ."', '". $buy['vocation'] ."', '$time')");
                        echo '<font color="green" size="4">Your order is ready to be delivered. Write this command in-game to get it: <font color="red" size="4">[!shop]</font>.</font>';
                }
               
                // No matter which type, we will always log it.
                mysql_insert("INSERT INTO `znote_shop_logs` (`account_id`, `player_id`, `type`, `itemid`, `count`, `points`, `time`) VALUES ('$cid', '0', '". $buy['type'] ."', '". $buy['itemid'] ."', '". $buy['count'] ."', '". $buy['points'] ."', '$time')");
               
        } else echo '<font color="red" size="4">You need more points, this offer cost '.$buy['points'].' points.</font>';
        //var_dump($buy);
        //echo '<font color="red" size="4">'. $_POST['buy'] .'</font>';
}
 
if ($shop['enabled']) {
?>
<html>
    <head>
        <style>
        body {
            color: red;
        }
        h1 {
            color: #00FF00;
        }
        p {
        	color: rgb(0,0,255)
    }
        </style>
    </head>
</html>

<div id="title"><div class="name">Sistema de Loja</div></div>
<?php
if (!empty($_POST['buy'])) {
		if ($user_znote_data['points'] >= $buy['points']) {
			?><td>Você tem <?php echo (int)($user_znote_data['points'] - $buy['points']); ?> pontos. (<a href="buypoints.php">Comprar Pontos</a>).</td><?php
		} else {
			?><td>Você tem <?php echo $user_znote_data['points']; ?> pontos. (<a href="buypoints.php">Comprar Pontos</a>).</td><?php
		}
	} else {
		?><td>Você tem <?php echo $user_znote_data['points']; ?> pontos. (<a href="buypoints.php">Comprar pontos</a>).</td><?php
	}
	if ($config['shop_auction']['characterAuction']) {
		?>
		<p>Interessado em comprar personagens? <a href="auctionChar.php">página de comprar de personagens!</a></p>
		<?php
	}
?>

 <?php include 'layout/overall/shop-menu.php'; ?>
<table id="1" class="padraotabela">
	<div id="title"><div class="name">Outfits: <span style="color:green;">Comuns</span></div></div>
        <tr class="yellow">
                <?php if ($config['shop']['showImage']) { ?><td>Img:</td><?php } ?>
                <td>Vocation:</td>
				<td>Set Color:</td>
                <td width="100px">Pontos:</td>
                <td>Ação:</td>
        </tr>
                <?php
                foreach ($shop_list as $key => $offers) {
				if ($offers['enable'] == true && $offers['subtype'] == 1) {
                echo '<tr class="special">';
                if ($config['shop']['showImage']) echo '<td><img src="'. $config['images']['skins'] .'/'. $offers['itemid'] .'.'. $config['show_skins']['imageType'] .'" alt="img"></td>';
                echo '<td>'. $offers['nome'] .'</td>';
				if ($offers['multicolor'] == 'Sim') echo '<td><font color="#6EF242">Sim</font></td>';
				else echo '<td><font color="#ff0000">Não</font></td>';
                echo '<td class="points">'. $offers['points'] .'</td>';
                echo '<td>';
                ?>
                <form action="" method="POST">
                        <input type="hidden" name="buy" value="<?php echo (int)$key; ?>">
                        <input type="submit" value="  Comprar  "  class="needconfirmation" data-item-name="<?php echo $offers['nome']; ?>" data-item-cost="<?php echo $offers['points']; ?>">
                </form>
                <?php
                echo '</td>';
                echo '</tr>';
				}
                }
                ?>
</table>


<table id="1" class="padraotabela">
	<div id="title"><div class="name">Outfits: <span style="color:red;">Evento</span></div></div>
        <tr class="yellow">
                <?php if ($config['shop']['showImage']) { ?><td>Img:</td><?php } ?>
                <td>Vocation:</td>
				<td>Set Color:</td>
                <td width="100px">Pontos:</td>
                <td>Ação:</td>
        </tr>
                <?php		
                foreach ($shop_list as $key => $offers) {
				if ($offers['enable'] == true && $offers['subtype'] == 2) {
                echo '<tr class="special">';
                if ($config['shop']['showImage']) echo '<td><img src="'. $config['images']['skins'] .'/'. $offers['itemid'] .'.'. $config['show_skins']['imageType'] .'" alt="img"></td>';
                echo '<td>'. $offers['nome'] .'</td>';
				if ($offers['multicolor'] == 'Sim') echo '<td><font color="#6EF242">Sim</font></td>';
				else echo '<td><font color="#ff0000">Não</font></td>';
                echo '<td class="points">'. $offers['points'] .'</td>';
                echo '<td>';
                ?>
                <form action="" method="POST">
                        <input type="hidden" name="buy" value="<?php echo (int)$key; ?>">
                        <input type="submit" value="  Comprar  "  class="needconfirmation" data-item-name="<?php echo $offers['nome']; ?>" data-item-cost="<?php echo $offers['points']; ?>">
                </form>
                <?php
                echo '</td>';
                echo '</tr>';
                }}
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
                                var r = confirm("Do you really want to purchase "+itemname+" outfit for "+itemcost+" points?")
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