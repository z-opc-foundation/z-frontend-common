/**
 * useListFilter / filterRows 行为测试（lead 008 §2 强制规则 3 的客户端过滤口径）。
 *
 * 纯函数断言沿用原口径；hook 层用 @testing-library/react 的 renderHook 真跑
 * （此前「本仓没有测试框架」只能测纯函数，现在 hook 也能直接钉）。
 *
 * 关注的是「口径会不会悄悄变」：
 *   - 大小写不敏感
 *   - 多字段或匹配
 *   - null/undefined 字段不参与匹配（否则 String(null)="null" 会误命中每一行）
 *   - 空关键字原样返回（不过滤）
 *
 * 运行：npm test（= vitest run）
 */
import { test, describe } from 'vitest';
import assert from 'node:assert/strict';
import { renderHook, act } from '@testing-library/react';
import { filterRows, useListFilter, default as useListFilterDefault } from '../src/components/ui/useListFilter.js';

const ROWS = [
    {id: 'P-001', name: '智能客服', owner: 'alice', remark: null},
    {id: 'P-002', name: '风控引擎', owner: 'bob', remark: undefined},
    {id: 'P-003', name: '风控看板', owner: 'alice', remark: 'null'},
];

test('空关键字原样返回，不做任何过滤', () => {
    assert.equal(filterRows(ROWS, 'id,name', ''), ROWS);
    assert.equal(filterRows(ROWS, 'id,name', '   '), ROWS);
});

test('大小写不敏感', () => {
    assert.deepEqual(filterRows(ROWS, 'id', 'p-001').map(r => r.id), ['P-001']);
    assert.deepEqual(filterRows(ROWS, 'owner', 'ALICE').map(r => r.id), ['P-001', 'P-003']);
});

test('多字段「或」匹配：任一字段命中即保留', () => {
    assert.deepEqual(filterRows(ROWS, 'id,name', '003').map(r => r.id), ['P-003']);
    // owner 也要能被搜到 —— 调用方声明的字段集决定搜索面
    assert.deepEqual(filterRows(ROWS, 'id,name,owner', 'alice').map(r => r.id), ['P-001', 'P-003']);
    // 只声明 id,name 时，owner 里的内容不该被搜到（搜索面由调用方控制）
    assert.deepEqual(filterRows(ROWS, 'id,name', 'alice'), []);
});

test('null / undefined 字段不参与匹配（否则 "null" 会误命中每一行）', () => {
    // 只有 P-003 的 remark 是字符串 "null"，前两行的 remark 是 null/undefined
    assert.deepEqual(filterRows(ROWS, 'remark', 'null').map(r => r.id), ['P-003']);
});

test('数组形式的 keys 与逗号分隔字符串等价', () => {
    assert.deepEqual(
        filterRows(ROWS, ['id', 'name'], '客服').map(r => r.id),
        filterRows(ROWS, 'id,name', '客服').map(r => r.id),
    );
});

test('非数组入参不炸（返回空数组）', () => {
    assert.deepEqual(filterRows(null, 'id', 'x'), []);
    assert.deepEqual(filterRows(undefined, 'id', ''), []);
});

test('keys 为空串时不过滤（宁可不筛，也不要把整张表筛空）', () => {
    assert.equal(filterRows(ROWS, '', 'x').length, ROWS.length);
    assert.equal(filterRows(ROWS, [], 'x').length, ROWS.length);
});

test('导出了 hook 本体', () => {
    assert.equal(typeof useListFilter, 'function');
    assert.equal(useListFilterDefault, useListFilter);
});

describe('hook 层（renderHook 真跑 useState/useMemo）', () => {
    test('setKeyword 后 filtered 跟着变，reset 清空回全量', () => {
        const { result } = renderHook(() => useListFilter(ROWS, 'id,name'));
        assert.equal(result.current.keyword, '');
        assert.equal(result.current.filtered.length, 3);

        act(() => result.current.setKeyword('风控'));
        assert.equal(result.current.keyword, '风控');
        assert.deepEqual(result.current.filtered.map(r => r.id), ['P-002', 'P-003']);

        act(() => result.current.reset());
        assert.equal(result.current.keyword, '');
        assert.equal(result.current.filtered.length, 3);
    });

    test('rows 引用变化会重算过滤（useMemo 依赖跟 rows 走）', () => {
        const { result, rerender } = renderHook(({ rows }) => useListFilter(rows, 'name'), {
            initialProps: { rows: ROWS },
        });
        act(() => result.current.setKeyword('客服'));
        assert.deepEqual(result.current.filtered.map(r => r.id), ['P-001']);

        rerender({ rows: [ROWS[0]] });
        assert.deepEqual(result.current.filtered.map(r => r.id), ['P-001']);
        rerender({ rows: [ROWS[1]] });
        assert.deepEqual(result.current.filtered.map(r => r.id), []);
    });

    test('keys 用字面量数组传参时 memo 不失效（引用稳定归一化）', () => {
        // 每次 rerender 都传新数组实例，过滤结果必须依然正确 ——
        // 若 keys 归一化失效，依赖每次不等只会多算（结果仍对），真正要防的是
        // keySig 参与依赖后结果与字符串口径不一致。
        const { result, rerender } = renderHook(({ keys }) => useListFilter(ROWS, keys), {
            initialProps: { keys: ['id', 'name'] },
        });
        act(() => result.current.setKeyword('003'));
        assert.deepEqual(result.current.filtered.map(r => r.id), ['P-003']);
        rerender({ keys: ['id', 'name'] });
        assert.deepEqual(result.current.filtered.map(r => r.id), ['P-003']);
    });
});
