import Router from "@koa/router";

import { biliSubService, biliVideoService } from "@biliLive-tools/shared/db/index.js";
import { parseSubscriptionUrl, runSub, subSaveDir } from "@biliLive-tools/shared/video/biliSubRunner.js";
import { downloadSingleVideo, extractBvid } from "@biliLive-tools/shared/bili/single.js";
import { generateBiliQrcode, pollBiliQrcode } from "@biliLive-tools/shared/bili/login.js";

const router = new Router({ prefix: "/bili-sub" });
const runningSubs = new Set<number>();

router.post("/parse", async (ctx) => {
  const { url } = ctx.request.body;
  if (!url) throw new Error("url is required");
  ctx.body = parseSubscriptionUrl(url);
});

router.post("/add", async (ctx) => {
  const data = ctx.request.body;
  if (!data.url) throw new Error("url is required");
  const p = parseSubscriptionUrl(data.url);
  const id = biliSubService.add({
    name: data.name || p.name || p.subKey,
    type: p.type,
    subKey: p.subKey,
    meta: p.meta,
    options: data.options || {},
  });
  ctx.body = { id };
});

router.get("/list", async (ctx) => {
  ctx.body = biliSubService.list();
});

router.post("/remove", async (ctx) => {
  const { id } = ctx.request.body;
  if (!id) throw new Error("id is required");
  biliSubService.delete(Number(id));
  ctx.body = { ok: true };
});

router.post("/update", async (ctx) => {
  const d = ctx.request.body;
  if (!d.id) throw new Error("id is required");
  biliSubService.update({
    id: Number(d.id),
    name: d.name,
    enable: d.enable !== false,
    options: d.options || {},
  });
  ctx.body = { ok: true };
});

router.post("/run", async (ctx) => {
  const { id } = ctx.request.body;
  if (!id) throw new Error("id is required");
  const sub = biliSubService.query({ id: Number(id) });
  if (!sub) throw new Error("订阅不存在");
  if (runningSubs.has(sub.id)) {
    ctx.body = { started: false, already: true };
    return;
  }
  runningSubs.add(sub.id);
  void (async () => {
    try {
      await runSub(sub);
      biliSubService.updateLastRunTime({ id: sub.id, lastRunTime: Date.now() });
    } catch (e: any) {
      console.error("bili-sub run error", sub.id, e?.message);
    } finally {
      runningSubs.delete(sub.id);
    }
  })();
  ctx.body = { started: true };
});

router.get("/videos", async (ctx) => {
  const subId = Number(ctx.query.subId || 0);
  ctx.body = biliVideoService.list(subId ? { subId } : {});
});

router.post("/download-single", async (ctx) => {
  const { url } = ctx.request.body;
  if (!url) throw new Error("url is required");
  const bvid = extractBvid(url);
  const r = await downloadSingleVideo(bvid, subSaveDir());
  ctx.body = r;
});

router.post("/login/qrcode/generate", async (ctx) => {
  ctx.body = await generateBiliQrcode();
});

router.get("/login/qrcode/poll", async (ctx) => {
  const key = ctx.query.qrcode_key;
  if (!key) throw new Error("qrcode_key is required");
  ctx.body = await pollBiliQrcode(String(key));
});

export default router;
