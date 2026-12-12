import type { BiliClient } from "./client.js";
import type { BiliVideoItem } from "./types.js";

/** 合集(season) 内视频（/x/polymer/web-space/seasons_archives_list，翻页）。 */
export async function listSeasonVideos(
  client: BiliClient,
  mid: number | string,
  seasonId: number | string,
): Promise<BiliVideoItem[]> {
  const out: BiliVideoItem[] = [];
  let pn = 1;
  for (;;) {
    const data: any = await client.get("https://api.bilibili.com/x/polymer/web-space/seasons_archives_list", {
      mid,
      season_id: seasonId,
      sort_reverse: 1,
      page_size: 30,
      page_num: pn,
    });
    const arr: any[] = data?.data?.archives || data?.data?.items || [];
    for (const v of arr) {
      if (!v?.bvid) continue;
      out.push({
        bvid: v.bvid,
        title: v.title,
        cover: v.pic,
        pubtime: v.pubdate,
        upperMid: mid,
        upperName: v.author,
      });
    }
    const total = Number(data?.data?.page?.total || 0);
    if (arr.length === 0 || (total > 0 && pn * 30 >= total)) break;
    pn += 1;
    if (pn > 200) break;
  }
  return out;
}
