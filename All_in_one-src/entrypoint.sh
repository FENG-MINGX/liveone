#!/bin/sh
# All_in_one 入口：PUID/PGID/UMASK + 日志转发 + 自有访问令牌(随机生成、持久化、打印到 docker logs)
set -e
if [ -n "$UMASK" ]; then echo "Setting umask to: $UMASK"; umask "$UMASK"; fi
PUID=${PUID:-0}
PGID=${PGID:-0}
mkdir -p /app/data/logs /app/video

TOKEN_FILE=/app/data/access_token.txt
if [ -s "$TOKEN_FILE" ]; then
    ACCESS_TOKEN=$(cat "$TOKEN_FILE")
else
    ACCESS_TOKEN=$(head -c 64 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)
    printf '%s' "$ACCESS_TOKEN" > "$TOKEN_FILE"
fi
export BILILIVE_TOOLS_PASSKEY="$ACCESS_TOKEN"
echo "============================================================"
echo "[all-in-one] 访问令牌 Access Token: $ACCESS_TOKEN"
echo "[all-in-one] 查看命令: docker logs all-in-one 2>&1 | grep '访问令牌 Access Token'"
echo "============================================================"

for f in backend.out.log backend.err.log caddy.out.log caddy.err.log; do
    [ -f "/app/data/logs/$f" ] || : > "/app/data/logs/$f" 2>/dev/null || true
done
( tail -n +1 -F \
    /app/data/logs/backend.out.log /app/data/logs/backend.err.log \
    /app/data/logs/caddy.out.log /app/data/logs/caddy.err.log 2>/dev/null ) &

if [ "$PUID" != "0" ] || [ "$PGID" != "0" ]; then
    echo "Setting up user with PUID=$PUID and PGID=$PGID"
    if ! getent group "$PGID" > /dev/null 2>&1; then groupadd -g "$PGID" appgroup; fi
    if ! getent passwd "$PUID" > /dev/null 2>&1; then useradd -u "$PUID" -g "$PGID" -s /bin/sh -M appuser; fi
    chown -R "$PUID:$PGID" /app/data /app/video 2>/dev/null || true
    exec gosu "$PUID:$PGID" "$@"
else
    exec "$@"
fi
