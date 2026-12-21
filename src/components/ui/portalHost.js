/**
 * portalHost —— 浮层宿主解析（lead 008 §26.4）。
 *
 * 组件包一切 Modal / Drawer / Toast / message 浮层统一渲染进「组件根」，
 * 禁止 portal 到 document.body：scoped CSS（embed 形态）下 body 浮层拿不到
 * 组件样式 = 弹窗不可见（z-cognition 新建知识库弹窗 2026-12-21 实测事故）。
 *
 * 解析顺序：from 元素就近找 [data-zfc-portal-root] → 全局 .zopc-embed-root
 * （embed 无壳形态）→ document.body 兜底。
 */
export function portalHost(from) {
    try {
        if (from && typeof from.closest === 'function') {
            const root = from.closest('[data-zfc-portal-root]')
            if (root) return root
        }
        const embed = document.querySelector('.zopc-embed-root')
        if (embed) return embed
    } catch (e) {
        // 非浏览器环境（SSR/测试）直接回落 body
    }
    return document.body
}
