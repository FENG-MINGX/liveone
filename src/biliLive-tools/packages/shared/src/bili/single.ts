import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";

import axios from "axios";
import fs from "fs-extra";

import { getStoredCredential } from "./credential-store.js";
import { appConfig } from "../config.js";
import biliApi from "../task/bili.js";
import { getBinPath } from "../task/video.js";

import { BiliClient } from "./client.js";

import type { BiliCredential } from "./types.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

function safeName(s: string): string {
  return (s || "video").replace(/[\\/:*?"<>|]/g, "_").slice(0, 120);
}

function renderName(tpl: string, ctx: Record<string, string | number>): string {
  return tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, k) => String(ctx[k] ?? ""));
}

function parseCookieToCredential(cookie: string): BiliCredential {
  const get = (k: string): string => {
    const m = cookie.match(new RegExp(`(?:^|;\\s*)${k}=([^;]*)`));
    return m ? decodeURIComponent(m[1]) : "";
  };
  return {
    sessdata: get("SESSDATA"),
    bili_jct: get("bili_jct"),
    buvid3: get("buvid3"),
    dedeuserid: get("DedeUserID"),
    ac_time_value: get("ac_time_value"),
  };
}

/** 凭据来源优先级：biliLive 已登录用户 → bili-sync 已登录凭据 → 匿名 buvid3。 */
export async function resolveCredential(): Promise<BiliCredential> {
  try {
    const cfg: any = appConfig as any;
    const mid = cfg?.get ? cfg.get("uid") : cfg?.data?.uid;
    if (mid) {
      const u = (biliApi as any).readUser(mid);
      if (u?.cookie) {
        const cred = parseCookieToCredential(u.cookie);
        if (cred.sessdata) return cred;
      }
    }
  } catch (e) {
    /* ignore */
  }
  const stored = getStoredCredential();
  if (stored) return stored;
  try {
    const r = await axios.get("https://api.bilibili.com/x/frontend/finger/spi", {
      headers: { "user-agent": UA },
      timeout: 10000,
    });
    const b3 = r.data?.data?.b_3;
    if (b3) return { sessdata: "", bili_jct: "", buvid3: b3, dedeuserid: "" };
  } catch (e) {
    /* ignore */
  }
  return { sessdata: "", bili_jct: "", buvid3: "", dedeuserid: "" };
}

export function extractBvid(input: string): string {
  const m = input.match(/BV[0-9A-Za-z]{10}/);
  if (!m) throw new Error("未识别到 BV 号");
  return m[0];
}

async function downloadTo(url: string, fp: string): Promise<void> {
  const resp = await axios.get(url, {
    responseType: "stream",
    timeout: 120000,
    headers: { "user-agent": UA, Referer: "https://www.bilibili.com/" },
  });
  await new Promise<void>((resolve, reject) => {
    const w = fs.createWriteStream(fp);
    resp.data.pipe(w);
    w.on("finish", () => resolve());
    w.on("error", (e: any) => reject(e));
  });
}

function ffmpegMerge(video: string, audio: string, out: string): Promise<void> {
  const { ffmpegPath } = getBinPath();
  return new Promise<void>((resolve, reject) => {
    const proc = spawn(ffmpegPath, ["-y", "-i", video, "-i", audio, "-c", "copy", out]);
    let err = "";
    proc.stderr.on("data", (d) => (err += String(d)));
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg 退出码 ${code}: ${err.slice(-300)}`));
    });
  });
}

const urlOf = (s: any): string => s?.baseUrl || s?.base_url || "";

function pickVideoDash(dash: any, maxQn: number): any {
  const videos: any[] = (dash?.video || []).slice();
  if (!videos.length) return null;
  const avail = videos.filter((v) => !maxQn || (v.id ?? 0) <= maxQn);
  const pool = avail.length ? avail : videos;
  const avc = pool.filter((v) => (v.codecid ?? 7) === 7);
  const use = avc.length ? avc : pool;
  use.sort((a, b) => (b.bandwidth ?? 0) - (a.bandwidth ?? 0));
  return use[0];
}

function pickAudioDash(dash: any): any {
  const audios: any[] = (dash?.audio || []).slice();
  if (!audios.length) return null;
  audios.sort((a, b) => (b.bandwidth ?? 0) - (a.bandwidth ?? 0));
  return audios[0];
}

function buildNfo(detail: any, title: string, bvid: string): string {
  const esc = (x: any) =>
    String(x ?? "").replace(/[&<>]/g, (c) => (c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;"));
  const aired = detail?.pubdate ? new Date(detail.pubdate * 1000).toISOString().slice(0, 10) : "";
  const runtime = Math.round(Number(detail?.duration || 0) / 60);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<episodedetails>\n  <title>${esc(title)}</title>\n  <uniqueid type="bilibili">${esc(bvid)}</uniqueid>\n  <plot>${esc(detail?.desc || "")}</plot>\n  <aired>${esc(aired)}</aired>\n  <runtime>${esc(runtime)}</runtime>\n</episodedetails>\n`;
}

export interface DownloadOpts {
  qn?: number;
  nameTemplate?: string;
  nfo?: boolean;
}

/** 下载单个视频（DASH 音视频分离 + ffmpeg 合并；无 dash 回退 durl；支持命名模板/NFO）。 */
export async function downloadSingleVideo(
  bvid: string,
  outDir: string,
  opts: DownloadOpts = {},
): Promise<{ path: string; bytes: number; title: string; pages: number; mode: string }> {
  const credential = await resolveCredential();
  const client = new BiliClient(credential);
  const qn = Number(opts.qn) || 64;
  const tpl = String(opts.nameTemplate || "{{title}}");
  const view: any = await client.getWbi("https://api.bilibili.com/x/web-interface/wbi/view", { bvid });
  const d = view?.data;
  if (!d) throw new Error("获取视频信息失败");
  const title: string = d.title || bvid;
  const pages: any[] = d.pages || [];
  await fs.ensureDir(outDir);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "bili-"));
  let lastPath = "";
  let lastBytes = 0;
  let mode = "dash";
  try {
    for (const p of pages) {
      const pu: any = await client.getWbi("https://api.bilibili.com/x/player/wbi/playurl", {
        bvid,
        cid: p.cid,
        qn,
        fnval: 4048,
        fourk: 1,
      });
      const data = pu?.data || {};
      const ctx: Record<string, string | number> = {
        title,
        bvid,
        pubtime: d.pubdate || 0,
        page: p.page,
        part: p.part || "",
      };
      let base = safeName(renderName(tpl, ctx)) || safeName(title);
      const suffix = pages.length > 1 ? `_P${p.page}` : "";
      const fp = path.join(outDir, `${base}${suffix}.mp4`);
      const dash = data.dash;
      if (dash && dash.video?.length) {
        const vs = pickVideoDash(dash, qn);
        const as = pickAudioDash(dash);
        const vFile = path.join(tmp, `v_${p.cid}.m4s`);
        await downloadTo(urlOf(vs), vFile);
        if (as && urlOf(as)) {
          const aFile = path.join(tmp, `a_${p.cid}.m4s`);
          await downloadTo(urlOf(as), aFile);
          await ffmpegMerge(vFile, aFile, fp);
        } else {
          await fs.move(vFile, fp, { overwrite: true });
        }
        mode = "dash+ffmpeg";
      } else {
        const durl = data.durl?.[0]?.url;
        if (!durl) throw new Error("无可用播放地址");
        await downloadTo(durl, fp);
        mode = "durl";
      }
      const st = await fs.stat(fp);
      lastPath = fp;
      lastBytes = st.size;
    }
    if (opts.nfo) {
      try {
        await fs.writeFile(path.join(outDir, `${safeName(title)}.nfo`), buildNfo(d, title, bvid));
      } catch (e) {
        /* ignore */
      }
    }
  } finally {
    await fs.remove(tmp).catch(() => {});
  }
  return { path: lastPath, bytes: lastBytes, title, pages: pages.length, mode };
}
