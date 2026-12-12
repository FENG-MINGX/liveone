export interface BiliCredential {
  sessdata: string;
  bili_jct: string;
  buvid3: string;
  dedeuserid: string;
  ac_time_value?: string;
}

export interface BiliPage {
  cid: number;
  page: number;
  part: string;
  duration: number;
}

export interface BiliVideoItem {
  bvid: string;
  title: string;
  cover?: string;
  pubtime?: number;
  upperMid?: number | string;
  upperName?: string;
  pages?: BiliPage[];
}

export interface BiliListPage<T> {
  items: T[];
  hasMore: boolean;
  total?: number;
}
