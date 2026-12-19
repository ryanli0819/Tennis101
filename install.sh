#!/usr/bin/env bash
# Tennis101 on your own computer (Mac, Linux, WSL):
#     curl -fsSL https://imryanli.com/Tennis101/install.sh | bash
# Downloads the game (~5 MB) into ~/Tennis101 and starts it. No admin rights, nothing else on the computer is changed.
# Play again: ~/Tennis101/play      Update: run the line above again      Remove: delete the ~/Tennis101 folder
# The file list is read from the game page itself, so a new script in index.html needs no change here.
set -euo pipefail

main() {
  local site="${TENNIS101_SITE:-https://imryanli.com/Tennis101}" dir="${TENNIS101_DIR:-$HOME/Tennis101}"
  command -v curl >/dev/null || { echo "Tennis101 needs curl. Install it and try again." >&2; exit 1; }
  # https only, also after a redirect (the test run on this computer may use http)
  case "$site" in https://*) curl() { command curl --proto "=https" --tlsv1.2 "$@"; }; export PROTO="=https" ;; http://127.0.0.1:*|http://localhost:*) export PROTO="=http" ;; *) echo "Tennis101 only downloads over https." >&2; exit 1 ;; esac
  if [ -e "$dir" ] && [ ! -f "$dir/.tennis101" ]; then
    echo "$dir already exists and is not a Tennis101 install, so nothing was touched." >&2
    echo "Pick another folder:  curl -fsSL $site/install.sh | TENNIS101_DIR=\"\$HOME/Tennis101-game\" bash" >&2; exit 1
  fi
  local tmp; tmp="$(mktemp -d)"; trap 'rm -rf "${tmp:-}"' EXIT
  echo "Downloading Tennis101..."
  curl -fsSL "$site/index.html" -o "$tmp/index.html"
  mkdir -p "$tmp/assets/sprites"
  curl -fsSL "$site/assets/sprites/manifest.json" -o "$tmp/assets/sprites/manifest.json"
  { grep -oE '<script src="src/[A-Za-z0-9_./-]+\.js' "$tmp/index.html" | sed 's/^<script src="//'; echo datasets/anatomy/joints.json; echo assets/sprites/manifest.json; grep -oE 'assets/sprites/[A-Za-z0-9_./-]+' "$tmp/assets/sprites/manifest.json"; } | sort -u > "$tmp/files"
  ! grep -q '\.\.' "$tmp/files" || { echo "Unexpected path in the game page." >&2; exit 1; }
  local n; n="$(wc -l < "$tmp/files" | tr -d ' ')"
  [ "$n" -gt 10 ] || { echo "The game page did not list its scripts. Try again later." >&2; exit 1; }
  SITE="$site" TMP_OUT="$tmp" xargs -P 8 -I{} sh -c 'curl --proto "$PROTO" -fsSL --retry 3 --create-dirs "$SITE/$1" -o "$TMP_OUT/$1"' _ {} < "$tmp/files" \
    || { echo "The download did not finish. Check your internet and run it again." >&2; exit 1; }
  # pages that are only on the website open there
  sed -i.bak -e 's#href="presentation/"#href="https://imryanli.com/Tennis101/presentation/"#' \
    -e 's#href="agents/dashboard.html"#href="https://imryanli.com/Tennis101/agents/dashboard.html"#' \
    -e 's#href="src/serve/motion/viewer.html"#href="https://imryanli.com/Tennis101/src/serve/motion/viewer.html"#' "$tmp/src/start/flow.js"
  rm -f "$tmp/src/start/flow.js.bak" "$tmp/files"

  cat > "$tmp/play" <<'PLAY'
#!/usr/bin/env bash
# Starts Tennis101 from this folder, only for this computer, and opens it in your browser. Ctrl+C stops it.
cd "$(dirname "$0")" || exit 1
port="${PORT:-8101}"
while (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; do port=$((port + 1)); done
# on a Mac without developer tools, python3 is only a stub that opens an install window
python_ok() { command -v python3 >/dev/null && { [ "$(uname)" != Darwin ] || [ "$(command -v python3)" != /usr/bin/python3 ] || xcode-select -p >/dev/null 2>&1; }; }
url="http://localhost:$port/"
if [ -z "${NO_OPEN:-}" ]; then
  ( sleep 1; open "$url" 2>/dev/null || xdg-open "$url" 2>/dev/null || true ) >/dev/null 2>&1 &
fi
echo "Tennis101 is running at $url   (Ctrl+C to stop)"
# http.server calls socket.getfqdn() between bind and listen. On macOS 15+ that lookup
# stalls ~35s (local-network privacy) and the port stays closed until it returns.
if python_ok; then exec python3 -c 'import socket, runpy; socket.getfqdn = lambda name="": name; runpy.run_module("http.server", run_name="__main__")' "$port" --bind 127.0.0.1 >/dev/null 2>&1
elif command -v ruby >/dev/null; then exec ruby -run -e httpd . -p "$port" -b 127.0.0.1 >/dev/null 2>&1
elif command -v php >/dev/null; then exec php -S "127.0.0.1:$port" >/dev/null 2>&1
else echo "Tennis101 needs python3, ruby or php to run. Install python3 and run $PWD/play again." >&2; exit 1; fi
PLAY
  chmod +x "$tmp/play"; touch "$tmp/.tennis101"; chmod 755 "$tmp"
  mkdir -p "$(dirname "$dir")"; rm -rf "$dir"; mv "$tmp" "$dir"; tmp=""
  echo "Installed in $dir ($((n + 1)) files)."
  echo "Play again any time:  \"$dir/play\""
  [ -n "${NO_START:-}" ] || exec "$dir/play" </dev/null
}
main "$@"
