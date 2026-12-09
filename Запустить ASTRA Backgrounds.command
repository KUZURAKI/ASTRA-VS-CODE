#!/bin/zsh -l
cd -- "${0:A:h}" || exit 1

if ! command -v node >/dev/null 2>&1; then
  print -u2 "Для запуска нужен Node.js в PATH."
  read -k 1 '?Нажми любую клавишу, чтобы закрыть окно. '
  exit 1
fi

node ./launcher.cjs "$@"
result=$?
if (( result != 0 )); then
  read -k 1 '?Нажми любую клавишу, чтобы закрыть окно. '
fi
exit "$result"
