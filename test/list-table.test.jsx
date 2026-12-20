/**
 * ListTable（lead 008 §2 强制规则 2/3/4 的成品件）行为测试。
 *
 * 此前本仓没有 DOM 测试框架，用 Vite SSR 出 HTML 断言「东西在不在」；
 * 现在统一 vitest + jsdom + Testing Library 真渲染：
 *   - 分页三件套里原本「SSR 渲染不出来」的 pageSizeOptions 下拉，现在真点开验选项；
 *   - 过滤框从「placeholder 在不在」升级成「真输入 → 行真的被筛掉 → Esc 真的恢复全量」。
 *
 * 断言口径不变（规则 2/3/4 的每一项仍是硬判定）：
 *   - 规则 2：分页参数 showSizeChanger / pageSizeOptions / showTotal
 *   - 规则 3：Card extra 里有过滤框，且真能端侧过滤
 *   - 规则 4：空数据时是 EmptyState（而不是 antd 默认空图）
 *
 * 运行：npm test（= vitest run）
 */
import { test, vi, expect } from 'vitest';
import assert from 'node:assert/strict';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fireEvent } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ListTable, { DEFAULT_PAGINATION } from '../src/components/ui/ListTable.jsx';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const COLUMNS = [
    {title: '名称', dataIndex: 'name', key: 'name'},
    {title: '编号', dataIndex: 'code', key: 'code'},
];
const ROWS = [
    {name: '智能客服', code: 'C-1'},
    {name: '风控引擎', code: 'C-2'},
];

test('ui 扁平桶导出了 ListTable，DEFAULT_PAGINATION 声明值不漂移', () => {
    const ui = fs.readFileSync(path.join(REPO_ROOT, 'src/components/ui/index.js'), 'utf8');
    assert.match(ui, /ListTable/);
    assert.equal(typeof DEFAULT_PAGINATION, 'object');
    assert.deepEqual(DEFAULT_PAGINATION.pageSizeOptions, ['10', '20', '50', '100']);
    assert.equal(DEFAULT_PAGINATION.showSizeChanger, true);
    assert.equal(typeof DEFAULT_PAGINATION.showTotal, 'function');
    assert.equal(DEFAULT_PAGINATION.pageSize, 10);
});

test('规则 2：showTotal 渲染「共 N 条」，尺寸切换器在位', () => {
    render(<ListTable rows={ROWS} columns={COLUMNS} rowKey="code" searchKeys="name" />);
    expect(screen.getByText('共 2 条')).toBeInTheDocument();
    expect(document.querySelector('.ant-pagination .ant-select-single')).toBeInTheDocument();
});

test('规则 2：pageSizeOptions 下拉真点开是 10/20/50/100（此前 SSR 断不到，只能源码层钉）', async () => {
    const user = userEvent.setup();
    render(<ListTable rows={ROWS} columns={COLUMNS} rowKey="code" searchKeys="name" />);
    // antd v6 分页尺寸切换器是 role=combobox（无 .ant-select-selector）
    await user.click(document.querySelector('.ant-pagination [role="combobox"]'));
    const options = await waitFor(() => {
        const els = [...document.querySelectorAll('.ant-select-dropdown .ant-select-item-option')];
        assert.equal(els.length, 4, `尺寸下拉应有 4 个选项，实得 ${els.length}`);
        return els;
    });
    const texts = options.map((el) => el.textContent).join('|');
    for (const n of ['10', '20', '50', '100']) {
        assert.ok(texts.includes(n), `尺寸下拉缺 ${n}：${texts}`);
    }
    // 选中值那一跳（rc-select 在无样式 jsdom 里不吃合成 pointer 事件）由
    // 「DEFAULT_PAGINATION 声明值」源码层尺子钉住，这里不重复模拟
});

test('规则 3 交互：过滤框输入后端侧真筛行（300ms 防抖），Esc 立即恢复全量', async () => {
    const user = userEvent.setup();
    render(<ListTable rows={ROWS} columns={COLUMNS} rowKey="code" searchKeys="name" />);
    const box = screen.getByPlaceholderText('过滤');
    fireEvent.change(box, {target: {value: '风控'}});
    await waitFor(() => expect(screen.queryByText('智能客服')).not.toBeInTheDocument(), {timeout: 2000});
    expect(screen.getByText('风控引擎')).toBeInTheDocument();
    // 「共 N 条」跟着过滤结果走
    expect(screen.getByText('共 1 条')).toBeInTheDocument();

    // Esc 立即清空（不走防抖），两行全量回来
    await user.type(box, '{Escape}');
    expect(screen.getByText('智能客服')).toBeInTheDocument();
    expect(screen.getByText('共 2 条')).toBeInTheDocument();
});

test('规则 3：过滤框 placeholder 渲染；不给 searchKeys 时不渲染过滤框', () => {
    const { unmount } = render(
        <ListTable rows={ROWS} columns={COLUMNS} rowKey="code" searchKeys="name" searchPlaceholder="按名称过滤" />
    );
    expect(screen.getByPlaceholderText('按名称过滤')).toBeInTheDocument();
    unmount();

    render(<ListTable rows={ROWS} columns={COLUMNS} rowKey="code" />);
    expect(screen.queryByPlaceholderText('过滤')).not.toBeInTheDocument();
});

test('规则 4：空数据渲染 EmptyState 而不是 antd 默认空图；行动按钮真可点', async () => {
    const onAction = vi.fn();
    const user = userEvent.setup();
    render(
        <ListTable
            rows={[]}
            columns={COLUMNS}
            rowKey="code"
            searchKeys="name"
            emptyTitle="还没有术语"
            emptyDescription="蓝图的第 6 段缺口信号"
            emptyActionText="去登记"
            emptyOnAction={onAction}
        />
    );
    expect(screen.getByText('还没有术语')).toBeInTheDocument();
    expect(screen.getByText('蓝图的第 6 段缺口信号')).toBeInTheDocument();
    expect(screen.queryByText('No data')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', {name: '去登记'}));
    expect(onAction).toHaveBeenCalledTimes(1);
});

test('有数据时渲染行内容', () => {
    render(<ListTable rows={ROWS} columns={COLUMNS} rowKey="code" searchKeys="name" />);
    expect(screen.getByText('智能客服')).toBeInTheDocument();
    expect(screen.getByText('C-1')).toBeInTheDocument();
});

test('过滤框与 cardExtra（动作按钮）同时给时两个都在，不二选一', () => {
    render(
        <ListTable
            rows={ROWS}
            columns={COLUMNS}
            rowKey="code"
            searchKeys="name"
            searchPlaceholder="按名称过滤"
            cardExtra={<button type="button">新增</button>}
        />
    );
    expect(screen.getByPlaceholderText('按名称过滤')).toBeInTheDocument();
    expect(screen.getByRole('button', {name: '新增'})).toBeInTheDocument();
});
