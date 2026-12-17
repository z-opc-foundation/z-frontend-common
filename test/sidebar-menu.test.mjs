/**
 * SidebarMenu（§17 侧栏统一装配件）行为测试。
 *
 * 口径（2026-12-17 CEO「这种菜单是一个规范，写入 frontend 那个组件仓库，所有 repo 的 suit 都用这个组件」）：
 *   - 一件装齐 SidebarShell + MenuTree（灰底树壳 + 灰底菜单树）
 *   - notice 槽渲染在菜单树之前；footer 槽渲染在菜单树之后
 *   - 不传 notice/footer 时两者都不渲染
 *   - loading 时只出加载占位，不出菜单树
 *
 * 运行：npm test（= node --test test/）
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '..');

let vite;
let SidebarMenu;

test.before(async () => {
    vite = await createServer({
        root: REPO_ROOT,
        logLevel: 'error',
        server: { middlewareMode: true },
        appType: 'custom',
    });
    const mod = await vite.ssrLoadModule('/src/components/ui/SidebarMenu.jsx');
    SidebarMenu = mod.default;
});

test.after(async () => {
    await vite?.close();
});

const GROUPS = [
    { key: 'g1', title: '素材管理', items: [{ key: 'a', label: '培训视频' }] },
];

test('一件装齐：外壳 zfc-sbs + 树 zfc-mt，宽度/折叠键透传', () => {
    const html = renderToStaticMarkup(
        createElement(SidebarMenu, { width: 220, storageKey: 'ft_x_sidebar_collapsed', groups: GROUPS })
    );
    assert.match(html, /class="zfc-sbs"/);
    assert.match(html, /width:220/);
    assert.match(html, /class="zfc-mt"/);
    assert.match(html, /素材管理/);
    assert.match(html, /培训视频/);
});

test('notice 在树之前、footer 在树之后', () => {
    const html = renderToStaticMarkup(
        createElement(SidebarMenu, {
            groups: GROUPS,
            notice: createElement('div', { 'data-k': 'notice' }, '权限校验失败'),
            footer: createElement('div', { 'data-k': 'footer' }, '账号卡'),
        })
    );
    const iNotice = html.indexOf('data-k="notice"');
    const iTree = html.indexOf('class="zfc-mt"');
    const iFooter = html.indexOf('data-k="footer"');
    assert.ok(iNotice >= 0 && iTree >= 0 && iFooter >= 0, '三个槽都要渲染');
    assert.ok(iNotice < iTree, 'notice 必须在菜单树之前');
    assert.ok(iTree < iFooter, 'footer 必须在菜单树之后');
});

test('不传 notice/footer 时两者都不渲染', () => {
    const html = renderToStaticMarkup(createElement(SidebarMenu, { groups: GROUPS }));
    assert.ok(!/notice/.test(html));
    assert.ok(!/footer/.test(html));
});

test('loading 时出加载占位，不出菜单树', () => {
    const html = renderToStaticMarkup(createElement(SidebarMenu, { groups: GROUPS, loading: true }));
    assert.match(html, /role="status" aria-label="正在加载菜单"/);
    assert.ok(!/class="zfc-mt"/.test(html), 'loading 时不渲染菜单树');
});

test('topItems + groups 均可透传（生活面顶项 + 分组）', () => {
    const html = renderToStaticMarkup(
        createElement(SidebarMenu, {
            topItems: [{ key: 'learning', label: '学习专栏' }],
            groups: GROUPS,
            defaultCollapsed: false,
        })
    );
    assert.match(html, /学习专栏/);
    assert.match(html, /素材管理/);
});
