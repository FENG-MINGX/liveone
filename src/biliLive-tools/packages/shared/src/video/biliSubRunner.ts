import { BiliClient } from "../bili/client.js";
import { listSeasonVideos } from "../bili/collection.js";
import { listFavoriteVideos } from "../bili/fav.js";
import { downloadSingleVideo, resolveCredential } from "../bili/single.js";
import { listUpperVideos } from "../bili/upper.js";
import { listWatchLater } from "../bili/watchlater.js";
import { appConfig } from "../config.js";
import { biliSubService, biliVideoService } from "../db/index.js";
import logger from "../utils/log.js";

import type { BiliSubItem } from "../db/model/biliSub.js";

export type SubscriptionType = "favorite" | "collection" | "upper" | "watchlater";

export interface ParsedSubscription {
  type: SubscriptionType;
  subKey: string;
  meta: Record<string, string | number>;
  name?: string;
}

/** 保存目录：优先 appConfig.data.video.subSavePath，否则 /app/video/。 */
export function subSaveDir(): string {
  const cfg: any = appConfig as any;
  const base =
    cfg?.data?.video?.subSavePath ??
    (typeof cfg?.data?.video === "string" ? cfg.data.video : "") ??
    "";
  return base || "/app/video";
}

export function parseSubscriptionUrl(url: string): ParsedSubscription {
  const u = url.trim();
  let m = u.match(/space\.bilibili\.com\/(\d+)/);
  if (m) return { type: "upper", subKey: m[1], meta: { mid: Number(m[1]) } };

  if (/favlist|\/fav/i.test(u)) {
    m = u.match(/[?&](?:fid|media_id)=(\d+)/);
    if (m) return { type: "favorite", subKey: m[1], meta: { mediaId: m[1] } };
  }

  m = u.match(/[?&](?:sid|season_id)=(\d+)/);
  if (m) {
    const midMatch = u.match(/[?&](?:mid|up_mid)=(\d+)/);
    return {
      type: "collection",
      subKey: m[1],
      meta: { seasonId: Number(m[1]), mid: midMatch ? Number(midMatch[1]) : 0 },
    };
  }

  if (/toview|watchlater|稍后再看/i.test(u)) return { type: "watchlater", subKey: "me", meta: {} };

  throw new Error("无法识别的订阅链接（支持 UP主空间/收藏夹/合集/稍后再看）");
}

async function listItemsByType(sub: BiliSubItem): Promise<{ bvid: string; title?: string }[]> {
  const client = new BiliClient(await resolveCredential());
  if (sub.type === "upper") {
    const mid = Number(sub.meta.mid ?? sub.subKey);
    const vs = await listUpperVideos(client, mid);
    return vs.map((v) => ({ bvid: v.bvid, title: v.title }));
  }
  if (sub.type === "favorite") {
    const vs = await listFavoriteVideos(client, String(sub.meta.mediaId ?? sub.subKey));
    return vs.map((v) => ({ bvid: v.bvid, title: v.title }));
  }
  if (sub.type === "collection") {
    const vs = await listSeasonVideos(client, Number(sub.meta.mid ?? 0), Number(sub.meta.seasonId ?? sub.subKey));
    return vs.map((v) => ({ bvid: v.bvid, title: v.title }));
  }
  if (sub.type === "watchlater") {
    const vs = await listWatchLater(client);
    return vs.map((v) => ({ bvid: v.bvid, title: v.title }));
  }
  throw new Error(`不支持的订阅类型: ${sub.type}`);
}

async function downloadItems(
  sub: BiliSubItem,
  items: { bvid: string; title?: string }[],
): Promise<{ downloaded: number; skipped: number; failed: number }> {
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;
  const opt: any = sub.options || {};
  const qn = Number(opt.qn) || 64;
  const nameTemplate = String(opt.nameTemplate || "{{title}}");
  const nfo = !!opt.nfo;
  const maxItems = Number(opt.maxItems) || 0;
  const use = maxItems > 0 ? items.slice(0, maxItems) : items;
  const baseDir = subSaveDir();

  for (const it of use) {
    const bvid = it.bvid;
    if (!bvid) continue;
    const exists = biliVideoService.findByBvid(sub.id, bvid);
    if (exists && exists.status === "success") {
      skipped++;
      continue;
    }
    const vid = exists ? exists.id : Number(biliVideoService.add({ subId: sub.id, bvid, title: it.title || "" }));
    try {
      const r = await downloadSingleVideo(bvid, baseDir, { qn, nameTemplate, nfo });
      biliVideoService.updateStatus(vid, "success", r.path);
      downloaded++;
    } catch (e: any) {
      logger.error("订阅下载失败", bvid, e?.message);
      biliVideoService.updateStatus(vid, "failed");
      failed++;
    }
  }
  return { downloaded, skipped, failed };
}

/** 运行一个订阅：按类型拉列表 -> 下载。 */
export async function runSub(sub: BiliSubItem): Promise<{ downloaded: number; skipped: number; failed: number }> {
  const items = await listItemsByType(sub);
  return downloadItems(sub, items);
}

/** 兼容：仅 UP主投稿。 */
export async function runUpperSub(sub: BiliSubItem): Promise<{ downloaded: number; skipped: number; failed: number }> {
  return runSub(sub);
}

/** 定时循环：按间隔运行启用中的订阅（仅当有可用 B站 凭据时）。 */
export async function createBiliSubInterval(): Promise<void> {
  try {
    let hasCred = false;
    try {
      const c = await resolveCredential();
      hasCred = !!(c.sessdata || c.buvid3);
    } catch (e) {
      hasCred = false;
    }
    if (hasCred) {
      const subs = biliSubService.list({ enable: 1 } as any) as any[];
      for (const sub of subs) {
        try {
          const r = await runSub(sub as BiliSubItem);
          logger.info("biliSub 定时完成", sub.id, JSON.stringify(r));
          biliSubService.updateLastRunTime({ id: sub.id, lastRunTime: Date.now() });
        } catch (e: any) {
          logger.error("biliSub 定时失败", sub?.id, e?.message);
        }
      }
    }
  } catch (e: any) {
    logger.error("biliSub 定时循环错误", e?.message);
  } finally {
    const cfg: any = appConfig as any;
    const interval = Number(cfg?.data?.video?.subCheckInterval ?? 60) || 60;
    setTimeout(() => void createBiliSubInterval(), interval * 60 * 1000);
  }
}
