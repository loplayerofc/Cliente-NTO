#!/usr/bin/env node
"use strict";

// Parser antigo: NÃO UTILIZAR.
// Ele assumia dois contadores u16, flags u32 e sprite IDs u16. Esse layout
// desalinha o Tibia.dat 8.60 estendido deste cliente e pode gerar IDs falsos.
// Use parse-dat-860.js, que valida as quatro categorias e exige EOF exato.
console.error("Este parser foi descontinuado. Execute: node web/tools/parse-dat-860.js <Tibia.dat>");
process.exitCode = 1;
