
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
  
<center><img src="/bijuus/img/9.png" height="350" width="330"></center>

<center><h2><font color="#D0C690">Kyuubi</font></h2></center>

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
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Chakura Tenso</font></TD>
<TD class="des"><center>

<a href="#openModal3">Bijuu Chakura Tenso</a>

<div id="openModal3" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Chakura Tenso"</h2>
		<p>O Jinchuuriki concede um buff de regeneração base de vida e chakra para si mesmo e todos os aliados em party (Sistema de Party) pelos próximos 10 segundos, regenerando 15k de vida e chakra por segundo.</p>
	</div>
</div>

</TD>

</TR>
<TR bgcolor="#4C352C">
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Dai Panchi</font></TD>
<TD class="des"><center>

<a href="#openModal4">Bijuu Dai Panchi</a>

<div id="openModal4" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Dai Panchi"</h2>
		<p>O jinchuuriki utiliza os punhos da kyuubi para causar dano a todos os inimigos que estiverem em uma grande área ao seu redor, e aprisiona os inimigos atingindo até o fim da animação do jutsu.</p>
	</div>
</div>

</TD>
</TR>
<TR bgcolor="#3D2A23">
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Renzoku Dama</font></TD>
<TD class="des"><center>

<a href="#openModal5">Bijuu Renzoku Dama</a>

<div id="openModal5" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Renzoku Dama"</h2>
		<p>O Jinchuuriki arremessa uma rajada de 10 mini-bijuus que explodem em um alvo único, causando um dano massivo ao mesmo.</p>
	</div>
</div>

</TD>
</TR>

</Table>

</div>
