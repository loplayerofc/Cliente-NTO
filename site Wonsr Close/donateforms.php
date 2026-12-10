<?php require_once 'engine/init.php'; include 'layout/overall/header.php'; ?>

<link rel="stylesheet" type="text/css" href="layout/css/paginationdonate.css">
<link rel="stylesheet" type="text/css" href="layout/css/default.css">
        <script type="text/javascript" src="layout/js/imgsystem.js"></script>

<div id="visual-info"><div class="name">Metodos de Doação</div></div>
<div id="visual-info-center">

<br><br><br>	
<center>

    <table border="0" cellspacing="0" cellpadding="0">
	 <tr>
            <td>
                <table style="width:115px;" border="0" cellspacing="0" cellpadding="0">
                    <tr style="height:75px;">
                        <td>
                            <div id="i1" class="pdt_cls">
                                <div id="b1" class="pdt_blc" onclick="selectpdt(1);"></div>
                            </div>
                        </td>
                    </tr>

                    <tr>
                        <td>
                            <center>
                                <div class="pdt_nme">PagSeguro</div>
                            </center>
                        </td>
					</tr>
                </table>
            </td>
			
            <td> <div style="width:20px;"></div></td> 
			
		
					
            <td> <div style="width:20px;"></div> </td>
			
            <td>
                <table style="width:115px;" border="0" cellspacing="0" cellpadding="0">
                    <tr style="height:75px;">
                        <td>
                            <div id="i3" class="pdt_cls">
                                <div id="b3" class="pdt_blc" onclick="selectpdt(3);"></div>
                            </div>
                        </td>
                    </tr>
			        <tr>
                        <td>
                            <center>
                                <div class="pdt_nme">Picpay</div>
                            </center>
                        </td>
                    </tr>
                </table>
            </td>
			
			 <td> <div style="width:20px;"></div> </td>
			
			
			
			

		
		
        <tr> <td> <div style="height:20px;"></div> </td> </tr>
	
	
    <form action="" method="post">
        <input id="pdt_id" name="pdt_id" type="hidden" value="0" />

        <table>
            <tr>
                <td>
                    <input id="ckb_obs" name="ckb_obs" onclick="chkbox();" type="checkbox" />
                </td>

                <td>
                    <label class="Text" style="width:100%;" for="ckb_obs">
                        <center>Estou ciente das <a href="/termosdonate.php" style="font-family:monospace; font-size:13px; font-weight:bold;">observa&ccedil;&otilde;es referentes &agrave;s Doações</a>
                            </center>
                    </label>
                </td>
            </tr>
        </table>

        <div style="height:20px;"></div>

        <input id="Button" name="submit" type="submit" value="Continuar" disabled>
    </form>
	    </table>
 </center>
	

	
<?php
if (isset($_POST['pdt_id'])){
	if ($_POST["pdt_id"] == 1) {
	header('Location: donatepagseguro.php');
	}
	elseif ($_POST["pdt_id"] == 2) {
	header('Location:  donatemercadopago.php');
	}
	elseif ($_POST["pdt_id"] == 3) {
	header('Location: donatepicpay.php');
	}
	elseif ($_POST["pdt_id"] == 4) {
	header('Location: donatepaypal.php');
	}

}

?>
</div>
	


<div id="visual-info"><div class="name">Preços</div></div>
<div id="visual-info-center">
<center>
<br><br>
                <?php
				echo '<font color="#FFFFFF" size=4>R$0,50 = 1 Ponto</font>';
				echo '<font color="#FFFFFF" size=4><br>R$100,00 = 225 Pontos</font>';
				echo '<font color="#FFFFFF" size=4><br>R$150,00 = 350 Pontos</font>';
				echo '<font color="#FFFFFF" size=4><br>R$200,00 = 475 Pontos</font>';
				
                ?>
				</center>
</div>
	<div id="visual-info"></div>		


<?php include 'layout/overall/footer.php'; ?>