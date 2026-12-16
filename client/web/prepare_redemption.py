"""Prepare an isolated, pinned Redemption source checkout for WONSR.

No download, assets, account data or secrets. The caller supplies source.
The build proof is not a runnable game distribution.
"""
import argparse
import subprocess
from pathlib import Path

REVISION = "c689da87cece0d582bf45f6691a6b11c134ba5cb"
UPSTREAM = "https://github.com/opentibiabr/otclient"
FEATURES = "modules/game_features/features.lua"
WEB_CONNECTION = "src/framework/net/webconnection.cpp"
INIT = "init.lua"
DOCKERFILE = "Dockerfile.browser"
DOCKER_UPDATE = "RUN apt-get update -y"
DOCKER_RETRY = (
    "RUN set -e; for attempt in 1 2 3 4; do "
    "apt-get update -y -o Acquire::Retries=3 && exit 0; "
    "rm -rf /var/lib/apt/lists/*; sleep 15; done; exit 1"
)

OLD_URL = '''    std::string ip = std::string(host);
    ip.length() == 0 ? ip = "localhost" : ip;

#ifdef NDEBUG
    const std::string prefix = "wss://";
#else
    const std::string prefix = "ws://";
#endif

    m_pthread = pthread_self();

    const std::string url = prefix + ip + ":" + std::to_string(port);'''
NEW_URL = '''    // WONSR local build proof: never trust the game host/port from a
    // character list as a browser network destination.
    (void)host;
    (void)port;
    m_pthread = pthread_self();
    const std::string url = gameWorld
        ? "ws://localhost:8765/game" : "ws://localhost:8765/login";'''
OLD_FEATURES = '''        if version >= 860 then
            g_game.enableFeature(GameAttackSeq)
        end'''
NEW_FEATURES = OLD_FEATURES + '''

        -- WONSR 8.60 extended profile, not generic protocol 860.
        if version == 860 then
            g_game.enableFeature(GameSpritesU32)
            g_game.enableFeature(GameMagicEffectU16)
            g_game.enableFeature(GameDistanceEffectU16)
        end'''
INIT_PROFILE = '''-- WONSR local build proof; no remote services or asset downloads.
Services = { clientAssets = { enabled = false } }
Servers_init = {
    ["localhost"] = { port = 8765, protocol = 860, httpLogin = false, useAuthenticator = false }
}

'''


def replace_once(source, old, new, label):
    if source.count(old) != 1:
        raise ValueError(f"{label}: expected one upstream anchor")
    return source.replace(old, new, 1)


def transform(sources):
    # Compute every change before writing; fail closed on source drift.
    init = sources[INIT]
    start = init.index("-- updater\n")
    end = init.index('g_app.setName("OTClient - Redemption");')
    if start >= end or "clientAssets" not in init[start:end] or "Servers_init" not in init[start:end]:
        raise ValueError("init.lua: upstream configuration anchor changed")
    return {
        FEATURES: replace_once(sources[FEATURES], OLD_FEATURES, NEW_FEATURES, FEATURES),
        WEB_CONNECTION: replace_once(sources[WEB_CONNECTION], OLD_URL, NEW_URL, WEB_CONNECTION),
        INIT: init[:start] + INIT_PROFILE + init[end:],
        DOCKERFILE: replace_once(sources[DOCKERFILE], DOCKER_UPDATE, DOCKER_RETRY, DOCKERFILE),
    }


def prepare(root):
    actual = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
    if actual != REVISION:
        raise ValueError(f"Expected pinned upstream commit {REVISION}, got {actual}")
    if subprocess.check_output(["git", "-C", str(root), "status", "--porcelain"], text=True).strip():
        raise ValueError("Use a clean, disposable upstream checkout")
    sources = {p: (root / p).read_text(encoding="utf-8") for p in (FEATURES, WEB_CONNECTION, INIT, DOCKERFILE)}
    updates = transform(sources)
    # The compile-only proof doesn't load game resources. Sparse checkout omits
    # data/mods and all other modules. Refuse accidental inclusion of assets.
    for directory in ("data", "mods"):
        location = root / directory
        if location.exists() and any(location.iterdir()):
            raise ValueError(f"{directory}/ must be empty for the asset-free build proof")
    for path in (root / "modules").rglob("*"):
        if path.is_file() and path.suffix.lower() not in (".lua", ".otmod"):
            raise ValueError(f"Unexpected non-code module resource: {path.relative_to(root)}")
    for directory in ("data", "mods"):
        location = root / directory
        location.mkdir(exist_ok=True)
        (location / ".compile-only").write_text("No game assets in this build proof.\n")
    for path, updated in updates.items():
        (root / path).write_text(updated, encoding="utf-8")
    return sorted(updates)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", type=Path)
    args = parser.parse_args()
    for name in prepare(args.checkout.resolve()):
        print("Prepared:", name)


if __name__ == "__main__":
    main()
