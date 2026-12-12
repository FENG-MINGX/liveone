import { createRouter, createWebHashHistory } from "vue-router";

const appTitle = "biliLive-tools";

const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    } else {
      return { top: 0 };
    }
  },
  routes: [
    {
      path: "/login",
      name: "Login",
      component: () => import("../pages/Login/index.vue"),
      meta: { title: "登录" },
    },
    {
      path: "/",
      name: "Main",
      component: () => import("../pages/Main/index.vue"),
      redirect: "/home",
      children: [
        {
          path: "/home",
          name: "Home",
          component: () => import("../pages/Home/index.vue"),
          meta: {
            title: "压制",
          },
        },
        {
          path: "/dashboard",
          name: "Dashboard",
          component: () => import("../pages/Dashboard/index.vue"),
          meta: {
            title: "数据看板",
          },
        },
        {
          path: "/convert2mp4",
          name: "Convert2Mp4",
          component: () => import("../pages/Tools/pages/Burn/index.vue"),
          meta: {
            title: "转码",
          },
        },
        {
          path: "/videoMerge",
          name: "VideoMerge",
          component: () => import("../pages/Tools/pages/VideoMerge.vue"),
          meta: {
            title: "视频合并",
          },
        },
        {
          path: "/flvRepair",
          name: "FlvRepair",
          component: () => import("../pages/Tools/pages/FlvRepair.vue"),
          meta: {
            title: "视频修复",
          },
        },
        {
          path: "/recorder",
          name: "recorder",
          component: () => import("../pages/Tools/pages/Recorder/Index.vue"),
          meta: {
            title: "直播录制",
          },
        },
        {
          path: "/queue",
          name: "Queue",
          component: () => import("../pages/Queue/index.vue"),
          meta: {
            title: "任务队列",
          },
        },
        {
          path: "/user",
          name: "User",
          component: () => import("../pages/User/index.vue"),
          meta: {
            title: "用户",
          },
        },
        {
          path: "/setting",
          name: "setting",
          component: () => import("../pages/setting/StandaloneIndex.vue"),
          meta: {
            title: "设置",
          },
        },
        {
          path: "/liveHistory",
          name: "LiveHistory",
          component: () => import("../pages/LiveHistory/index.vue"),
          meta: { keepAlive: false, title: "直播记录" },
        },
        {
          path: "/streamerDetail",
          name: "streamerDetail",
          component: () => import("../pages/streamerDetail/index.vue"),
          meta: { keepAlive: false, title: "主播详情" },
        },
        {
          path: "/monitorRoom",
          name: "MonitorRoom",
          component: () => import("../pages/MonitorRoom/Index.vue"),
          meta: { keepAlive: false, title: "监控室" },
        },
      ],
    },
  ],
});

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title}` : appTitle;
});

export default router;
