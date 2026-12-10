<?php require_once 'engine/init.php';
protect_page();
include 'layout/overall/header.php';
?>



	<link rel="stylesheet" type="text/css" href="/bijuus/CSS/style.css">
	<script src="https://ajax.googleapis.com/ajax/libs/jquery/1.7.2/jquery.min.js" type="text/javascript"></script>
	<script type="text/javascript">
		$(document).ready(function(){
		$(".top").click(function(){
		$("html,body").animate({scrollTop: 0},"slow");
		});
		});
	</script>
	<div id="visual-info"><div class="name">Sistema Jinchuuriki</div></div>
		
		<div id="visual-info-center">
		<br><br><br>
		
				O sistema foi feito para dar novos jutsus aos jogadores atraves das bijuus, ou seja, ele tera jutsus diferentes para utilizar enquanto estiver em modo bijuu.<br><br>
				Neste sistema voce pode ser um jinchuuriki, para isso basta selar uma bijuu em voce mesmo, ou pegar uma no shop.
				Para selar uma bijuu e necesserio aprender um novo jutsu, o qual pode ser aprendido fazendo uma quest!<br>
				Para selar uma bijuu e ser seu jinchuuriki, voce tem que usar o novo jutsu "<font color="red">Kekkai Shihou Fuujin</font>" quando a bijuu estiver com 20% ou menos de vida.<br>
				Este jutsu tem a range de 1 sqm(tem que ser usado colado na bijuu), ou seja, voce tem que usar o jutsu colado na bijuu.<br><br>
				As bijuus nascem a cada 1 hora apos ser morta ou selada, elas estão soltas pelo mapa.<br>
				Apos selar uma bijuu voce sera o jinchuuriki dela por 7 dias, voce nao podera selar outra bijuu enquanto estiver com uma ainda!<br>
				Ao se tornar um jinchuuriki voce podera usar o jutsu "<font color="red">bijuu furie</font>", e se transformar na bijuu ganhando assim novos jutsus especiais.<br>


				<script type="text/javascript">
					var deleted = [""];
					var maximage = 9;
					var a = 9;
					var minimage = 1;
					var i1 = 0;
					
					$(function(){
						$("#p1").attr("class","Pagination-Button-Activated");
					});
				</script>
				
				<link rel="stylesheet" type="text/css" href="/bijuus/CSS/Pagination.css">
				
				<script type="text/javascript" src="/bijuus/JS/images.js"></script>
				
				<div id="rolls">
					<center>
						<div id="rolltop">
							<div onclick="closeimage()" id="Close"></div>
						</div>
							
						<div id="rolltext">
							<div id="lsign" onclick="previmage()"></div>
							<div class="container">
							<IFRAME id="rollimage" src="/bijuus/images/9.php" width="586" height="600" scrolling="no" frameborder="0" align="center"></IFRAME>
							</div>
							<div id="rsign" onclick="nextimage()"></div>
						</div>
							
						<div id="rollbot"></div>
					</center>
				</div>
				<div id="blackback"></div>
				
				<center><table class="tablestyle"cellspacing="0"><tr><td><div style="width:5px;"></div></td><td>
			
					<div style="width:93.75px;" class="img-shadow">
						<center>
							<div style="height:4px;"></div>

							<image onclick="selectimage(9);" class="top" src="/bijuus/previews/9.png" style="height:auto; -webkit-border-radius: 3px; -moz-border-radius: 3px; border-radius: 3px; width:85.75px; max-height:200px; cursor:pointer;" />
							
							<div style="height:4px;"></div>
						</center>
					</div>
				</td><td><div style="width:5px;"></div></td><td>
					<div style="width:93.75px;" class="img-shadow">
						<center>
							<div style="height:4px;"></div>

							<image onclick="selectimage(8);" class="top" src="/bijuus/previews/8.png" style="height:auto; -webkit-border-radius: 3px; -moz-border-radius: 3px; border-radius: 3px; width:85.75px; max-height:200px; cursor:pointer;" />
							
							<div style="height:4px;"></div>
						</center>
					</div>
				</td><td><div style="width:5px;"></div></td><td>
					<div style="width:93.75px;" class="img-shadow">
						<center>
							<div style="height:4px;"></div>

							<image onclick="selectimage(7);" class="top" src="/bijuus/previews/7.png" style="height:auto; -webkit-border-radius: 3px; -moz-border-radius: 3px; border-radius: 3px; width:85.75px; max-height:200px; cursor:pointer;" />
							
							<div style="height:4px;"></div>
						</center>
					</div>
				</td><td><div style="width:5px;"></div></td></tr><tr><td><div style="height:5px;"></div></td></tr><tr><td><div style="width:5px;"></div></td><td>
					<div style="width:93.75px;" class="img-shadow">
						<center>
							<div style="height:4px;"></div>

							<image onclick="selectimage(6);" class="top" src="/bijuus/previews/6.png" style="height:auto; -webkit-border-radius: 3px; -moz-border-radius: 3px; border-radius: 3px; width:85.75px; max-height:200px; cursor:pointer;" />
							
							<div style="height:4px;"></div>
						</center>
					</div>
				</td><td><div style="width:5px;"></div></td><td>
					<div style="width:93.75px;" class="img-shadow">
						<center>
							<div style="height:4px;"></div>

							<image onclick="selectimage(5);" class="top" src="/bijuus/previews/5.png" style="height:auto; -webkit-border-radius: 3px; -moz-border-radius: 3px; border-radius: 3px; width:85.75px; max-height:200px; cursor:pointer;" />
							
							<div style="height:4px;"></div>
						</center>
					</div>
				</td><td><div style="width:5px;"></div></td><td>
					<div style="width:93.75px;" class="img-shadow">
						<center>
							<div style="height:4px;"></div>

							<image onclick="selectimage(4);" class="top" src="/bijuus/previews/4.png" style="height:auto; -webkit-border-radius: 3px; -moz-border-radius: 3px; border-radius: 3px; width:85.75px; max-height:200px; cursor:pointer;" />
							
							<div style="height:4px;"></div>
						</center>
					</div>
				</td><td><div style="width:5px;"></div></td></tr><tr><td><div style="height:5px;"></div></td></tr><tr><td><div style="width:5px;"></div></td><td>
					<div style="width:93.75px;" class="img-shadow">
						<center>
							<div style="height:4px;"></div>

							<image onclick="selectimage(3);" class="top" src="/bijuus/previews/3.png" style="height:auto; -webkit-border-radius: 3px; -moz-border-radius: 3px; border-radius: 3px; width:85.75px; max-height:200px; cursor:pointer;" />
							
							<div style="height:4px;"></div>
						</center>
					</div>
				</td><td><div style="width:5px;"></div></td><td>
					<div style="width:93.75px;" class="img-shadow">
						<center>
							<div style="height:4px;"></div>

							<image onclick="selectimage(2);" class="top" src="/bijuus/previews/2.png" style="height:auto; -webkit-border-radius: 3px; -moz-border-radius: 3px; border-radius: 3px; width:85.75px; max-height:200px; cursor:pointer;" />
							
							<div style="height:4px;"></div>
						</center>
					</div>
				</td><td><div style="width:5px;"></div></td><td>
					<div style="width:93.75px;" class="img-shadow">
						<center>
							<div style="height:4px;"></div>

							<image onclick="selectimage(1);" class="top" src="/bijuus/previews/1.png" style="height:auto; -webkit-border-radius: 3px; -moz-border-radius: 3px; border-radius: 3px; width:85.75px; max-height:200px; cursor:pointer;" />
							
							<div style="height:4px;"></div>
						</center>
					</div>
				</td><td><div style="width:5px;"></div></td></tr><tr><td><div style="height:5px;"></div></td></tr></table><table cellspacing="0"><tr><td><div style="width:5px;"></div></td><td><div style="width:5px;"></div></td></tr></table></center>
		</div>
	<div id="visual-info"></div>
	


<?php
include 'layout/overall/footer.php'; ?>
