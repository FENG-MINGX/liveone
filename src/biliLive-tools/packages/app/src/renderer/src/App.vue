<template>
  <n-config-provider
    :theme="themeStore.themeUI"
    :theme-overrides="themeOverrides"
    :locale="zhCN"
    :date-locale="dateZhCN"
  >
    <n-notification-provider>
      <n-message-provider>
        <n-dialog-provider>
          <router-view />
        </n-dialog-provider>
      </n-message-provider>
    </n-notification-provider>
  </n-config-provider>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";
import { dateZhCN, zhCN } from "naive-ui";
import { useThemeStore } from "@renderer/stores/theme";

const router = useRouter();

const isWeb = computed(() => window.isWeb);

if (isWeb.value) {
  if (!window.localStorage.getItem("api")) window.localStorage.setItem("api", "/live/api");
  let keyStorage = window.localStorage.getItem("key");
  if (!keyStorage) {
    const tk = window.localStorage.getItem("authToken");
    if (tk) {
      window.localStorage.setItem("key", tk);
      keyStorage = tk;
    }
  }
  const apiStorage = window.localStorage.getItem("api");
  if (apiStorage && keyStorage) {
    // do nothing
  } else {
    router.push({ name: "Login" });
  }
}

// 获取当前 Vue 实例
const instance = getCurrentInstance();
if (instance) {
  console.log(instance.appContext.app);
  // 提供当前实例给子组件
  provide("currentApp", instance.appContext.app);
}

const themeStore = useThemeStore();

// 统一视觉风格向 bili-sync（SvelteKit/Tailwind 简洁风）靠拢：主色蓝、圆角、系统字体栈
const themeOverrides = {
  common: {
    primaryColor: "#2563eb",
    primaryColorHover: "#3b82f6",
    primaryColorPressed: "#1d4ed8",
    primaryColorSuppl: "#2563eb",
    borderRadius: "0.625rem",
    borderRadiusSmall: "0.5rem",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", Roboto, Helvetica, Arial, sans-serif',
  },
};
</script>

<style lang="less"></style>
