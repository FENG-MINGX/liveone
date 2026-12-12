import type BiliSubModel from "../model/biliSub.js";
import type {
  BiliSub,
  BiliSubItem,
  AddBiliSub,
  UpdateBiliSub,
} from "../model/biliSub.js";

export default class BiliSubService {
  private biliSubModel: BiliSubModel;

  constructor({ biliSubModel }: { biliSubModel: BiliSubModel }) {
    this.biliSubModel = biliSubModel;
  }

  add(data: AddBiliSub) {
    return this.biliSubModel.add(data);
  }

  list(options: Partial<BiliSub> = {}): BiliSubItem[] {
    return this.biliSubModel.list(options).map((item) => ({
      ...item,
      enable: !!item.enable,
      meta: JSON.parse(item.meta),
      options: JSON.parse(item.options),
    }));
  }

  query(options: Partial<BiliSub>): BiliSubItem | null {
    const item = this.biliSubModel.query(options);
    if (!item) return null;
    return {
      ...item,
      enable: !!item.enable,
      meta: JSON.parse(item.meta),
      options: JSON.parse(item.options),
    };
  }

  update(data: UpdateBiliSub) {
    return this.biliSubModel.updateBiliSub(data);
  }

  updateLastRunTime(data: { id: number; lastRunTime: number }) {
    return this.biliSubModel.updateLastRunTime(data);
  }

  delete(id: number) {
    return this.biliSubModel.deleteById(id);
  }
}
