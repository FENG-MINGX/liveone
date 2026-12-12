import { z } from "zod";

import BaseModel from "./baseModel.js";

import type { Database } from "better-sqlite3";

const BiliVideoStatus = z.enum(["waiting", "downloading", "success", "failed", "skip"]);

const BaseBiliVideo = z.object({
  subId: z.number(),
  bvid: z.string(),
  title: z.string().default(""),
  status: BiliVideoStatus.default("waiting"),
  path: z.string().default(""),
  created_at: z.number().optional(),
  updated_at: z.number().optional(),
});

const BiliVideo = BaseBiliVideo.extend({ id: z.number() });

export type BiliVideoStatus = z.infer<typeof BiliVideoStatus>;
export type BaseBiliVideo = z.infer<typeof BaseBiliVideo>;
export type BiliVideo = z.infer<typeof BiliVideo>;

export default class BiliVideoModel extends BaseModel<BiliVideo> {
  constructor({ db }: { db: Database }) {
    super(db, "bili_video");
    this.createTable();
  }

  async createTable() {
    const sql = `
      CREATE TABLE IF NOT EXISTS ${this.tableName} (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subId INTEGER NOT NULL,
        bvid TEXT NOT NULL,
        title TEXT DEFAULT '',
        status TEXT DEFAULT 'waiting',
        path TEXT DEFAULT '',
        created_at INTEGER DEFAULT (strftime('%s','now')),
        updated_at INTEGER DEFAULT (strftime('%s','now')),
        UNIQUE(subId, bvid)
      ) STRICT;
    `;
    return super.createTable(sql);
  }

  add(data: { subId: number; bvid: string; title?: string; status?: BiliVideoStatus; path?: string }) {
    return this.insert({
      subId: data.subId,
      bvid: data.bvid,
      title: data.title ?? "",
      status: data.status ?? "waiting",
      path: data.path ?? "",
    });
  }

  findByBvid(subId: number, bvid: string) {
    return this.query({ subId, bvid });
  }

  updateStatus(id: number, status: BiliVideoStatus, path?: string) {
    const patch: Partial<BiliVideo> & { id: number } = { id, status };
    if (path !== undefined) patch.path = path;
    return this.update(patch);
  }

  deleteById(id: number) {
    return this.deleteBy("id", id);
  }
}
