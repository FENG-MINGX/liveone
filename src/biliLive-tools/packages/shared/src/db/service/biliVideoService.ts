import type BiliVideoModel from "../model/biliVideo.js";
import type { BiliVideo, BiliVideoStatus } from "../model/biliVideo.js";

export default class BiliVideoService {
  private biliVideoModel: BiliVideoModel;

  constructor({ biliVideoModel }: { biliVideoModel: BiliVideoModel }) {
    this.biliVideoModel = biliVideoModel;
  }

  add(data: { subId: number; bvid: string; title?: string; status?: BiliVideoStatus; path?: string }) {
    return this.biliVideoModel.add(data);
  }

  list(options: Partial<BiliVideo> = {}) {
    return this.biliVideoModel.list(options);
  }

  findByBvid(subId: number, bvid: string) {
    return this.biliVideoModel.findByBvid(subId, bvid);
  }

  updateStatus(id: number, status: BiliVideoStatus, path?: string) {
    return this.biliVideoModel.updateStatus(id, status, path);
  }

  delete(id: number) {
    return this.biliVideoModel.deleteById(id);
  }
}
