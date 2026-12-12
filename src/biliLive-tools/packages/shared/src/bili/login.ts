import axios from "axios";

import { saveStoredCredential } from "./credential-store.js";

import type { StoredCredential } from "./credential-store.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const H = { "user-agent": UA, referer: "https://www.bilibili.com/" };

async function getBuvid3(): Promise<string> {
  try {
    const r = await axios.get("https://api.bilibili.com/x/frontend/finger/spi", { headers: H, timeout: 10000 });
    return r.data?.data?.b_3 || "";
  } catch (e) {
    return "";
  }
}

function parseFromCrossDomain(url: string): { sessdata: string; bili_jct: string; dedeuserid: string } {
  const q = (url || "").split("?")[1] || "";
  const params = new URLSearchParams(q);
  return {
    sessdata: decodeURIComponent(params.get("SESSDATA") || ""),
    bili_jct: params.get("bili_jct") || "",
    dedeuserid: params.get("DedeUserID") || "",
  };
}

/** 生成 B站 Web 登录二维码。 */
export async function generateBiliQrcode(): Promise<{ url: string; qrcode_key: string }> {
  const r = await axios.get("https://passport.bilibili.com/x/passport-login/web/qrcode/generate", {
    headers: H,
    timeout: 10000,
  });
  const d = r.data?.data || {};
  return { url: d.url, qrcode_key: d.qrcode_key };
}

/** 轮询扫码状态；成功则解析凭据并保存到自有存储。 */
export async function pollBiliQrcode(
  key: string,
): Promise<{ status: "success" | "pending" | "expired"; scanned?: boolean; credential?: StoredCredential }> {
  const r = await axios.get("https://passport.bilibili.com/x/passport-login/web/qrcode/poll", {
    params: { qrcode_key: key },
    headers: H,
    timeout: 10000,
  });
  const d = r.data?.data || {};
  const code = d.code;
  if (code === 0) {
    const p = parseFromCrossDomain(d.url || "");
    if (p.sessdata && p.bili_jct) {
      const buvid3 = await getBuvid3();
      const cred: StoredCredential = { ...p, buvid3 };
      saveStoredCredential(cred);
      return { status: "success", credential: cred };
    }
    return { status: "pending" };
  }
  if (code === 86090) return { status: "pending", scanned: true };
  if (code === 86038) return { status: "expired" };
  return { status: "pending", scanned: false };
}
