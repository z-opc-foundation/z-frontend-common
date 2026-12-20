/**
 * SidebarShell（lead 008 §17 统一左侧栏外壳）行为测试。
 *
 * 断言口径不变（CEO 2026-11-23/12-17 两轮裁定）：
 *   - 顶部不设品牌图标区（壳里只有菜单内容 + 把手）
 *   - 收起/展开把手贴在左菜单与右面板之间的分隔带上
 *   - 折叠态/拖拽宽度按 storageKey 持久化，双击恢复默认宽度
 *
 * 工具升级：此前 Vite SSR 出 HTML 只能断「渲染产物长什么样」，
 * 现在 vitest + jsdom 真渲染 —— 点把手收起/展开、pointer 拖宽、双击复原全部真事件。
 * （jsdom 无布局：offsetWidth 恒 0，拖拽收尾的取宽处打桩，其余走真实逻辑。）
 *
 * 运行：npm test（= vitest run）
 */
import { test, beforeEach, vi, expect } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SidebarShell from '../src/components/ui/SidebarShell.jsx';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = () => fs.readFileSync(path.join(REPO_ROOT, 'src/components/ui/SidebarShell.jsx'), 'utf8');

beforeEach(() => {
    localStorage.clear();
});

test('展开态渲染：宽度取自 width，把手与右缘拖拽把手在位，无品牌图标位', () => {
    const { container } = render(<SidebarShell width={220}><nav>菜单</nav></SidebarShell>);
    const root = container.querySelector('.zfc-sbs');
    expect(root).toBeInTheDocument();
    expect(root.style.width).toBe('220px');
    expect(root.style.minWidth).toBe('220px');

    const handle = screen.getByRole('button', { name: '收起侧栏' });
    expect(handle).toHaveAttribute('aria-expanded', 'true');
    expect(handle.textContent).toContain('‹');

    const resize = container.querySelector('.zfc-sbs-resize');
    expect(resize).toHaveAttribute('role', 'separator');
    expect(resize).toHaveAttribute('aria-orientation', 'vertical');
    expect(resize).toHaveAttribute('title', '拖动调整菜单宽度，双击恢复默认');

    // 壳里不渲染任何品牌图标位（顶部只放菜单）
    expect(container.innerHTML).not.toMatch(/brand/i);
    expect(container.innerHTML).not.toMatch(/<img/);
    expect(container.innerHTML).not.toMatch(/<svg/);
});

test('标题槽是纯文字（无图标），不带 title 时不渲染', () => {
    const { container } = render(<SidebarShell title="研发工作台"><nav>菜单</nav></SidebarShell>);
    expect(container.querySelector('.zfc-sbs-title').textContent).toBe('研发工作台');
    expect(container.querySelector('.zfc-sbs-title svg')).toBeNull();
    const { container: bare } = render(<SidebarShell><nav>菜单</nav></SidebarShell>);
    expect(bare.querySelector('.zfc-sbs-title')).toBeNull();
});

test('交互：点把手收起/展开，宽度归零、body hidden、aria 翻转', async () => {
    const user = userEvent.setup();
    const { container } = render(<SidebarShell width={220}>菜单</SidebarShell>);
    const root = container.querySelector('.zfc-sbs');

    await user.click(screen.getByRole('button', { name: '收起侧栏' }));
    expect(root.className).toContain('is-collapsed');
    expect(root.style.width).toBe('0px');
    expect(screen.getByRole('button', { name: '展开侧栏' })).toHaveAttribute('aria-expanded', 'false');
    expect(container.querySelector('.zfc-sbs-body')).toHaveAttribute('hidden');
    expect(screen.getByRole('button', { name: '展开侧栏' }).textContent).toContain('›');

    await user.click(screen.getByRole('button', { name: '展开侧栏' }));
    expect(root.className).not.toContain('is-collapsed');
    expect(root.style.width).toBe('220px');
    expect(container.querySelector('.zfc-sbs-body')).not.toHaveAttribute('hidden');
});

test('storageKey 持久化：无记录遵守 defaultCollapsed；收起写 1，重挂载读回；显式 0 展开优先', async () => {
    const user = userEvent.setup();
    const first = render(<SidebarShell storageKey="sbs-persist" width={220}>菜单</SidebarShell>);
    await user.click(screen.getByRole('button', { name: '收起侧栏' }));
    expect(localStorage.getItem('sbs-persist')).toBe('1');
    first.unmount();

    render(<SidebarShell storageKey="sbs-persist" width={220}>菜单</SidebarShell>);
    expect(document.querySelector('.zfc-sbs').className).toContain('is-collapsed');

    // 显式 '0' 优先于 defaultCollapsed=true
    localStorage.setItem('sbs-zero', '0');
    const { container: zero } = render(
        <SidebarShell storageKey="sbs-zero" defaultCollapsed>菜单</SidebarShell>
    );
    expect(zero.querySelector('.zfc-sbs').className).not.toContain('is-collapsed');

    // 无记录 + defaultCollapsed=true → 收起；垃圾值同样回退默认
    localStorage.setItem('sbs-bad', 'invalid');
    const { container: bad } = render(
        <SidebarShell storageKey="sbs-bad" defaultCollapsed>菜单</SidebarShell>
    );
    expect(bad.querySelector('.zfc-sbs').className).toContain('is-collapsed');
});

test('拖拽调宽：pointer 序列 DOM 直写，松手同步 state 并持久化；双击恢复默认宽度', async () => {
    const user = userEvent.setup();
    const { container } = render(<SidebarShell width={220} storageKey="sbs-drag">菜单</SidebarShell>);
    const root = container.querySelector('.zfc-sbs');
    const resize = container.querySelector('.zfc-sbs-resize');

    // jsdom 无布局（offsetWidth 恒 0），松手取宽处打桩成拖拽结果值
    Object.defineProperty(root, 'offsetWidth', { configurable: true, value: 300 });

    // 组件只消费 e.button / e.clientX —— 用带坐标的真事件派发到拖拽把手
    // （RTL fireEvent 不透传 clientX，NaN 会被 jsdom 样式校验拒掉）
    resize.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 200 }));
    expect(root.className).toContain('is-resizing');
    // 拖 80px：220 + 80 = 300，DOM 直写不经过 React
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 280 }));
    expect(root.style.width).toBe('300px');
    expect(root.style.minWidth).toBe('300px');

    window.dispatchEvent(new MouseEvent('pointerup', {}));
    await waitFor(() => expect(root.className).not.toContain('is-resizing'));
    expect(localStorage.getItem('sbs-drag__w')).toBe('300');
    expect(root.style.width).toBe('300px');

    // 双击恢复默认宽度并清持久化
    await user.dblClick(resize);
    expect(localStorage.getItem('sbs-drag__w')).toBeNull();
    await waitFor(() => expect(root.style.width).toBe('220px'));
});

test('拖过的宽度优先于 width prop（重挂载从持久化读回 300）', () => {
    localStorage.setItem('sbs-cached__w', '300');
    const { container } = render(<SidebarShell width={220} storageKey="sbs-cached">菜单</SidebarShell>);
    const root = container.querySelector('.zfc-sbs');
    expect(root.style.width).toBe('300px');
    expect(root.style.minWidth).toBe('300px');
});

/* ------------------------------------------------------------------ *
 * 源码层「尺子」（沿用：把手几何 / 双击复原 / 拖拽直写的实现口径）
 * ------------------------------------------------------------------ */

test('尺子：把手贴分隔带 —— 展开跨线 right:-9px，收起贴内容左缘 left:0', () => {
    const src = SRC();
    assert.match(src, /\.zfc-sbs-handle\{[^}]*right:-9px/);
    assert.match(src, /\.zfc-sbs\.is-collapsed \.zfc-sbs-handle\{[^}]*left:0/);
});

test('尺子：双击复原与拖拽期间 DOM 直写的实现口径不变', () => {
    const src = SRC();
    assert.match(src, /onDoubleClick=\{onResizeDoubleClick\}/);
    assert.match(src, /localStorage\.removeItem\(widthKey\)/);
    assert.match(src, /el\.style\.width = `\$\{next\}px`/);
    assert.match(src, /\.zfc-sbs-resize\{[^}]*cursor:col-resize/);
});
