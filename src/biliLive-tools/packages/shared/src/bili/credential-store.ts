import fs from "fs-extra";
import Database from "better-sqlite3";

const FILE = "/app/data/bili_credential.json";

export interface StoredCredential {
  sessdata: string;
  bili_jct: string;
  buvid3: string;
  dedeuserid: string;
}

export function saveStoredCredential(c: StoredCredential): void {
  try {
    fs.ensureDirSync("/app/data");
    fs.writeFileSync(FILE, JSON.stringify(c), "utf8");
  } catch (e) {
    /* ignore */
  }
}

/** 一次性从 bili-sync 已登录凭据迁移到自有存储（P3 去 bili-sync 用）。 */
function migrateFromBiliSync(): StoredCredential | null {
  try {
    const p = "/app/.config/bili-sync/data.sqlite";
    if (!fs.existsSync(p)) return null;
    const db = new Database(p, { readonly: true });
    const row: any = db.prepare("select data from config where id=1").get();
    db.close();
    if (!row) return null;
    const c = JSON.parse(row.data)?.credential || {};
    if (c.sessdata && c.bili_jct) {
      return { sessdata: c.sessdata, bili_jct: c.bili_jct, buvid3: c.buvid3 || "", dedeuserid: c.dedeuserid || "" };
    }
  } catch (e) {
    /* ignore */
  }
  return null;
}

export function getStoredCredential(): StoredCredential | null {
  try {
    if (fs.existsSync(FILE)) {
      const j = JSON.parse(fs.readFileSync(FILE, "utf8"));
      if (j?.sessdata) return j as StoredCredential;
    }
  } catch (e) {
    /* ignore */
  }
  const m = migrateFromBiliSync();
  if (m) {
    saveStoredCredential(m);
    return m;
  }
  return null;
}
