import type { BiliClient } from "./client.js";
import type { BiliVideoItem } from "./types.js";

/** 稍后再看（/x/v2/history/toview）。 */
export async function listWatchLater(client: BiliClient): Promise<BiliVideoItem[]> {
  const data: any = await client.get("https://api.bilibili.com/x/v2/history/toview", {});
  const arr: any[] = data?.data?.list || data?.data?.res || [];
  const out: BiliVideoItem[] = [];
  for (const v of arr) {
    if (!v?.bvid) continue;
    out.push({
      bvid: v.bvid,
      title: v.title,
      cover: v.pic,
      pubtime: v.pubtime,
      upperMid: v.owner?.mid,
      upperName: v.owner?.name,
    });
  }
  return out;
}
