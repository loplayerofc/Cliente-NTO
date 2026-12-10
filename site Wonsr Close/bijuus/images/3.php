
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
  
<center><img src="/bijuus/img/7.png" height="350" width="330"></center>

<center><h2><font color="#D0C690">Nanabi</font></h2></center>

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
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Fuujin</font></TD>
<TD class="des"><center>

<a href="#openModal3">Bijuu Fuujin</a>

<div id="openModal3" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Fuujin"</h2>
		<p>O jinchuuriki diminui o chakra e vida máxima de um oponente em 15%, além de nerfar em 25% todas skills do oponente. Pode ser utilizado em até 3 alvos antes de a habilidade entrar em seu tempo de recarga.</p>
	</div>
</div>

</TD>

</TR>
<TR bgcolor="#4C352C">
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Yaiba</font></TD>
<TD class="des"><center>

<a href="#openModal4">Bijuu Yaiba</a>

<div id="openModal4" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Yaiba"</h2>
		<p>O Jinchuuriki recebe um escudo temporário pelos próximos 10 segundos. Qualquer dano causado ao Jinchuuriki durante este tempo, terá o dano reduzido em 50%.</p>
	</div>
</div>

</TD>
</TR>
<TR bgcolor="#3D2A23">
<TD class="word"><center>&nbsp;<font color="#D0C690">Bijuu Doton Kouka</font></TD>
<TD class="des"><center>

<a href="#openModal5">Bijuu Doton Kouka</a>

<div id="openModal5" class="modalDialog">
	<div>
		<a href="#close" title="Close" class="close">X</a>
		<h2>"Bijuu Doton Kouka"</h2>
		<p>O Jinchuuriki ataca um único alvo com o elemento doton, causando dano ao mesmo.</p>
	</div>
</div>

</TD>
</TR>

</Table>

</div>
