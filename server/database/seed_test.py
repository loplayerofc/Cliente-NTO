#!/usr/bin/env python3
"""Emit a private, one-player test seed for the reconstructed WONSR database.
Run after the OTX has initialized triggers. No real user data or plaintext password.
"""
import argparse
import getpass
import hashlib
import os
import re
import secrets
from pathlib import Path

def build_seed(account, player, password, salt):
    if not re.fullmatch(r"[A-Za-z0-9]{3,32}", account) or account == "10":
        raise ValueError("Conta: 3–32 caracteres alfanuméricos; não use a conta especial 10.")
    if not re.fullmatch(r"[A-Za-z][A-Za-z ]{2,29}", player) or player != player.strip():
        raise ValueError("Nome: 3–30 letras/espaços.")
    if len(password) < 12 or not re.fullmatch(r"[!-~]+", password):
        raise ValueError("Senha de teste: 12+ caracteres ASCII imprimíveis sem espaços.")
    if not re.fullmatch(r"[a-f0-9]{40}", salt):
        raise ValueError("Salt inválido.")
    hashed = hashlib.sha1((salt + password).encode("ascii")).hexdigest()
    # Level 8 and rook vocation gains from iologindata.cpp + vocations.xml;
    # initial outfit 266 (voc 1), depot tile previously validated in web data.
    # The real OTX trigger creates all seven skill rows.
    return f"""START TRANSACTION;
INSERT INTO `accounts` (`name`,`password`,`salt`,`group_id`) VALUES ('{account}','{hashed}','{salt}',1);
SET @test_account = LAST_INSERT_ID();
INSERT INTO `players` (`name`,`account_id`,`world_id`,`group_id`,`vocation`,`level`,`experience`,`health`,`healthmax`,`mana`,`manamax`,`cap`,`soul`,`sex`,`looktype`,`town_id`,`posx`,`posy`,`posz`,`conditions`)
VALUES ('{player}',@test_account,0,1,1,8,4200,185,185,35,35,435,100,1,266,1,2051,2038,7,X'');
INSERT INTO `znote_accounts` (`account_id`,`points`) VALUES (@test_account,0);
COMMIT;
"""

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="arquivo SQL privado fora do repositório")
    args = parser.parse_args()
    output = args.output.resolve()
    repo = Path(__file__).resolve().parents[2]
    if output == repo or repo in output.parents:
        parser.error("O arquivo de teste deve ficar fora do repositório.")
    if not output.parent.is_dir():
        parser.error("Diretório de saída inexistente.")
    account = input("Conta local de teste: ").strip()
    player = input("Nome do personagem de teste: ").strip()
    password = getpass.getpass("Senha de teste (não reutilize uma senha real): ")
    if password != getpass.getpass("Confirme a senha: "):
        parser.error("Senhas diferentes.")
    try:
        sql = build_seed(account, player, password, secrets.token_hex(20))
        with os.fdopen(os.open(output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w", encoding="ascii") as f:
            f.write(sql)
    except (ValueError, OSError) as e:
        parser.error(str(e))
    print("Arquivo de teste criado; contém hash e salt. Mantenha-o fora do Git.")

if __name__ == "__main__":
    main()
