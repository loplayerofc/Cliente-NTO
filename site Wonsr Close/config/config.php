<?php
	$config['pagSeguro']['email'] = "wonsr2019@gmail.com"; // Email da conta pagseguro
	$config['pagSeguro']['token'] = "559533d6-5bb1-41df-b89c-6162f589029f877eafc54fc9ad27c20d75d6bf144ce90db3-e587-4a18-af69-9294f658f68e"; // Seu TOKEN
	$config['pagSeguro']['urlRedirect'] = 'https://wonsr.com.br/';
	$config['pagSeguro']['urlNotification'] = 'https://wonsr.com.br/retpagseguro.php';
	$config['pagSeguro']['productName'] = 'Pontos Vip'; // Nome do produto que irá aparecer no pagseguro
	$config['pagSeguro']['productValue'] = 0.50; // valor de cada ponto ex.: 0.50 = R$ 0,50 / 1.50 = R$ 1,50 ....
	$config['pagSeguro']['doublePoints'] = false; // se true ativa double points / se false desativa
	$config['pagSeguro']['doublePointsRate'] = 2; // multiplicador double point ex: 2x 0.50
	$config['pagSeguro']['doublePointsValue'] = 100; // double point a partir de uma quatidade
	$config['pagSeguro']['host'] = '51.81.48.153'; // host banco de dados
	$config['pagSeguro']['database'] = 'wonsr'; // nome do banco de dados
	$config['pagSeguro']['databaseUser'] = 'root'; // usuario banco de dados
	$config['pagSeguro']['databasePass'] = 'wonsr24250ak21'; // senha banco de dados
