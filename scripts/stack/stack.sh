#!/usr/bin/env bash
# stack.sh up|down <part…>: parts are cms, cmsdev, api, apitest, web, webdev, media and demo.
# `apitest` is the API with a stand-in for the payment gateway, on the port of `api`. `cms` and `web` need a build first.
# STACK_DB names another database for the CMS.
source "$(dirname "$0")/lib.sh"; action=$1; shift
for part in "$@"; do
  pid="$WORK/run/$part.pid"
  if [ "$action" = down ]; then [ -f "$pid" ] && kill -TERM -- "-$(cat "$pid")" 2>/dev/null; rm -f "$pid"; continue; fi
  next=node_modules/next/dist/bin/next
  case $part in
    cms) dir=apps/cms; command=(node $next start --port 3001);;
    cmsdev) dir=apps/cms; command=(node --max-old-space-size=2048 $next dev --webpack --port 3001);;
    api) dir=apps/api; command=(bun src/index.ts);;
    apitest) dir=apps/api; command=(bun --preload "$STACK/zibal.mjs" src/index.ts);;
    web) dir=apps/web; command=(node $next start --port 3000);;
    webdev) dir=apps/web; command=(node $next dev --port 3000);;
    media) dir=apps/cms; command=(node "$STACK/files.mjs" "$ROOT/apps/cms/media" 3003 flat);;
    demo) dir=docs/demo-archive; command=(node "$STACK/files.mjs" "$ROOT/docs/demo-archive/out" 4173);;
    *) echo "unknown part $part" >&2; exit 1;;
  esac
  python3 - "$ROOT/$dir" "$WORK/logs/$part.log" "$pid" "${STACK_DB:+$PG/$STACK_DB}" "${command[@]}" <<'P'
import os, subprocess, sys
folder, log, pid, database, *command = sys.argv[1:]
values = {k: os.environ[k] for k in ("PATH", "HOME", "LANG", "TMPDIR") if k in os.environ}
file = os.path.join(folder, ".env.mro")
for line in open(file) if os.path.exists(file) else []:
    line = line.strip()
    if line and line[0] != "#" and "=" in line:
        key, value = line.split("=", 1)
        values[key] = value.strip("\"'").replace("\\n", "\n")
if command[-3:-2] == ["start"]: values["NODE_ENV"] = "production"
if database and folder.endswith("apps/cms"): values["DATABASE_URL"] = database
child = subprocess.Popen(command, cwd=folder, env=values, start_new_session=True, stdin=subprocess.DEVNULL, stdout=open(log, "w"), stderr=subprocess.STDOUT)
open(pid, "w").write(str(child.pid))
P
done
