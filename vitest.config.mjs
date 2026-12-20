import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

// 本仓此前没有 DOM 测试框架，UI 断言靠 Vite SSR 出 HTML；
// 现在统一到 vitest + jsdom + Testing Library：同一套 vite 编译管线，
// .jsx 直接 import，交互测试走真实 DOM 事件。
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, 'src'),
        },
    },
    test: {
        environment: 'jsdom',
        // 显式给 url：默认值会落到 opaque origin，window.localStorage 直接不存在
        environmentOptions: { jsdom: { url: 'http://localhost:5173/' } },
        globals: true,
        setupFiles: ['test/setup.mjs'],
        include: ['test/**/*.test.{mjs,jsx}'],
        restoreMocks: true,
        css: false,
        testTimeout: 20000,
    },
});
