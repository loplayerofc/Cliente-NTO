<script>
$(window).load(function(){
    var image = new Array (6,2,7,4,3,5,1);
    var voc = Math.floor(image.length*Math.random())
    document.getElementById("myDiv").style.backgroundImage = "url(http://narutogame.com.br/images/layout/msg/"+voc.toString()+"/1.png)";
});
</script>

<div id="title"><div class="name">Procurar Jogadores</div></div>
<div class="msg_gai">
	<div class="msg">
		<div class="msg_text" id="myDiv" style="background:url(); background-repeat: no-repeat;">

				<div class="inner" style="padding-left:60px;width:70%;">
							<p style="padding-left:40;">
				Procurar por jogadores onlines.</p>
					<form type="submit" action="characterprofile.php" method="get">
						<input type="text" name="name" class="search">
						<input type="submit" name="submit" class="submit">
					</form>
								
				</div>


			</div>		
	</div>
</div>