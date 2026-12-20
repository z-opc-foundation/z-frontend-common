/**
 * PageHeader 的行为测试 —— 重点是三条**只能靠行为测出来**的能力：
 *   ① 面包屑项支持 `onClick`（不只有 `href`），且两者都给时以 onClick 为准；
 *   ② 没有 Router 上下文时**不炸**（Storybook / 单测 / SSR 片段里单独渲染）；
 *   ③ back 返回钮：有 onBack 走回调，没有则走路由 history 后退。
 *
 * ①② 是从 z-wf 仓内拷贝并进基座的能力（单一真源）。此前「本仓没有测试框架」，
 * 交互层只能靠源码正则钉；现在 vitest + jsdom 真渲染，点击、路由跳转都是真事件。
 * 源码层「尺子」与变异自检沿用 —— 正则尺子跟行为尺子互相咬合。
 *
 * 运行：npm test（= vitest run）
 */
import { test, vi, expect } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import PageHeader from '../src/components/ui/PageHeader.jsx';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGE_HEADER_SRC = path.join(REPO_ROOT, 'src', 'components', 'ui', 'PageHeader.jsx');
const readSrc = () => fs.readFileSync(PAGE_HEADER_SRC, 'utf8');

/** 把当前 pathname 渲染进 DOM 的探针（断言路由真的动了/没动）。 */
function LocationProbe() {
    return <span data-testid="loc">{useLocation().pathname}</span>;
}

const renderInRouter = (ui, initialEntries = ['/detail']) => render(
    <MemoryRouter initialEntries={initialEntries} initialIndex={initialEntries.length - 1}>
        <Routes>
            <Route path="*" element={<><LocationProbe />{ui}</>} />
        </Routes>
    </MemoryRouter>
);

test('没有 Router 上下文时渲染不炸（Storybook / 单测 / SSR 片段场景）', () => {
    // 改造前这里会抛 "useNavigate() may be used only in the context of a <Router> component"
    let container;
    expect(() => {
        ({ container } = render(<PageHeader title="实例列表" />));
    }).not.toThrow();
    expect(container.querySelector('[role="heading"]').textContent).toBe('实例列表');
});

test('有 Router 时面包屑、标题都渲染出来', () => {
    renderInRouter(
        <PageHeader
            title="实例"
            breadcrumb={[{label: '首页', href: '/home'}, {label: '实例'}]}
            back
        />
    );
    expect(screen.getByText('首页')).toBeInTheDocument();
    expect(screen.getByText('实例')).toBeInTheDocument();
    expect(document.querySelector('.ant-breadcrumb')).toBeInTheDocument();
});

test('面包屑末级不可点（它是当前页，不是入口）', () => {
    const src = readSrc();
    assert.match(src, /const last = i === breadcrumb\.length - 1/, '末级判定没了');
    assert.match(src, /const clickable = !last && \(b\.href \|\| b\.onClick\)/, '可点判定没了');
});

test('面包屑项支持 onClick（从 z-wf 仓内拷贝并进基座的能力）——真点击走回调且不跳路由', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    renderInRouter(
        <PageHeader breadcrumb={[{label: '列表', onClick}, {label: '详情'}]} />,
        ['/detail']
    );
    await user.click(screen.getByText('列表'));
    expect(onClick).toHaveBeenCalledTimes(1);
    // onClick 只处理动作，路由不动
    expect(screen.getByTestId('loc').textContent).toBe('/detail');
});

test('href 面包屑项真点击走路由跳转；href+onClick 都给时以 onClick 为准', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    const nav = renderInRouter(
        <PageHeader breadcrumb={[{label: '首页', href: '/home'}, {label: '详情'}]} />,
        ['/detail']
    );
    await user.click(within(nav.container).getByText('首页'));
    expect(within(nav.container).getByTestId('loc').textContent).toBe('/home');

    const act = renderInRouter(
        <PageHeader breadcrumb={[{label: '双触发', href: '/home', onClick}, {label: '详情'}]} />,
        ['/detail']
    );
    await user.click(within(act.container).getByText('双触发'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(within(act.container).getByTestId('loc').textContent).toBe('/detail');
});

test('back 返回钮：有 onBack 走回调；没有则真走路由 history 后退', async () => {
    const onBack = vi.fn();
    const user = userEvent.setup();

    const withCb = renderInRouter(<PageHeader title="详情" back onBack={onBack} />, ['/list', '/detail']);
    await user.click(within(withCb.container).getByRole('button', {name: '返回上一页'}));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(within(withCb.container).getByTestId('loc').textContent).toBe('/detail');

    // onBack 缺省 → navigate(-1)，路由真退回 /list
    const plain = renderInRouter(<PageHeader title="详情" back />, ['/list', '/detail']);
    await user.click(within(plain.container).getByRole('button', {name: '返回上一页'}));
    expect(within(plain.container).getByTestId('loc').textContent).toBe('/list');
});

test('尺子的牙口：把 onClick 分支删掉，判定必须判红', () => {
    const real = readSrc();
    const broken = real.replace(/if \(b\.onClick\) \{\s*b\.onClick\(e\)\s*return\s*\}/, '');
    assert.notEqual(broken, real, '变异没改动源码（尺子测不到自己）');
    assert.doesNotMatch(broken, /if \(b\.onClick\)/, '变异后尺子竟然没判红');
    assert.match(real, /if \(b\.onClick\)/, '真实源码反而不合规');
});

test('onClick 分支在 href 跳转之前（两者都给时以 onClick 为准）', () => {
    const src = readSrc();
    const onClickAt = src.indexOf('b.onClick(e)');
    const navigateAt = src.indexOf('navigate(b.href)');
    assert.ok(onClickAt > 0, 'onClick 分支不见了');
    assert.ok(navigateAt > 0, 'href 跳转分支不见了');
    assert.ok(onClickAt < navigateAt, 'onClick 必须在 href 跳转之前（两者都给时以 onClick 为准）');
    assert.match(src, /props\.breadcrumb/, 'props 文档里没有 breadcrumb');
});
