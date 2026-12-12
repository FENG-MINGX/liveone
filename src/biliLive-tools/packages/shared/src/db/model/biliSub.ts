import { z } from "zod";

import BaseModel from "./baseModel.js";

import type { Database } from "better-sqlite3";

const BiliSubType = z.enum(["favorite", "collection", "upper", "watchlater"]);

const BaseBiliSub = z.object({
  name: z.string(),
  type: BiliSubType,
  subKey: z.string(),
  meta: z.string().default("{}"),
  options: z.string().default("{}"),
  enable: z.union([z.literal(0), z.literal(1)]).default(1),
  lastRunTime: z.number().default(0),
});

const BiliSub = BaseBiliSub.extend({
  id: z.number(),
  created_at: z.number().optional(),
});

export type BiliSubType = z.infer<typeof BiliSubType>;
export type BaseBiliSub = z.infer<typeof BaseBiliSub>;
export type BiliSub = z.infer<typeof BiliSub>;

export interface BiliSubItem extends Omit<BiliSub, "options" | "meta" | "enable"> {
  options: Record<string, unknown>;
  meta: Record<string, unknown>;
  enable: boolean;
}

export interface AddBiliSub {
  name: string;
  type: BiliSubType;
  subKey: string;
  meta?: Record<string, unknown>;
  options?: Record<string, unknown>;
  enable?: boolean;
}

export interface UpdateBiliSub {
  id: number;
  name: string;
  enable: boolean;
  options: Record<string, unknown>;
  meta?: Record<string, unknown>;
}

const b2n = (b: boolean) => (b ? 1 : 0);

export default class BiliSubModel extends BaseModel<BiliSub> {
  constructor({ db }: { db: Database }) {
    super(db, "bili_sub");
    this.createTable();
  }

  async createTable() {
    const sql = `
      CREATE TABLE IF NOT EXISTS ${this.tableName} (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        subKey TEXT NOT NULL,
        meta TEXT DEFAULT '{}',
        options TEXT DEFAULT '{}',
        enable INTEGER DEFAULT 1,
        lastRunTime INTEGER DEFAULT 0,
        created_at INTEGER DEFAULT (strftime('%s','now'))
      ) STRICT;
    `;
    return super.createTable(sql);
  }

  add(data: AddBiliSub) {
    return this.insert({
      name: data.name,
      type: data.type,
      subKey: data.subKey,
      meta: JSON.stringify(data.meta ?? {}),
      options: JSON.stringify(data.options ?? {}),
      enable: b2n(data.enable ?? true),
      lastRunTime: 0,
    });
  }

  updateBiliSub(data: UpdateBiliSub) {
    const patch: Partial<BiliSub> & { id: number } = {
      id: data.id,
      name: data.name,
      enable: b2n(data.enable),
      options: JSON.stringify(data.options),
    };
    if (data.meta !== undefined) patch.meta = JSON.stringify(data.meta);
    return this.update(patch);
  }

  updateLastRunTime(data: { id: number; lastRunTime: number }) {
    return this.update(data);
  }

  deleteById(id: number) {
    return this.deleteBy("id", id);
  }
}
