/**
 * SidebarMenu（§17 侧栏统一装配件）行为测试。
 *
 * 口径（2026-12-17 CEO「这种菜单是一个规范，写入 frontend 那个组件仓库，所有 repo 的 suit 都用这个组件」）：
 *   - 一件装齐 SidebarShell + MenuTree（灰底树壳 + 灰底菜单树）
 *   - notice 槽渲染在菜单树之前；footer 槽渲染在菜单树之后
 *   - 不传 notice/footer 时两者都不渲染
 *   - loading 时只出加载占位，不出菜单树；载入完成切回真树
 *
 * 运行：npm test（= vitest run）
 */
import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement } from 'react';
import SidebarMenu from '../src/components/ui/SidebarMenu.jsx';

const GROUPS = [
    { key: 'g1', title: '素材管理', items: [{ key: 'a', label: '培训视频', href: '/video' }] },
];

test('一件装齐：外壳 zfc-sbs + 树 zfc-mt，宽度/折叠透传', () => {
    const { container } = render(
        <SidebarMenu width={220} storageKey="sm-x" groups={GROUPS} />
    );
    expect(container.querySelector('.zfc-sbs')).toBeInTheDocument();
    expect(container.querySelector('.zfc-sbs').style.width).toBe('220px');
    expect(container.querySelector('.zfc-mt')).toBeInTheDocument();
    expect(container.textContent).toContain('素材管理');
    expect(container.textContent).toContain('培训视频');
});

test('notice 在树之前、footer 在树之后（真实 DOM 先后序）', () => {
    const { container } = render(
        <SidebarMenu
            groups={GROUPS}
            notice={createElement('div', { 'data-k': 'notice' }, '权限校验失败')}
            footer={createElement('div', { 'data-k': 'footer' }, '账号卡')}
        />
    );
    const notice = container.querySelector('[data-k="notice"]');
    const tree = container.querySelector('.zfc-mt');
    const footer = container.querySelector('[data-k="footer"]');
    expect(notice).toBeInTheDocument();
    expect(tree).toBeInTheDocument();
    expect(footer).toBeInTheDocument();
    // compareDocumentPosition：notice 是否在树前面、树是否在 footer 前面
    expect(notice.compareDocumentPosition(tree) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(tree.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test('不传 notice/footer 时两者都不渲染', () => {
    const { container } = render(<SidebarMenu groups={GROUPS} />);
    expect(container.querySelector('[data-k="notice"]')).toBeNull();
    expect(container.querySelector('[data-k="footer"]')).toBeNull();
});

test('loading 出加载占位不出树；载入完成切回真树', async () => {
    const { container, rerender } = render(<SidebarMenu groups={GROUPS} loading />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-label', '正在加载菜单');
    expect(container.querySelector('.zfc-mt')).toBeNull();

    rerender(<SidebarMenu groups={GROUPS} loading={false} />);
    expect(container.querySelector('.zfc-mt')).toBeInTheDocument();
    expect(container.textContent).toContain('培训视频');
    expect(screen.queryByRole('status')).toBeNull();
});

test('topItems + groups 均可透传（生活面顶项 + 分组）', () => {
    const { container } = render(
        <SidebarMenu
            topItems={[{ key: 'learning', label: '学习专栏', href: '/learning' }]}
            groups={GROUPS}
        />
    );
    expect(container.querySelector('a[href="/learning"]')).toBeInTheDocument();
    expect(container.textContent).toContain('素材管理');
});

test('整壳交互：点把手收起整个侧栏（壳口透明透传，子树 hidden 不卸载）', async () => {
    const user = userEvent.setup();
    const { container } = render(<SidebarMenu groups={GROUPS} />);
    await user.click(screen.getByRole('button', { name: '收起侧栏' }));
    expect(container.querySelector('.zfc-sbs').className).toContain('is-collapsed');
    expect(container.querySelector('.zfc-sbs-body')).toHaveAttribute('hidden');
    // 展开回来，树直接可见（没有重新加载）
    await user.click(screen.getByRole('button', { name: '展开侧栏' }));
    expect(container.querySelector('.zfc-sbs-body')).not.toHaveAttribute('hidden');
    expect(container.querySelector('.zfc-mt')).toBeInTheDocument();
});
