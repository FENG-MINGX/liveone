import type { BiliClient } from "./client.js";
import type { BiliVideoItem } from "./types.js";

/** UP主投稿视频（/x/space/wbi/arc/search，需 wbi，翻页）。 */
export async function listUpperVideos(client: BiliClient, mid: number | string): Promise<BiliVideoItem[]> {
  const out: BiliVideoItem[] = [];
  let pn = 1;
  for (;;) {
    const data: any = await client.getWbi("https://api.bilibili.com/x/space/wbi/arc/search", {
      mid,
      order: "pubdate",
      order_avoided: 1,
      platform: "web",
      web_location: 1550101,
      ps: 30,
      pn,
    });
    const vlist: any[] = data?.data?.list?.vlist || [];
    for (const v of vlist) {
      if (!v?.bvid) continue;
      out.push({
        bvid: v.bvid,
        title: v.title,
        cover: v.pic,
        pubtime: v.created,
        upperMid: mid,
        upperName: v.author,
      });
    }
    const total = Number(data?.data?.page?.count || 0);
    if (vlist.length === 0 || (total > 0 && pn * 30 >= total)) break;
    pn += 1;
    if (pn > 200) break;
  }
  return out;
}
