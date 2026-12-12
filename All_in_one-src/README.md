# All_in_one（源码版）

bili-sync（Rust）＋ biliLive-tools（TypeScript）→ **单镜像 / 单容器 / 单端口(8080) / 统一入口页面**。
与"官方镜像版"不同：本版 biliLive-tools 是**从源码构建**（这样才能承载"删功能/改功能"的定制）。

## 构建（两步，全自动）
```bash
cd All_in_one-src
cp .env.example .env      # 改 PASSKEY / BILIKEY
bash build.sh
```
`build.sh` 做两件事：
1. 用**上游官方 Dockerfile**（`src/biliLive-tools/docker/Dockerfile`，target=fullstack）从源码构建 biliLive 全栈镜像 `all-in-one-bililive:local`（含我们的源码改动）；
2. 用 `Dockerfile.addon` 在其上叠加 bili-sync 二进制 + 预编译前端 + supervisor + 单端口 Caddy + 统一入口页，产出 `all-in-one:latest`。

## 组成
| 进程 | 端口(容器内) |
|---|---|
| biliLive-tools 后端 | 18010（内部） |
| bili-sync | 12345（内部） |
| Caddy（单端口网关+静态+反代） | **8080（唯一对外）** |

路径分流：`/`入口页；`/live/*` biliLive 前端；`/live/api/*`→18010；`/sync/*` bili-sync 前端；`/api/*`→12345。

## 目录
- `Dockerfile.addon` 叠加层镜像
- `build.sh` 两步构建脚本
- `bilisync-web/` bili-sync 预编译前端（/sync 基路径）
- `caddy/Caddyfile`、`shell/index.html`、`supervisord.conf`、`entrypoint.sh` 集成层
- `docker-compose.yml` 运行配置（端口/卷/env）

## 依赖
- 第 1 步（源码构建 biliLive）需要：拉 `node:24.18` 基础镜像；npm registry 装包（pnpm）；GitHub Releases 下载字体（NotoSansSC/NotoEmoji）与 BaiduPCS-Go、aliyunpan 二进制；从 cloudsmith apt 源安装 caddy。
- 第 2 步（叠加层）需要：拉 `amtoaer/bili-sync-rs` 镜像取静态二进制；apt 安装 supervisor。
- 首次构建耗时长（pnpm 装包 + 前端/后端编译），内存建议 ≥4GB。

## 运行时注意
- **bili-sync 认证 token**：仅首次启动打印一次，被 supervisor 写入容器内 `/app/data/logs/bilisync.out.log`（不在 `docker logs` 里）。取法：`docker exec all-in-one grep -m1 auth_token /app/data/logs/bilisync.out.log`。
- **下载目录**：bili-sync 的下载路径在 Web UI（设置页）里按订阅配置；默认是相对模板，本镜像把其工作目录设为 `/media`，compose 已挂载 `./media:/media`，留默认或填 `/media/...` 都会落到宿主机 `./media`。
- **版本固定（建议）**：`Dockerfile.addon` 的 `BILISYNC_IMAGE` 默认 `:latest`，而 `/sync` 前端是按 bili-sync **v2.11.1** 预编译的。建议把镜像 tag 固定为与前端一致的版本（如 `amtoaer/bili-sync-rs:2.11.1`，以发布页实际 tag 为准），避免 `:latest` 漂移导致前后端 API 不匹配。

## 功能裁剪
源码裁剪改动在 `src/biliLive-tools`（另见 `docs/功能裁剪映射.md`）。当前版本状态见《项目进展记录.md》。
