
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
  
<center><img src="/bijuus/img/5.png" height="350" width="330"></center>

<center><h2><font color="#D0C690">Gobi</font></h2></center>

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
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Suihei</font></TD>
<TD class="des"><center>

<a href="#openModal3">Bijuu Suihei</a>

<div id="openModal3" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Suihei"</h2>
		<p>O Jinchuuriki é impulsionado em uma alta velocidade para frente, sendo parado apenas quando atingir a distância final da habilidade, quando colidir com o terreno ou quando colidir com um inimigo, causando dano ao mesmo. Pode ser usada 3x seguidas antes de entrar em cooldown.</p>
	</div>
</div>

</TD>

</TR>
<TR bgcolor="#4C352C">
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Yuugeton Koogeki</font></TD>
<TD class="des"><center>

<a href="#openModal4">Bijuu Yuugeton Koogeki</a>

<div id="openModal4" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Yuugeton Koogeki"</h2>
		<p>O Jinchuuriki invoca os vapores quentes do Gobi em uma área ao seu redor pelos próximos 10 segundos, causando dano ao longo do tempo em todos os inimigos ao alcance da habilidade em sua volta.</p>
	</div>
</div>

</TD>
</TR>
<TR bgcolor="#3D2A23">
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Chinbou</font></TD>
<TD class="des"><center>

<a href="#openModal5">Bijuu Chinbou</a>

<div id="openModal5" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Chinbou"</h2>
		<p>O Jinchuuriki ataca um alvo único com seu vapor quente, causando dano ao mesmo pelos próximos 10 segundos.</p>
	</div>
</div>

</TD>
</TR>

</Table>

</div>
