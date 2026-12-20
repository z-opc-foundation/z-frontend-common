/**
 * PagedTable（服务端分页变体）的 §2 合规行为测试。
 *
 * 断言分层（口径沿用，工具升级）：
 *   - **行为层**（新增，vitest + jsdom 真渲染）：mount 即 load(1,10)、翻页/刷新/重试
 *     真触发 load、showTotal 两支文案在有数据时真的渲染出来、失败落 ErrorState。
 *     此前 SSR 下 useEffect 不跑、分页块在空数据时整块不渲染，这些行为全部测不到。
 *   - **源码层**：`pageSizeOptions` 的选项列表在 antd 的下拉里（懒渲染），
 *     源码层钉住；「尺子的牙口」变异自检沿用。
 *
 * 运行：npm test（= vitest run）
 */
import { test, vi, expect } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PagedTable, { PAGED_TOTAL_TEXT } from '../src/components/ui/PagedTable.jsx';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGED_TABLE_SRC = path.join(REPO_ROOT, 'src', 'components', 'ui', 'PagedTable.jsx');

const COLUMNS = [{title: '名称', dataIndex: 'name', key: 'name'}];
const readSrc = () => fs.readFileSync(PAGED_TABLE_SRC, 'utf8');

test('ui 扁平桶导出了 PagedTable', () => {
    const ui = fs.readFileSync(path.join(REPO_ROOT, 'src/components/ui/index.js'), 'utf8');
    assert.match(ui, /PagedTable/);
});

test('规则 2：分页四件套在源码里逐项声明（pageSizeOptions 只能源码层断言）', () => {
    const src = readSrc();
    assert.match(src, /showSizeChanger:\s*true/, 'showSizeChanger 未声明');
    assert.match(src, /showTotal:/, 'showTotal 未声明');
    assert.match(src, /pageSize:\s*page\.size/, 'pageSize 未声明');
    assert.match(src, /pageSizeOptions:\s*\[[^\]]*\]/, 'pageSizeOptions 未声明');
    const m = src.match(/pageSizeOptions:\s*\[([^\]]*)\]/);
    assert.ok(m, 'pageSizeOptions 取不到');
    const opts = m[1].split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    assert.deepEqual(opts, ['10', '20', '50', '100'], `pageSizeOptions 选项集不对：${opts.join(',')}`);
});

test('规则 2：showTotal 的两支文案口径固定（提成纯函数才测得到）', () => {
    assert.equal(PAGED_TOTAL_TEXT.known(37), '共 37 条');
    assert.equal(PAGED_TOTAL_TEXT.unknown(12), '本页 12 条（接口 total 未返回有效值）');
    const src = readSrc();
    assert.match(src, /showTotal:[\s\S]{0,200}PAGED_TOTAL_TEXT\.known/, 'showTotal 没走 PAGED_TOTAL_TEXT.known');
    assert.match(src, /showTotal:[\s\S]{0,300}PAGED_TOTAL_TEXT\.unknown/, 'showTotal 没走 PAGED_TOTAL_TEXT.unknown');
});

test('尺子的牙口：把源码里的 pageSizeOptions 删掉，判定必须判红', () => {
    const real = readSrc();
    const broken = real.replace(/^\s*pageSizeOptions:\s*\[[^\]]*\],\s*$/m, '');
    assert.notEqual(broken, real, '变异没改动源码（尺子测不到自己）');
    assert.doesNotMatch(broken, /pageSizeOptions:\s*\[[^\]]*\]/, '变异后尺子竟然没判红');
    assert.match(real, /pageSizeOptions:\s*\[[^\]]*\]/, '真实源码反而不合规');
});

/* ------------------------------------------------------------------ *
 * 行为层（此前 SSR 下不可测）
 * ------------------------------------------------------------------ */

test('mount 即 load(1,10)，records + total 渲染成行与「共 N 条」', async () => {
    const load = vi.fn(async () => ({
        records: [{id: 1, name: '网关A'}, {id: 2, name: '网关B'}],
        total: 37,
    }));
    render(<PagedTable title="实例" load={load} columns={COLUMNS} />);
    expect(await screen.findByText('网关A')).toBeInTheDocument();
    expect(screen.getByText('网关B')).toBeInTheDocument();
    expect(screen.getByText('共 37 条')).toBeInTheDocument();
    expect(load).toHaveBeenCalledWith(1, 10);
});

test('load 返回裸数组时按数组长度计总数', async () => {
    const load = vi.fn(async () => [{id: 1, name: '甲'}, {id: 2, name: '乙'}, {id: 3, name: '丙'}]);
    render(<PagedTable title="实例" load={load} columns={COLUMNS} />);
    await screen.findByText('丙');
    expect(screen.getByText('共 3 条')).toBeInTheDocument();
});

test('total 无效（0）但 records 有值时，显式标「本页 N 条」不装死', async () => {
    // z-meta 分页 count 缺陷的真实形态：records 有数据、total 返回 "0"
    const load = vi.fn(async () => ({records: [{id: 1, name: '甲'}, {id: 2, name: '乙'}], total: '0'}));
    render(<PagedTable title="实例" load={load} columns={COLUMNS} />);
    await screen.findByText('甲');
    expect(screen.getByText('本页 2 条（接口 total 未返回有效值）')).toBeInTheDocument();
});

test('空数据渲染 EmptyState（「暂无数据 / 接口返回空列表」）', async () => {
    const load = vi.fn(async () => ({records: [], total: 0}));
    render(<PagedTable title="实例" load={load} columns={COLUMNS} />);
    expect(await screen.findByText('暂无数据')).toBeInTheDocument();
    expect(screen.getByText('接口返回空列表')).toBeInTheDocument();
    expect(screen.queryByText('No data')).not.toBeInTheDocument();
});

test('翻页真触发 load(2,10)', async () => {
    const load = vi.fn(async (current) => ({
        records: [{id: current, name: `第${current}页行`}],
        total: 37,
    }));
    const user = userEvent.setup();
    render(<PagedTable title="实例" load={load} columns={COLUMNS} />);
    await screen.findByText('第1页行');
    await user.click(document.querySelector('.ant-pagination-item-2'));
    await waitFor(() => expect(load).toHaveBeenCalledWith(2, 10));
    expect(await screen.findByText('第2页行')).toBeInTheDocument();
});

test('刷新按钮重放当前页的 load', async () => {
    const load = vi.fn(async () => ({records: [{id: 1, name: '唯一行'}], total: 1}));
    const user = userEvent.setup();
    render(<PagedTable title="实例" load={load} columns={COLUMNS} />);
    await screen.findByText('唯一行');
    expect(load).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', {name: /刷\s*新/}));
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(load).toHaveBeenLastCalledWith(1, 10);
});

test('load 抛错落 ErrorState（含后端业务 message），点「重新加载」恢复', async () => {
    const load = vi.fn()
        .mockRejectedValueOnce(Object.assign(new Error('Request failed'), {
            response: {data: {message: 'Unknown column in field list'}},
        }))
        .mockResolvedValue({records: [{id: 1, name: '恢复后的行'}], total: 1});
    const user = userEvent.setup();
    render(<PagedTable title="实例" load={load} columns={COLUMNS} />);

    // 失败：就近 ErrorState，优先透出后端业务 message
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(await screen.findByText('原因: Unknown column in field list')).toBeInTheDocument();

    // 重试恢复成正常表格
    await user.click(screen.getByRole('button', {name: /重新加载/}));
    expect(await screen.findByText('恢复后的行')).toBeInTheDocument();
});
