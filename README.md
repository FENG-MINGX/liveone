# LiveOne（All-in-One 直播录制 + B站订阅下载）

把「直播自动录制」和「B站订阅下载」合成**一个 Docker 镜像、一个端口、一个网页入口**，基于 [renmu123/biliLive-tools](https://github.com/renmu123/biliLive-tools) 的全栈版本二次开发，去掉原 Rust 的 bili-sync，改为纯 TypeScript 单栈，并对 UI 做了统一与原生重写。

## 功能

- **直播录制**：斗鱼 / 虎牙 / 抖音，支持自动监听开播、自动录制、分段、弹幕 XML、命名规则、并发数设置。
- **B站订阅下载**：UP主投稿 / 收藏夹 / 合集 / 稍后再看 四类订阅，定时检查、DASH 取流 + ffmpeg 合并、画质/命名模板/NFO、单视频下载、每次限流。
- **视频工具**：合并、修复、转码（无损或重编码）、压制（烧录字幕/弹幕）。
- **数据与任务**：数据看板、任务队列（暂停/继续/取消）、运行日志、账号管理（扫码登录）。
- **统一外壳**：单一侧栏 + 原生页面，移动端自适应（抽屉式侧栏）。

## 架构

单个容器内：

| 组件 | 作用 |
|---|---|
| biliLive-tools backend（Node/TS） | 录制、订阅下载、视频处理、任务队列 |
| Caddy | 单端口网关：`/`外壳页、`/live/*` 前端、`/live/api/*` 后端（剥前缀） |
| 统一外壳（原生 HTML/JS） | 侧栏导航 + 自研原生页面，内嵌 biliLive 前端 |

访问令牌：启动时随机生成并持久化到 `/app/data/access_token.txt`，同时打印到容器日志。网页首次打开填一次即登录。

## 构建与运行

需要 Docker + BuildKit（在 `All_in_one-src` 目录）：

```bash
cd All_in_one-src
cp .env.example .env      # 按需修改 APP_PORT / PUID / PGID
bash build.sh             # 两步构建：biliLive-tools 全栈 -> 叠加网关与外壳
```

构建完成后打开 `http://<主机IP>:8080`，令牌查看：

```bash
docker logs all-in-one 2>&1 | grep '访问令牌 Access Token'
```

## 目录结构

```
All_in_one-src/          # 构建编排：Dockerfile、Caddy、supervisord、entrypoint、统一外壳 shell/
src/biliLive-tools/      # 本项目修改过的 biliLive-tools 源码（录制/下载/任务后端）
```

## 说明

- `src/biliLive-tools/` 是 [renmu123/biliLive-tools](https://github.com/renmu123/biliLive-tools) 的修改版，遵循其原始许可；本项目在其上做了裁剪（录制裁到斗鱼/虎牙/抖音）与功能增强。
- 建议仅内网使用；对外暴露请自行加 HTTPS / 反向代理。
- B站 订阅下载需在系统内扫码登录 B站 账号；公开视频可匿名下载（最高 480P，登录后更高）。

## 从镜像仓库部署（推荐）

镜像由 GitHub Actions 自动构建（linux/arm64）并推送到 GHCR：

```
ghcr.io/feng-mingx/liveone:latest
```

前提（二选一）：
- 在 GitHub 仓库 → Packages → 把 `liveone` 包可见性设为 **public**（这样 NAS 免登录拉取）；
- 或私有包时先登录：`echo <你的PAT> | docker login ghcr.io -u FENG-MINGX --password-stdin`

NAS 上部署：

```bash
# 准备目录（compose 会挂载 data/video/media）
cd All_in_one-src
cp .env.example .env
docker compose pull
docker compose up -d
```

取访问令牌：`docker logs all-in-one 2>&1 | grep '访问令牌 Access Token'`

说明：
- 镜像为 **linux/arm64**（适配 ARM NAS，如绿联/群晖 ARM 机型）。x86 机器需自行 `bash build.sh` 本地构建。
- CI 使用 QEMU 模拟 arm64，首次构建较慢（约 20–40 分钟），之后有缓存会快一些。
- 若想改用别的镜像地址，设置环境变量 `LIVEONE_IMAGE` 即可（compose 已支持）。
