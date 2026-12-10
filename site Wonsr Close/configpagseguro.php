<?php
	$config['pagSeguro']['email'] = "wonsr2019@gmail.com"; // Email da conta pagseguro
	$config['pagSeguro']['token'] = "ecfb1e0c-fbb2-4e20-bd21-33887528dfac5fa7250e44b580ee1afb700c3c4cfc15c2d3-d450-4532-ae83-b48c6d7f6c71"; // Seu TOKEN
	$config['pagSeguro']['urlRedirect'] = $config['site_url'];
	$config['pagSeguro']['urlNotification'] = ''.$config['site_url'].'/retpagseguro.php';
	$config['pagSeguro']['productName'] = 'Pontos Vip'; // Nome do produto que irá aparecer no pagseguro
	$config['pagSeguro']['productValue'] = 0.50; // valor de cada ponto ex.: 0.50 = R$ 0,50 / 1.50 = R$ 1,50 ....
	$config['pagSeguro']['doublePoints'] = false; // se true ativa double points / se false desativa
	$config['pagSeguro']['doublePointsRate'] = 2; // multiplicador double point ex: 2x 0.50
	$config['pagSeguro']['doublePointsValue'] = 100; // double point a partir de uma quatidade
	$config['pagSeguro']['host'] = '45.35.220.52';// host banco de dados
	$config['pagSeguro']['database'] = 'wonsr'; // nome do banco de dados
	$config['pagSeguro']['databaseUser'] = 'root'; // usuario banco de dados
	$config['pagSeguro']['databasePass'] = 'wonsraqwjkl'; // senha banco de dados
