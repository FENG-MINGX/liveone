import { createHash } from "node:crypto";

/**
 * B站 WBI 签名需要的混淆表。
 * 算法与 bili-sync 的 `crates/bili_sync/src/bilibili/credential.rs` 的 MIXIN_KEY_ENC_TAB 完全一致。
 */
export const MIXIN_KEY_ENC_TAB: number[] = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38,
  41, 13, 37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36,
  20, 34, 44, 52,
];

/** 取 URL 的文件名（去掉扩展名），用于从 wbi_img 的 img_url/sub_url 提取 key。 */
export function filenameOfUrl(url: string): string {
  const clean = url.split("?")[0];
  const base = clean.substring(clean.lastIndexOf("/") + 1);
  const dot = base.lastIndexOf(".");
  return dot > 0 ? base.substring(0, dot) : base;
}

/** 由 img_key + sub_key 生成 mixin key（取前 32 位）。 */
export function getMixinKey(imgKey: string, subKey: string): string {
  const key = imgKey + subKey;
  return MIXIN_KEY_ENC_TAB.slice(0, 32)
    .map((i) => key[i] ?? "")
    .join("");
}

/** 直接由 wbi_img 的 img_url / sub_url 生成 mixin key。 */
export function getMixinKeyFromWbi(imgUrl: string, subUrl: string): string {
  return getMixinKey(filenameOfUrl(imgUrl), filenameOfUrl(subUrl));
}

export type WbiParams = Record<string, string | number>;

/**
 * 对查询参数做 WBI 签名，返回可直接拼到 URL 上的 query string（含 w_rid 与 wts）。
 * 与 bili-sync 的 sign_request 一致：加 wts → 按 key 排序 → urlencode(+ 替换为 %20) → md5(query+mixinKey)。
 */
export function encWbi(params: WbiParams, mixinKey: string, timestampSec?: number): string {
  const wts = (timestampSec ?? Math.floor(Date.now() / 1000)).toString();
  const all: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) all[k] = String(v);
  all["wts"] = wts;
  const query = Object.keys(all)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(all[k])}`)
    .join("&");
  const wRid = createHash("md5").update(query + mixinKey).digest("hex");
  return `${query}&w_rid=${wRid}`;
}
