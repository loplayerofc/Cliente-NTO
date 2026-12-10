<?php
	$time = microtime();
	$time = explode(' ', $time);
	$time = $time[1] + $time[0];
	$start = $time;
	
	include_once("recaptchalib.php");
?>

<html>
<head>
	<meta charset="utf-8" />
	<meta http-equiv="imagetoolbar" content="no" />
	<title><?php echo $config['site_title'];?></title>	
	<link rel="stylesheet" href="layout/css/default.css" type="text/css" />
	<script src="http://code.jquery.com/jquery-1.10.2.js" type="text/javascript"></script>
	<link rel="stylesheet" type="text/css" href="layout/css/menu.css" />
	<link rel="stylesheet" type="text/css" href="layout/css/meno.css" />
	<link rel="stylesheet" type="text/css" href="layout/css/bijuu.css" />
	<link rel="stylesheet" href="layout/css/cms.css" type="text/css" />
	<link rel="stylesheet" href="layout/css/main.css" type="text/css" />
	<link rel="stylesheet" href="layout/css/news.css" type="text/css" />		
	<link rel="shortcut icon" href="layout/images/favicon.gif" />
	<script src="https://www.google.com/recaptcha/api.js?hl=pt-BR"></script>



	<!--[if IE]><script type="text/javascript">isIE = true;</script><![endif]-->

</head>
<body>
	<!--[if lte IE 8]>
		<style type="text/css">
			body {
				background-image:url(images/bg.jpg);
				background-position:top center;
			}
		</style>
	<![endif]-->
	<div id="topheader">
	<section id="wrapper">
	
		<div id="popup_bg"></div>

	<!-- confirm box -->
	<div id="confirm" class="popup">
		<h1 class="popup_question" id="confirm_question"></h1>

		<div class="popup_links">
			<a href="javascript:void(0)" class="popup_button" id="confirm_button"></a>
			<a href="javascript:void(0)" class="popup_hide" id="confirm_hide" onClick="UI.hidePopup()">
				Cancel
			</a>
			<div style="clear:both;"></div>
		</div>
	</div>

	<!-- alert box -->
	<div id="alert" class="popup">
		<h1 class="popup_message" id="alert_message"></h1>

		<div class="popup_links">
			<a href="javascript:void(0)" class="popup_button" id="alert_button">Okay</a>
			<div style="clear:both;"></div>
		</div>
	</div>



	<header id="hand"></header>
		<ul id="top_menu">
			<?php include 'layout/topmenu.php'; ?>
		</ul>
		<div id="placas">
			<?php include 'layout/widgets/serverinfo.php'; ?>
		</div>
		<div class="MenuRight"></div>

		<div id="main">
			<aside id="left">
				<div class="JoinUs">
					<a href="register.php" class="JoinUs">			 
						<div class="Register"></div>
					</a>
				</div>
				<article>
					<?php include 'layout/leftmenu.php'; ?>
				</article>
						
				</article>						
				</article>					
				</article>
			</aside>

			<aside id="right">
				<section id="slider_bg" >
					<div id="slider_frame"></div>
					<div id="slider">
						<a href="index.html"><img src="layout/images/slides/1.png" title=""/></a>
						<a href="index.html"><img src="layout/images/slides/2.png" title=""/></a>
						<a href="vote.html"><img src="layout/images/slides/3.png" title=""/></a>
						<a href="index.html"><img src="layout/images/slides/4.png" title=""/></a>
						<a href="index.html"><img src="layout/images/slides/5.png" title=""/></a>	
					</div>
				</section>