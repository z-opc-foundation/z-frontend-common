/**
 * ComponentDoc（lead 008 §7 组件文档页）行为测试。
 *
 * 此前经 Vite SSR 出 HTML 断言；vitest + jsdom 后真渲染：
 *   - markdown → 标题/表格/代码块/列表/引用/链接 的渲染口径不变
 *   - **TOC 点击真滚动**：此前「node:test 没有 DOM 事件系统」只能测 scrollToAnchor
 *     纯函数；现在点 TOC 链接，scrollIntoView 真被调起
 *   - 宿主渲染器注册 / 锚点 id 稳定唯一 / 窄容器目录可访问 等口径沿用
 *
 * 运行：npm test（= vitest run）
 */
import { test, vi, expect } from 'vitest';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement } from 'react';
import ComponentDoc, { parseDocHeadings, scrollToAnchor, registerMarkdownRenderer } from '../src/components/ui/ComponentDoc.jsx';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** 一份典型的 DOC.md：标题 / 表格 / 代码块 / 列表 / 链接 / 引用都有。 */
const DOC = [
    '# 组件文档',
    '',
    '> 一段说明文字。',
    '',
    '## 1. 功能',
    '',
    '| 页面 | 路径 |',
    '|---|---|',
    '| 列表 | /demo/list |',
    '| 详情 | /demo/detail |',
    '',
    '## 2. 接口',
    '',
    '```ts',
    'const id = 1',
    '# 注释不是标题',
    '```',
    '',
    '## 3. 链接',
    '',
    '- 第一项',
    '- 第二项',
    '',
    '见 [站内](/demo/home) 与 [外部](https://example.com)。',
].join('\n');

/** 统计 markdown 里的 H2 数量（TOC 默认只收 H2）。 */
const countH2 = (md) => md.split('\n').filter((l) => /^##[ \t]+/.test(l)).length;

test('markdown 字符串传入后渲染出标题 / 表格 / 代码块', () => {
    const { container } = render(<ComponentDoc markdown={DOC} />);

    // 标题：H1 与 H2 都要出来，且带锚点 id（TOC 靠 id 跳转；TOC 里也有同名链接，
    // 所以正文标题按标签+id 取，不用 getByText）
    expect(container.querySelector('h1[id="组件文档"]')).toBeInTheDocument();
    const h2 = container.querySelector('h2[id="1-功能"]');
    expect(h2).toBeInTheDocument();
    expect(h2.textContent).toBe('1. 功能');

    // 表格：GFM 管道表格要有表头 + 数据行 + 窄屏横向滚动包裹层（§7）
    expect(container.querySelector('table')).toBeInTheDocument();
    expect(container.querySelector('th').textContent).toBe('页面');
    expect(screen.getByText('/demo/list')).toBeInTheDocument();
    expect(container.querySelector('.zfc-doc-table-wrap')).toBeInTheDocument();

    // 代码块：围栏代码块要落在 <pre> 里，且围栏里的 # 不是标题
    expect(container.querySelector('pre')).toBeInTheDocument();
    expect(container.textContent).toContain('const id = 1');
    expect(container.querySelectorAll('h2').length).toBe(3);

    // 列表 / 引用 / 链接
    expect(container.querySelector('ul')).toBeInTheDocument();
    expect(container.querySelector('blockquote')).toBeInTheDocument();
    expect(container.querySelector('a[href="/demo/home"]')).toBeInTheDocument();
    const external = container.querySelector('a[href="https://example.com"]');
    expect(external).toHaveAttribute('target', '_blank');
    expect(external).toHaveAttribute('rel', 'noopener noreferrer');
});

test('行内格式：粗体 / 行内代码 / 斜体 / 删除线 / 图片 / 自动链接都能渲染', () => {
    // 回归：INLINE_RE 曾把整条分支包进捕获组，导致 **粗体** 落进「链接」分支，
    // 用 undefined 当链接文字递归渲染 → 含粗体的 DOC.md 整页白屏。
    const md = [
        '- **npm 包名**：`@yuku123/z-frontend-common`',
        '',
        '这是 **粗体**、`行内代码`、*斜体*、~~删除线~~ 与 ![图](/logo.png) 和 <https://example.com>。',
    ].join('\n');
    const { container } = render(<ComponentDoc markdown={md} />);

    expect(container.querySelector('strong')?.textContent).toBe('npm 包名');
    expect(container.querySelector('code')?.textContent).toContain('@yuku123/z-frontend-common');
    expect(container.querySelector('em')?.textContent).toBe('斜体');
    expect(container.querySelector('del')?.textContent).toBe('删除线');
    expect(container.querySelector('img[src="/logo.png"]')).toHaveAttribute('alt', '图');
    expect(container.querySelector('a[href="https://example.com"]')).toBeInTheDocument();
});

test('TOC 项数与 H2 数量一致，且每项都锚到正文真实存在的标题', () => {
    const { container } = render(<ComponentDoc markdown={DOC} />);

    const tocIds = [...container.querySelectorAll('[data-toc-id]')].map((el) => el.getAttribute('data-toc-id'));
    expect(tocIds.length).toBe(countH2(DOC));

    // TOC 项的锚点必须能在正文里找到同名 id（点得动）
    for (const id of tocIds) {
        expect(container.querySelector(`[id="${id}"]`)).not.toBeNull();
    }

    // TOC 数据源与正文渲染用的是同一套 id 算法（TOC 默认只收 H2）
    const headings = parseDocHeadings(DOC);
    expect(headings.filter((h) => h.level === 2).map((h) => h.id)).toEqual(tocIds);
    // 正文里 H1/H2 的 id 必须与同一张表一致（TOC 点得动的前提）
    const h1 = headings.find((h) => h.level === 1);
    expect(container.querySelector(`h1[id="${h1.id}"]`)).not.toBeNull();
});

test('交互：点击 TOC 真调 scrollToAnchor → scrollIntoView 平滑滚动', async () => {
    const spy = vi.spyOn(Element.prototype, 'scrollIntoView');
    const user = userEvent.setup();
    const { container } = render(<ComponentDoc markdown={DOC} />);

    // 真点 TOC 的「1. 功能」项
    const tocItem = container.querySelector('[data-toc-id="1-功能"]');
    expect(tocItem).not.toBeNull();
    await user.click(tocItem.querySelector('a') ?? tocItem);
    expect(spy).toHaveBeenCalled();
    const call = spy.mock.calls.find((args) => args[0]?.behavior === 'smooth');
    expect(call).toBeTruthy();
    expect(call[0].block).toBe('start');
    spy.mockRestore();
});

test('scrollToAnchor 纯函数口径：参数固定、目标不存在不炸', () => {
    const calls = [];
    const fakeEl = { scrollIntoView: (opts) => calls.push(opts) };
    assert.equal(scrollToAnchor(fakeEl), true, 'scrollToAnchor 没滚动');
    assert.deepEqual(calls, [{ behavior: 'smooth', block: 'start' }], '滚动参数不对');
    assert.equal(scrollToAnchor(null), false);
    assert.equal(scrollToAnchor({}), false);
});

test('锚点 id 稳定且唯一：同名标题不撞号，重复解析结果一致', () => {
    const md = ['# 标题', '', '## 重复', '', '## 重复', '', '## 重复'].join('\n');
    const ids = parseDocHeadings(md).map((h) => h.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(parseDocHeadings(md).map((h) => h.id)).toEqual(ids);
});

test('宿主注册自己的渲染器后，ComponentDoc 改用它渲染', () => {
    const FakeMarkdown = ({ children }) => createElement('section', { 'data-fake': '1' }, children);
    registerMarkdownRenderer({ ReactMarkdown: FakeMarkdown });
    try {
        const { container } = render(<ComponentDoc markdown="# 标题" />);
        expect(container.querySelector('[data-fake="1"]')).not.toBeNull();
    } finally {
        registerMarkdownRenderer(null);
    }
});

test('窄容器初始目录可访问且折叠，只渲染一份目录', () => {
    const { container } = render(<ComponentDoc markdown={DOC} />);
    const tocToggle = container.querySelector('[aria-controls]');
    expect(tocToggle).toHaveAttribute('aria-expanded', 'false');
    const tocList = container.querySelector('ul[aria-label="本文目录"]');
    expect(tocList).toHaveAttribute('hidden');
    expect(container.querySelectorAll('[data-toc-id]').length).toBe(countH2(DOC));
    expect(container.innerHTML).not.toMatch(/<a[^>]*\stitle=/);
    // jsdom 会把 CSS 规范化成带空格形式（overflow-wrap: anywhere）
    expect(container.innerHTML).toMatch(/overflow-wrap:\s*anywhere/);
    expect(container.innerHTML).toMatch(/overflow-x:\s*auto/);
});

test('自定义渲染与高度不受响应式目录影响', () => {
    const { container } = render(<ComponentDoc markdown="## 自定义" height="360px" renderMarkdown={
        ({components}) => createElement('section', {'data-custom': 'yes'}, components.h2({children: '自定义'}))
    } />);
    expect(container.querySelector('[data-custom="yes"]')).not.toBeNull();
    expect(container.innerHTML).toMatch(/max-height:\s*360px/);
    const { container: auto } = render(<ComponentDoc markdown={DOC} height="auto" />);
    expect(auto.innerHTML).toMatch(/max-height:\s*none/);
});

test('ui 扁平桶导出了 ComponentDoc', async () => {
    const fs = await import('node:fs');
    const uiIndex = fs.readFileSync(path.join(REPO_ROOT, 'src/components/ui/index.js'), 'utf8');
    assert.match(uiIndex, /export \{default as ComponentDoc\} from '\.\/ComponentDoc'/);
});
