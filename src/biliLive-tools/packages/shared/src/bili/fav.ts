import type { BiliClient } from "./client.js";
import type { BiliVideoItem } from "./types.js";

export interface FavoriteInfo {
  id: number;
  title: string;
  mediaCount: number;
}

/** 收藏夹信息（/x/v3/fav/folder/info）。 */
export async function getFavoriteInfo(client: BiliClient, mediaId: string): Promise<FavoriteInfo> {
  const data: any = await client.get("https://api.bilibili.com/x/v3/fav/folder/info", {
    media_id: mediaId,
  });
  const d = data?.data || {};
  return { id: d.id, title: d.title, mediaCount: d.media_count };
}

/** 收藏夹内视频全量（/x/v3/fav/resource/list，翻页）。 */
export async function listFavoriteVideos(client: BiliClient, mediaId: string): Promise<BiliVideoItem[]> {
  const out: BiliVideoItem[] = [];
  let pn = 1;
  for (;;) {
    const data: any = await client.get("https://api.bilibili.com/x/v3/fav/resource/list", {
      media_id: mediaId,
      pn,
      ps: 20,
      order: "mtime",
      type: 0,
      tid: 0,
    });
    const medias: any[] = data?.data?.medias || [];
    for (const m of medias) {
      if (!m?.bvid) continue;
      out.push({
        bvid: m.bvid,
        title: m.title,
        cover: m.cover,
        pubtime: m.pubtime,
        upperMid: m.upper?.mid,
        upperName: m.upper?.name,
      });
    }
    if (!data?.data?.has_more || medias.length === 0) break;
    pn += 1;
    if (pn > 200) break;
  }
  return out;
}
