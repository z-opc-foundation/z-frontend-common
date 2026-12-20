/**
 * AppLayout（lead 008 §1/§11/§12/§15/§16 应用壳，40 个 suit 的唯一外壳）行为测试。
 *
 * 此前经 Vite SSR 出 HTML 断言结构；vitest + jsdom 后补上真交互：
 *   - 菜单点击真走路由跳转（basename 拼接在 layout-basename.test.jsx 里钉）
 *   - 修饰键点击（ctrl/中键）不拦截，交给浏览器原行为
 *   - 空菜单时的登录按钮、用户菜单的退出登录清 token/userInfo
 *
 * 运行：npm test（= vitest run）
 */
import { test, beforeEach, vi, expect } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import AppLayout from '../src/components/Layout/index.jsx';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LAYOUT_SRC = path.join(REPO_ROOT, 'src', 'components', 'Layout', 'index.jsx');
const readSrc = () => fs.readFileSync(LAYOUT_SRC, 'utf8');

beforeEach(() => {
    localStorage.clear();
});

function LocationProbe() {
    return <span data-testid="loc">{useLocation().pathname}</span>;
}

const renderLayout = (props, pathname = '/catalog/items/42') => render(
    <MemoryRouter initialEntries={[pathname]}>
        <Routes>
            <Route element={<><LocationProbe /><AppLayout {...props} /></>}>
                <Route path="*" element={<article>详情内容</article>} />
            </Route>
        </Routes>
    </MemoryRouter>
);

test('应用壳复用认知菜单并保留分组与详情选中态', () => {
    const { container } = renderLayout({
        appTitle: '资源管理', appShort: 'CAT',
        menuItems: [{ key: 'assets', type: 'group', label: '资源', children: [
            { key: '/catalog', label: '全部资源' },
            { key: '/catalog/items', label: '资源条目' },
        ] }],
    });
    expect(container.querySelector('.zfc-sbs')).toBeInTheDocument();
    expect(container.querySelector('nav.zfc-mt')).toBeInTheDocument();
    // 不再是 antd Layout/Menu
    expect(container.innerHTML).not.toMatch(/ant-layout-sider|ant-menu-dark/);
    expect(container.textContent).toContain('资源条目');
    // 最长匹配：/catalog/items 命中，/catalog 不命中
    const active = container.querySelector('a.is-active[href="/catalog/items"]');
    expect(active).toBeInTheDocument();
    expect(container.querySelector('a.is-active[href="/catalog"]')).toBeNull();
    // 主区直接铺 Outlet，页内无额外内距（jsdom 会把 0 规范化成 0px）
    const main = container.querySelector('main.zfc-app-main');
    expect(main.textContent).toContain('详情内容');
    expect(main.getAttribute('style')).toMatch(/padding:\s*0(px)? 24px/);
    expect(main.getAttribute('style')).not.toMatch(/padding:\s*24px/);
});

test('路径命中按段匹配，不误选同名前缀', () => {
    const { container } = renderLayout({ menuItems: [{ key: '/catalog/item', label: '单项' }] });
    expect(container.querySelector('.zfc-mt-item.is-active')).toBeNull();
});

test('品牌、用户菜单和额外操作均保留且用户入口可键盘访问', () => {
    const { container } = renderLayout({
        appTitle: '资源管理', appVersion: '2.0',
        appUser: { name: '测试用户', role: '管理员' },
        appIcon: { icon: <img src="/icon.png" alt="产品图标" />, color: '#0052d9' },
        headerExtra: <button type="button">刷新数据</button>,
    });
    expect(container.textContent).toContain('资源管理');
    expect(screen.getByRole('button', { name: '用户菜单' })).toBeInTheDocument();
    expect(screen.getByText('刷新数据')).toBeInTheDocument();
    expect(container.querySelector('img[src="/icon.png"]')).toBeInTheDocument();
});

test('菜单加载态和空菜单都不隐藏主区；空菜单回落登录按钮', () => {
    const { container, unmount } = renderLayout({ loading: true });
    expect(screen.getByRole('status')).toHaveAttribute('aria-label', '正在加载菜单');
    expect(container.textContent).toContain('详情内容');
    unmount();

    const empty = renderLayout({ menuItems: [] });
    expect(empty.container.textContent).toContain('详情内容');
    expect(screen.getByRole('button', { name: /登录/ })).toBeInTheDocument();
});

test('交互：点击菜单项真走路由跳转到逻辑路径', async () => {
    const user = userEvent.setup();
    const { container } = renderLayout({
        menuItems: [{ key: '/z-script/console', label: 'Console' }],
    }, '/z-script/home');
    await user.click(within(container).getByText('Console'));
    expect(container.querySelector('[data-testid="loc"]').textContent).toBe('/z-script/console');
});

test('交互：显式 href 的 query/hash 保留为逻辑跳转目标', async () => {
    const user = userEvent.setup();
    const { container } = renderLayout({
        menuItems: [{ key: '/item', href: '/other?q=one#part', label: 'Other' }],
    }, '/start');
    // getByText 命中的是 .zfc-mt-text 内层，锚点在最近的可点击祖先上
    const link = within(container).getByText('Other').closest('a');
    expect(link.getAttribute('href')).toBe('/other?q=one#part');
    await user.click(link);
    expect(container.querySelector('[data-testid="loc"]').textContent).toBe('/other');
});

test('交互：修饰键/中键点击不拦截，路由不动', () => {
    const { container } = renderLayout({
        menuItems: [{ key: '/z-script/console', label: 'Console' }],
    }, '/z-script/home');
    const link = within(container).getByText('Console');
    for (const changes of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
        fireEvent.click(link, changes);
        expect(container.querySelector('[data-testid="loc"]').textContent).toBe('/z-script/home');
    }
});

test('交互：target=_blank / disabled / 回调取消 三种情形都不跳路由', async () => {
    const user = userEvent.setup();
    const cases = [
        { key: '/item', label: '新窗', target: '_blank' },
        { key: '/item', label: '禁用', disabled: true },
        { key: '/item', label: '回调取消', onClick: ({ domEvent }) => domEvent.preventDefault() },
    ];
    for (const item of cases) {
        const { container, unmount } = renderLayout({ menuItems: [item] }, '/start');
        const link = within(container).getByText(item.label).closest('a, button');
        if (item.target === '_blank') expect(link.getAttribute('target')).toBe('_blank');
        await user.click(link);
        expect(container.querySelector('[data-testid="loc"]').textContent).toBe('/start');
        unmount();
    }
});

test('退出登录：清 token/userInfo 两个 storage 键，然后整页跳登录', async () => {
    const removeCalls = [];
    const spy = vi.spyOn(localStorage, 'removeItem').mockImplementation((k) => removeCalls.push(k));
    const user = userEvent.setup();
    renderLayout({
        appUser: { name: '测试用户' },
        tokenKey: 'test-token', userInfoKey: 'test-user',
        menuItems: [],
    });
    await user.click(screen.getByRole('button', { name: '用户菜单' }));
    await user.click(await screen.findByText('退出登录'));
    expect(removeCalls).toEqual(['test-token', 'test-user']);
    spy.mockRestore();
    // 跳转目标由源码尺子钉（jsdom 不实现导航，读不回 href）
    expect(readSrc()).toMatch(/window\.location\.href = resolvedLoginPath/);
});

test('空菜单默认登录路径走 /login；自定义 loginPath 源码层钉住', () => {
    const src = readSrc();
    // loginPath 优先；否则从含 /home 的菜单推导（/x/home → /x/login），再退 /login
    assert.match(src, /resolvedLoginPath = loginPath \?\? anchorHref\(home \? `\$\{routePath\(home\.key\)\.slice\(0, -4\)\}login` : '\/login'\)/);
    // 登录按钮与退出登录都走 window.location
    assert.match(src, /window\.location\.href = resolvedLoginPath/);
});

test('localStorage 配置键与显式 loginPath 透传（源码尺子）', () => {
    const src = readSrc();
    assert.match(src, /localStorage\.removeItem\(tokenKey\)/);
    assert.match(src, /localStorage\.removeItem\(userInfoKey\)/);
});
