import axios, { AxiosInstance } from "axios";

import { encWbi, getMixinKeyFromWbi, WbiParams } from "./wbi.js";

import type { BiliCredential } from "./types.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

type QueryParams = Record<string, string | number>;

/**
 * B站 API 客户端：封装 UA/Referer、用户 cookie、WBI 签名。
 * 带用户 credential（含 buvid3/SESSDATA）时才能稳定通过 B站风控。
 */
export class BiliClient {
  private http: AxiosInstance;
  private mixinKey: string | null = null;

  constructor(private readonly credential: BiliCredential) {
    this.http = axios.create({
      timeout: 15000,
      headers: {
        "User-Agent": UA,
        Referer: "https://www.bilibili.com/",
        Origin: "https://www.bilibili.com",
      },
    });
  }

  private cookieHeader(): string {
    const c = this.credential;
    const parts: string[] = [];
    if (c.buvid3) parts.push(`buvid3=${c.buvid3}`);
    if (c.sessdata) parts.push(`SESSDATA=${c.sessdata}`);
    if (c.bili_jct) parts.push(`bili_jct=${c.bili_jct}`);
    if (c.dedeuserid) parts.push(`DedeUserID=${c.dedeuserid}`);
    return parts.join("; ");
  }

  private assertOk(data: unknown, url: string): any {
    const d = data as { code?: number; message?: string };
    if (d && typeof d.code === "number" && d.code !== 0) {
      throw new Error(`B站接口错误 code=${d.code} msg=${d.message || ""} (${url})`);
    }
    return data;
  }

  /** 获取并缓存 wbi mixin key（来自 nav.wbi_img）。 */
  async ensureMixinKey(): Promise<string> {
    if (this.mixinKey) return this.mixinKey;
    const nav: any = await this.getRaw("https://api.bilibili.com/x/web-interface/nav", {});
    const wi = nav?.data?.wbi_img;
    if (!wi?.img_url || !wi?.sub_url) {
      throw new Error("无法获取 wbi_img：可能未登录或触发风控");
    }
    this.mixinKey = getMixinKeyFromWbi(wi.img_url, wi.sub_url);
    return this.mixinKey;
  }

  private async getRaw(url: string, params: QueryParams): Promise<any> {
    const res = await this.http.get(url, { params, headers: { cookie: this.cookieHeader() } });
    return res.data;
  }

  /** 普通 GET（无需 wbi）。 */
  async get(url: string, params: QueryParams = {}): Promise<any> {
    const data = await this.getRaw(url, params);
    return this.assertOk(data, url);
  }

  /** 需要 WBI 签名的 GET：自动 wts+w_rid。 */
  async getWbi(url: string, params: QueryParams = {}): Promise<any> {
    const mk = await this.ensureMixinKey();
    const query = encWbi(params as WbiParams, mk);
    const sep = url.includes("?") ? "&" : "?";
    const res = await this.http.get(`${url}${sep}${query}`, { headers: { cookie: this.cookieHeader() } });
    return this.assertOk(res.data, url);
  }
}
