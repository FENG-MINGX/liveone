<template>
  <div style="height: 100vh">
    <SettingDialog v-model="show" />
  </div>
</template>

<script setup lang="ts">
// 把原本的"设置弹窗"包成一个可路由直达的独立页，供统一外壳侧边栏直接打开
import { ref } from "vue";
import SettingDialog from "./index.vue";

const show = ref(true);
</script>
