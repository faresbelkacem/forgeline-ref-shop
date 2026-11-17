#!/usr/bin/env bash
# Runs the four stored commands (forgeline.json) in a clean node:26 container, on a copy
# of the working tree without node_modules, and asserts every exit code.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME="forgeline-e0s9-e2e-$$"
trap 'docker rm -f "$NAME" >/dev/null 2>&1 || true' EXIT
docker create --name "$NAME" -w /work node:26.13.1 sh -c '
set -u
fail=0
step() { n=$1; shift; "$@" >"/tmp/$n.log" 2>&1; rc=$?; echo "$n exit=$rc"; [ $rc -eq 0 ] || { fail=1; tail -20 "/tmp/$n.log"; }; }
step setup npm ci
step test npm test
step lint npm run lint
PORT=3000 npm start >/tmp/start.log 2>&1 &
pid=$!
ok=1
for i in $(seq 1 30); do
  if node -e "fetch(\"http://127.0.0.1:3000/health\").then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"; then ok=0; break; fi
  sleep 0.5
done
echo "start answers=$([ $ok -eq 0 ] && echo yes || echo no)"
kill -TERM $pid; wait $pid; rc=$?
# start is a long-running server: it must answer, and stop cleanly on our SIGTERM (npm reports 143 for that).
echo "start exit-after-sigterm=$rc"
[ $ok -eq 0 ] && { [ $rc -eq 0 ] || [ $rc -eq 143 ]; } && [ $fail -eq 0 ]
' >/dev/null
tar --exclude=node_modules --exclude=.git -cf - . | docker cp - "$NAME:/work"
docker start -a "$NAME"
echo "E2E OK"
