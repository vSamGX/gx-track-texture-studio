#!/bin/sh
# Starts GX Track Texture Studio on Linux and Mac. Keep the window it opens in while you use the Studio.
cd "$(dirname "$0")" || exit 1
ok() { command -v "$1" >/dev/null 2>&1 && "$1" -c 'import sys; sys.exit(sys.version_info < (3, 8))' >/dev/null 2>&1; }
wait_key() { [ -t 0 ] && { printf '\nPress Enter to close. '; read -r _; }; }
if [ "$(uname)" != Darwin ] && [ ! -t 1 ] && [ -z "$GXTTS_WINDOW" ]; then  # double-clicked: open a window, so there is something to close
  export GXTTS_WINDOW=1; me="$PWD/$(basename "$0")"
  for t in konsole gnome-terminal ptyxis kgx xfce4-terminal mate-terminal xterm; do
    command -v $t >/dev/null 2>&1 || continue
    case $t in gnome-terminal|ptyxis) exec $t -- "$me" ;; xfce4-terminal) exec $t -x "$me" ;; *) exec $t -e "$me" ;; esac
  done
fi
for p in python3 /opt/homebrew/bin/python3 /usr/local/bin/python3 python3.14 python3.13 python3.12 python3.11 python3.10 python3.9 python3.8 python; do
  if ok "$p"; then
    "$p" server.py "$@"; r=$?
    [ $r -eq 0 ] || [ $r -ge 128 ] || wait_key
    exit $r
  fi
done
echo
echo "The Studio needs Python 3.8 or newer, which was not found."
if [ "$(uname)" = Darwin ]; then
  echo "If your Mac just offered to install the command line developer tools, choose Install,"
  echo "wait until it is done, and start this file again. They are Apple's own and free."
  echo "You can also get Python from https://www.python.org/downloads/"
else echo "Install the package python3 with your system's software manager, then start this file again."; fi
wait_key; exit 1
