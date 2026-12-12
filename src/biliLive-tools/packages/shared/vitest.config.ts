import path, { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export const __dirname = dirname(fileURLToPath(import.meta.url));
const globalSetupPath = path.resolve(__dirname, "./test-globals.js");
const setupFilesPath = path.resolve(__dirname, "./test/setup-mocks.ts");

export default defineConfig({
  test: {
    typecheck: {
      tsconfig: "tsconfig.vitest.json",
    },
    globalSetup: globalSetupPath,
    setupFiles: [setupFilesPath],
    globals: true,
    // 交叉编译/模拟环境（如 CI 里 QEMU 跑 arm64）较慢，放宽超时
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
