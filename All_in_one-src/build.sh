#!/usr/bin/env bash
# 从源码构建并启动 All_in_one（源码版，单端口统一入口）
# 用法：在 All_in_one-src 目录执行  bash build.sh
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"

if [ ! -f .env ]; then
  [ -f .env.example ] && cp .env.example .env || true
  echo "[提示] 如无 .env 请先按 .env.example 生成并填写 PASSKEY/BILIKEY。"
fi

echo "== Step 1/2: 用上游官方 Dockerfile 从源码构建 biliLive-tools（含裁剪） =="
docker build \
  -f "$ROOT/All_in_one-src/Dockerfile.bililive" \
  --target fullstack \
  --build-arg VITE_DEFAULT_SERVER=/live/api \
  --build-arg VITE_FULLSTACK=true \
  -t all-in-one-bililive:local \
  "$ROOT/src/biliLive-tools"

echo "== Step 2/2: 叠加单端口网关与统一外壳，构建最终镜像 =="
docker build -f Dockerfile.addon -t all-in-one:latest .

echo "== 启动 =="
docker compose up -d --force-recreate
docker compose ps
echo
echo "完成：打开  http://<NAS_IP>:${APP_PORT:-8080}"
echo "  访问令牌已打印到容器日志："
echo "    docker logs all-in-one 2>&1 | grep '访问令牌 Access Token'"
