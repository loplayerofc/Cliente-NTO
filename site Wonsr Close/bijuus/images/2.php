
<link rel="stylesheet" type="text/css" href="/bijuus/CSS/scrollBar.css">
<style type="text/css">	
.modalDialog {
  position: fixed;
  font-family: Arial, Helvetica, sans-serif;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(0, 0, 0, 0.8);
  z-index: 99999;
  opacity: 0;
  -webkit-transition: opacity 400ms ease-in;
  -moz-transition: opacity 400ms ease-in;
  transition: opacity 400ms ease-in;
  pointer-events: none;
}
.modalDialog:target {
  opacity: 1;
  pointer-events: auto;
}
.modalDialog > div {
  width: 400px;
  position: relative;
  margin: 10% auto;
  padding: 5px 20px 13px 20px;
  border-radius: 10px;
  background: #3D2A23;
  background: -moz-linear-gradient(#3D2A23, #4C352C);
  background: -webkit-linear-gradient(#3D2A23, #4C352C);
  background: -o-linear-gradient(#3D2A23, #4C352C);
}
.close {
  background: #606061;
  color: #FFFFFF;
  line-height: 25px;
  position: absolute;
  right: -12px;
  text-align: center;
  top: -10px;
  width: 24px;
  text-decoration: none;
  font-weight: bold;
  -webkit-border-radius: 12px;
  -moz-border-radius: 12px;
  border-radius: 12px;
  -moz-box-shadow: 1px 1px 3px #000;
  -webkit-box-shadow: 1px 1px 3px #000;
  box-shadow: 1px 1px 3px #000;
}
.close:hover {
  background: #B22222;
}

a:link, a:visited {
	text-decoration: none;
	font-weight: bold;
	color: #007FFF
	}
a:hover {
	text-decoration: none; 
	font-weight: bold;
	color: #f00
	}
a:active {
	text-decoration: none
}

</style>


<div class="container">
  
<center><img src="/bijuus/img/8.png" height="350" width="330"></center>

<center><h2><font color="#D0C690">Hachibi</font></h2></center>

<TABLE class="boldtableitens" width="100%">
<TR bgcolor="#2C1F19">
 <TD><center><b>Name</b></TD>
 <TD><center><b>Description</b></TD>
</TR>
<TR bgcolor="#3D2A23">
<TD class="word"><center>&nbsp;<font color="#D0C690">Ultimate Bijuu Dama</TD>
<TD class="des"><center>

<a href="#openModal1">Ultimate Bijuu Dama</a>

<div id="openModal1" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Ultimate Bijuu Dama"</h2>
		<p>Em sua forma Bijuu, o Jinchuuriki arremessa uma onda de energia em linha reta, paralizando e causando dano a todos os players atingidos por esta habilidade. </p>
	</div>
</div>

</TD>
</TR>
<TR bgcolor="#4C352C">
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Regeneration</font></TD>
<TD class="des"><center>

<a href="#openModal2">Bijuu Regeneration</a>

<div id="openModal2" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Regeneration"</h2>
		<p>Em sua forma Bijuu, O Jinchuuriki regenera uma quantidade massiva de vida (HP).</p>
	</div>
</div>

</TD>
</TR>
<TR bgcolor="#3D2A23">
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Shokushu</font></TD>
<TD class="des"><center>

<a href="#openModal3">Bijuu Shokushu</a>

<div id="openModal3" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Shokushu"</h2>
		<p>O Jinchuuriki ataca o seu oponente com um dos tentáculos do Hachibi, causando dano ao mesmo.</p>
	</div>
</div>

</TD>

</TR>
<TR bgcolor="#4C352C">
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Chikara</font></TD>
<TD class="des"><center>

<a href="#openModal4">Bijuu Chikara</a>

<div id="openModal4" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Chikara"</h2>
		<p>O Jinchuuriki se teletransporta para cima de seu oponente dando um dano massivo e deixando-o atordoado/imóvel pelos próximos 4 segundos.</p>
	</div>
</div>

</TD>
</TR>
<TR bgcolor="#3D2A23">
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Yoroi Sokudo</font></TD>
<TD class="des"><center>

<a href="#openModal5">Bijuu Yoroi Sokudo</a>

<div id="openModal5" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Yoroi Sokudo"</h2>
		<p>O Jinchuuriki utiliza a tinta preta do hachibi para causar lentidão de 60% em um único alvo, essa lentidão fica no alvo por 10 segundos, se o alvo tentar usar algum jutsu de speed, o alvo ainda continura apenas com 60% de seu speed.</p>
	</div>
</div>

</TD>
</TR>

</Table>

</div>
