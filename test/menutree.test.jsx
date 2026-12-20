/**
 * MenuTree（lead 008 §17 统一左侧菜单树）行为测试。
 *
 * 此前「本仓没有测试框架」——这份测试靠手写 hook 驱动器执行源码的事件闭包
 * （mountMenu + new Function CJS 编译）。vitest + jsdom 落地后整套驱动器退役：
 * 状态切换、键盘方向键、disabled、外链 window.open 全部走**真渲染真事件**，
 * 断言语义逐条保留。
 *
 * 断言的是范本（z-cognition-portal nav）的关键结构语义：
 *   - 组头是 <button>（可点收起）+ uppercase 竖 tick 形制
 *   - active 项命中 is-active；组命中 has-active；collapsed 组隐藏 items
 *   - href ⇒ <a>、onClick ⇒ <button>、children ⇒ 子轨 zfc-mt-subitems
 *   - 浏览器端注入 <style> 且幂等
 *
 * 运行：npm test（= vitest run）
 */
import { test, vi, expect } from 'vitest';
import assert from 'node:assert/strict';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MenuTree from '../src/components/ui/MenuTree.jsx';

const GROUPS = [
    {
        key: 'g1',
        title: '知识空间',
        items: [
            { key: 'a', label: '文档库', icon: '📁', href: '/doc', active: true },
            { key: 'b', label: '问答库', icon: '💬', href: '/qa' },
        ],
    },
    {
        key: 'g2',
        title: '运营管理',
        items: [
            { key: 'c', label: '外层', icon: '⚙️', onClick: () => {},
              children: [
                  { key: 'c1', label: '子项一', onClick: () => {} },
                  { key: 'c2', label: '子项二', href: '/sub2', active: true },
              ] },
        ],
    },
];

function deepItems(prefix, activeKey) {
    return [{ key: `${prefix}-parent`, label: `${prefix}父`, children: [
        { key: `${prefix}-child`, label: `${prefix}子`, children: [
            { key: `${prefix}-grandchild`, label: `${prefix}孙`, children: [
                { key: `${prefix}-leaf`, label: `${prefix}叶`, href: '/leaf', active: activeKey === 'leaf' },
                { key: `${prefix}-next`, label: `${prefix}下一叶`, href: '/next', active: activeKey === 'next' },
            ] },
        ] },
    ] }];
}

const toggleButton = (container, title) =>
    [...container.querySelectorAll('button')].find((b) => b.title === title);

test('组头/项行/激活态的基本结构', () => {
    const { container } = render(<MenuTree groups={GROUPS} />);
    const groupToggle = container.querySelector('.zfc-mt-label.zfc-mt-toggle');
    expect(groupToggle.tagName).toBe('BUTTON');
    expect(groupToggle).toHaveAttribute('aria-expanded', 'true');
    expect(container.textContent).toContain('知识空间');
    // active 项命中 is-active + aria-current，组命中 has-active
    const activeLink = container.querySelector('a[href="/doc"]');
    expect(activeLink.className).toContain('is-active');
    expect(activeLink).toHaveAttribute('aria-current', 'page');
    expect(container.querySelector('.zfc-mt-group').className).toContain('has-active');
    // onClick 项渲染成 <button>，href 项渲染成 <a>
    expect(container.querySelector('button.zfc-mt-item')).not.toBeNull();
    // 默认展开 ⇒ items 容器在
    expect(container.querySelector('.zfc-mt-items')).not.toBeNull();
});

test('关闭 autoExpandActive 时 defaultCollapsed 收起分组并显示 active 圆点', () => {
    const { container } = render(<MenuTree groups={GROUPS} defaultCollapsed autoExpandActive={false} />);
    const group = container.querySelector('.zfc-mt-group');
    expect(group.className).toContain('collapsed');
    expect(container.querySelector('.zfc-mt-label')).toHaveAttribute('aria-expanded', 'false');
    // 收起组的 items 不渲染
    expect(container.querySelector('.zfc-mt-items')).toBeNull();
    // 收起但有激活项 ⇒ 显示圆点
    expect(container.querySelector('.zfc-mt-active-dot')).not.toBeNull();
});

test('children 渲染子轨，父行带独立 disclosure 与 aria-expanded', () => {
    const { container } = render(<MenuTree groups={GROUPS} />);
    expect(container.querySelector('.zfc-mt-subitems')).not.toBeNull();
    // 默认展开 ⇒ disclosure 是「收起外层」，chevron 朝下（is-open）
    const disc = toggleButton(container, '收起外层');
    expect(disc).toHaveAttribute('aria-expanded', 'true');
    expect(disc.querySelector('.zfc-mt-chevron').className).toContain('is-open');
    // 子轨里 active 子项命中 is-active
    const sub = container.querySelector('a[href="/sub2"]');
    expect(sub.className).toContain('is-active');
});

test('topItems 渲染在分组之外（无组头）', () => {
    const { container } = render(
        <MenuTree topItems={[{ key: 'home', label: '首页', icon: '🏠', href: '/index', active: true }]} groups={[]}
        />
    );
    expect(container.querySelector('a[href="/index"]')).not.toBeNull();
    expect(container.textContent).toContain('首页');
    expect(container.querySelector('.zfc-mt-label')).toBeNull();
});

test('浏览器端注入 <style> 且幂等，CSS 口径逐条钉住', () => {
    const { container, unmount } = render(<MenuTree groups={GROUPS} />);
    render(<MenuTree groups={GROUPS} />);
    const styles = document.querySelectorAll('#zfc-menutree-style');
    expect(styles.length).toBe(1);
    const css = styles[0].textContent;
    assert.match(css, /\.zfc-mt-item/);
    assert.match(css, /\.zfc-mt-disclosure:focus-visible/);
    assert.match(css, /prefers-reduced-motion:reduce/);
    assert.match(css, /\.zfc-mt-text\{[^}]*overflow-wrap:anywhere/);
    assert.match(css, /\.zfc-mt-item\{[^}]*min-height:34px/);
    assert.match(css, /\.zfc-mt-subitems \.zfc-mt-item\{[^}]*min-height:31px/);
    assert.doesNotMatch(css, /text-overflow:ellipsis/);
    unmount();
    // 卸载后重挂不重复注入
    render(<MenuTree groups={GROUPS} />);
    expect(document.querySelectorAll('#zfc-menutree-style').length).toBe(1);
    void container;
});

test('topItems 和 groups 默认递归展开四层，且关闭 autoExpandActive 不影响默认展开', () => {
    const { container } = render(<MenuTree
        autoExpandActive={false}
        topItems={deepItems('top')}
        groups={[{ key: 'group', title: '分组', items: deepItems('grouped') }]}
    />);
    expect(container.textContent).toContain('top叶');
    expect(container.textContent).toContain('grouped叶');
    expect(container.querySelectorAll('.zfc-mt-subitems').length).toBe(6);
});

test('初次渲染即展开深层 active 全部祖先（含 topItems），无 active 的组保持收起', () => {
    const { container } = render(<MenuTree
        defaultCollapsed
        topItems={deepItems('top', 'leaf')}
        groups={[
            { key: 'group', title: '活跃组', items: deepItems('grouped', 'leaf') },
            { key: 'inactive', title: '未活跃组', items: [{ key: 'hidden', label: '不应出现' }] },
        ]}
    />);
    expect(container.textContent).toContain('top叶');
    expect(container.textContent).toContain('grouped叶');
    expect(container.textContent).not.toContain('不应出现');
    expect(container.querySelectorAll('[aria-current="page"]').length).toBe(2);
    expect([...container.querySelectorAll('.zfc-mt-group')].some((g) => g.className.includes('has-active'))).toBe(true);
});

test('active 更新递归展开；手动折叠不被同数据重建撤销；换 active 再展开', async () => {
    const props = (activeKey, autoExpandActive = true) => ({
        defaultCollapsed: true, autoExpandActive,
        topItems: deepItems('top', activeKey),
        groups: [{ key: 'group', title: '分组', items: deepItems('grouped', activeKey) }],
    });
    const user = userEvent.setup();
    const { container, rerender } = render(<MenuTree {...props()} />);
    // 初始无 active → 全收起
    expect(container.textContent).not.toContain('top叶');

    // active 出现 → 祖先链全部展开
    rerender(<MenuTree {...props('leaf')} />);
    expect(container.querySelector('[title="top叶"]')).toHaveAttribute('aria-current', 'page');
    expect(container.querySelector('[title="grouped叶"]')).toHaveAttribute('aria-current', 'page');

    // 手动收起 top 父（非 split 父项：行本体即折叠钮，title=label）与「分组」组头
    await user.click(container.querySelector('[title="top父"]'));
    await user.click([...container.querySelectorAll('button.zfc-mt-label')].find((b) => b.textContent.includes('分组')));
    expect(container.textContent).not.toContain('top叶');

    // 相同数据重建（同 active 签名）不撤销手动折叠
    rerender(<MenuTree {...props('leaf')} />);
    expect(container.textContent).not.toContain('top叶');
    expect(container.textContent).not.toContain('grouped叶');

    // active 换到 next → 签名变化 → 祖先重新展开，高亮迁移
    rerender(<MenuTree {...props('next')} />);
    expect(container.querySelector('[title="top下一叶"]')).toHaveAttribute('aria-current', 'page');
    expect(container.querySelector('[title="grouped下一叶"]')).toHaveAttribute('aria-current', 'page');
    expect(container.querySelector('[title="top叶"]')).not.toHaveAttribute('aria-current', 'page');
});

test('导航到父项只展开祖先，不展开父项自己的子树', () => {
    const props = (active) => ({ defaultCollapsed: true, topItems: [{
        key: 'parent', label: '父导航', href: '/parent', active,
        children: [{ key: 'child', label: '子导航', href: '/child' }],
    }] });
    const { container, rerender } = render(<MenuTree {...props(false)} />);
    rerender(<MenuTree {...props(true)} />);
    expect(toggleButton(container, '展开父导航')).toHaveAttribute('aria-expanded', 'false');
    expect(container.textContent).not.toContain('子导航');
    expect(container.querySelector('[title="父导航"]')).toHaveAttribute('aria-current', 'page');
});

test('autoExpandActive=false 阻止初次及后续 active 自动展开；重新开启时展开', () => {
    const props = (activeKey, autoExpandActive = false) => ({
        topItems: deepItems('top', activeKey), defaultCollapsed: true, autoExpandActive,
    });
    const { container, rerender } = render(<MenuTree {...props('leaf')} />);
    // 非 split 父项：行本体即折叠钮，title=label
    expect(container.querySelector('[title="top父"]')).toHaveAttribute('aria-expanded', 'false');
    rerender(<MenuTree {...props('next')} />);
    expect(container.querySelector('[title="top父"]')).toHaveAttribute('aria-expanded', 'false');
    rerender(<MenuTree {...props('next', true)} />);
    expect(container.querySelector('[title="top下一叶"]')).toHaveAttribute('aria-current', 'page');
});

test('父项按钮/链接只导航；独立箭头只折叠，不嵌套交互节点', async () => {
    for (const href of [undefined, '/parent']) {
        let navigations = 0;
        const onClick = () => { navigations += 1; };
        const { container } = render(<MenuTree topItems={[{
            key: 'parent', label: '父导航', href,
            onClick,
            children: [{ key: 'child', label: '子导航', href: '/child' }],
        }]} />);
        const row = container.querySelector('a[href], button.zfc-mt-item');
        expect(row.tagName).toBe(href ? 'A' : 'BUTTON');
        expect(row.getAttribute('aria-expanded')).toBeNull();
        const click = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
        fireEvent.click(row, click);
        expect(navigations).toBe(1);
        // 点独立箭头只折叠，不再触发导航
        const disc = toggleButton(container, '收起父导航');
        await userEvent.setup().click(disc);
        expect(navigations).toBe(1);
        expect(toggleButton(container, '展开父导航')).toHaveAttribute('aria-expanded', 'false');
        // 行内不嵌套交互节点（button/a 套 button/a）
        assert.doesNotMatch(container.innerHTML, /<(button|a)\b[^>]*>(?:(?!<\/\1>)[\s\S])*<(?:button|a)\b/);
    }
});

test('纯父项支持键盘左右方向键；导航父项箭头拥有独立可访问名称', async () => {
    for (const onClick of [undefined, () => {}]) {
        const { container } = render(<MenuTree
            defaultCollapsed
            topItems={[{ key: 'parent', label: '键盘父项', onClick, children: [{ key: 'child', label: '键盘子项' }] }]}
        />);
        const control = () => onClick
            ? toggleButton(container, '展开键盘父项')
            : container.querySelector('button.zfc-mt-item');
        expect(control().tagName).toBe('BUTTON');
        expect(control()).toHaveAttribute('type', 'button');
        // ArrowRight 展开（行为断言；preventDefault 走原生事件，RTL 无法拦截观测）
        fireEvent.keyDown(control(), { key: 'ArrowRight' });
        expect(container.textContent).toContain('键盘子项');
        if (onClick) {
            expect(toggleButton(container, '收起键盘父项')).toHaveAttribute('aria-label', '收起键盘父项');
        }
        // ArrowLeft 收起
        fireEvent.keyDown(onClick ? toggleButton(container, '收起键盘父项') : control(), { key: 'ArrowLeft' });
        expect(container.textContent).not.toContain('键盘子项');
        // 再点折叠钮（split=disclosure，纯父项=行本体）重新展开
        fireEvent.click(control());
        expect(container.textContent).toContain('键盘子项');
    }
});

test('disabled 链接、按钮及父项不会导航或折叠', async () => {
    for (const href of [undefined, '/disabled', 'https://example.com/disabled']) {
        const onClick = vi.fn();
        const { container } = render(<MenuTree topItems={[{
            key: 'disabled', label: '禁用父项', href, disabled: true,
            onClick,
            children: [{ key: 'child', label: '子项' }],
        }]} />);
        const row = container.querySelector('.zfc-mt-item');
        expect(row).toHaveAttribute('aria-disabled', 'true');
        if (href) {
            expect(row.getAttribute('href')).toBeNull();
            expect(row).toHaveAttribute('tabindex', '-1');
            expect(row).toHaveAttribute('role', 'link');
        } else {
            expect(row).toHaveAttribute('disabled');
        }
        fireEvent.click(row);
        expect(onClick).not.toHaveBeenCalled();
        // disclosure 也禁用，点不动
        const disc = container.querySelector('.zfc-mt-disclosure');
        expect(disc).toHaveAttribute('disabled');
        fireEvent.keyDown(disc, { key: 'ArrowLeft' });
        expect(container.querySelector('.zfc-mt-disclosure')).toHaveAttribute('aria-expanded', 'true');
    }
});

test('target 业务标记不当 window name；内部导航保留回调', () => {
    for (const target of [true, 'agents', '_self', undefined]) {
        const onClick = vi.fn((e) => e.preventDefault());
        const { container } = render(<MenuTree topItems={[{
            key: 'internal', label: '内部', href: '/agents', target, onClick,
        }]} />);
        const link = container.querySelector('a[href="/agents"]');
        expect(link.getAttribute('target')).toBeNull();
        expect(link.getAttribute('rel')).toBeNull();
        fireEvent.click(link);
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(Boolean(container.querySelector('.zfc-mt-target-dot'))).toBe(Boolean(target));
    }
});

test('真实外链及显式 _blank 是新标签/noopener；不执行当前页导航回调', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    for (const [href, target] of [
        ['https://example.com/docs', undefined], ['http://example.com', 'business-marker'],
        ['//example.com/docs', true], ['/internal', '_blank'],
    ]) {
        const onClick = vi.fn();
        const { container } = render(<MenuTree topItems={[{
            key: 'external', label: '外链', href, target, onClick,
            children: [{ key: 'child', label: '子项' }],
        }]} />);
        const link = container.querySelector('a[href]');
        expect(link.getAttribute('target')).toBe('_blank');
        expect(link.getAttribute('rel')).toContain('noopener');
        fireEvent.click(link);
        expect(openSpy).toHaveBeenCalledWith(href, '_blank', 'noopener,noreferrer');
        expect(onClick).not.toHaveBeenCalled();
        // 外链父项的 disclosure 仍然可折叠
        expect(toggleButton(container, '收起外链')).toHaveAttribute('aria-expanded', 'true');
    }
    openSpy.mockRestore();
});

test('图标按同级占位，子层独立对齐；长标题保留完整内容和 title', () => {
    const label = '这是一段不能被裁掉的很长菜单标题'.repeat(4);
    const { container } = render(<MenuTree topItems={[
        { key: 'icon', label: '有图标', icon: <svg data-k="i1" />, href: '/icon', children: [
            { key: 'child-icon', label: '子图标', icon: <svg data-k="i2" /> },
            { key: 'child-empty', label: '子占位' },
        ] },
        { key: 'empty', label, href: '/empty', children: [{ key: 'plain', label: '无需占位' }] },
    ]} />);
    const rows = (title) => container.querySelector(`[title="${title}"]`);
    for (const title of ['有图标', label, '子图标', '子占位']) {
        expect(rows(title).querySelectorAll('.zfc-mt-ic').length).toBe(1);
    }
    expect(rows('无需占位').querySelector('.zfc-mt-ic')).toBeNull();
    expect(rows(label).getAttribute('title')).toBe(label);
    expect(container.textContent).toContain(label);
});
