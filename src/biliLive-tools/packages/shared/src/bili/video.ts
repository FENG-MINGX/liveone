import type { BiliClient } from "./client.js";
import type { BiliPage } from "./types.js";

/** 视频详情（/x/web-interface/wbi/view，需 wbi）。 */
export async function getViewInfo(client: BiliClient, bvid: string): Promise<any> {
  const data: any = await client.getWbi("https://api.bilibili.com/x/web-interface/wbi/view", { bvid });
  return data?.data;
}

/** 视频分P（/x/player/pagelist）。 */
export async function getPages(client: BiliClient, bvid: string): Promise<BiliPage[]> {
  const data: any = await client.get("https://api.bilibili.com/x/player/pagelist", { bvid });
  return (data?.data || []) as BiliPage[];
}

/** 播放地址（/x/player/wbi/playurl，需 wbi）。 */
export async function getPlayUrl(
  client: BiliClient,
  bvid: string,
  cid: number,
  qn = 127,
): Promise<any> {
  const data: any = await client.getWbi("https://api.bilibili.com/x/player/wbi/playurl", {
    bvid,
    cid,
    qn,
    fnval: 4048,
    fourk: 1,
  });
  return data?.data;
}
