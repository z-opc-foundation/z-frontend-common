/**
 * unwrapResponse 单测（vitest；node:assert 兼容沿用，断言体不变）。
 * 直接 import 源码 services/request.js —— 它只依赖 axios/antd，不涉及 JSX，可直接加载。
 */
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { unwrapResponse } from '../src/services/request.js';

test('code=200 success=true 返回 data', async () => {
    const data = unwrapResponse({ code: 200, success: true, data: { id: 1 }, message: null });
    assert.deepEqual(data, { id: 1 });
});

test('code=200 且无 success 字段视为成功（兼容旧包装）', () => {
    assert.equal(unwrapResponse({ code: 200, data: 'ok' }), 'ok');
});

test('code!==200 拒绝并透传原样 message（带业务码的新工厂）', async () => {
    await assert.rejects(
        () => Promise.resolve(unwrapResponse({ code: 400, success: false, data: null, message: '月份格式应为 yyyy-MM [month]' })),
        (err) => err instanceof Error && err.message === '月份格式应为 yyyy-MM [month]',
    );
});

test('旧版 Result.fail(String) 的「处理失败|」前缀被剥掉', async () => {
    await assert.rejects(
        () => Promise.resolve(unwrapResponse({ code: 510, success: false, data: null, message: '处理失败|参数非法' })),
        (err) => err instanceof Error && err.message === '参数非法',
    );
    await assert.rejects(
        () => Promise.resolve(unwrapResponse({ code: 510, success: false, data: null, message: '处理失败|' })),
        (err) => err instanceof Error && err.message === '请求失败',
    );
});

test('success=false 即使 code=200 也判失败', async () => {
    await assert.rejects(
        () => Promise.resolve(unwrapResponse({ code: 200, success: false, data: null, message: '业务校验失败' })),
        (err) => err instanceof Error && err.message === '业务校验失败',
    );
});

test('message 为空时回退「请求失败」', async () => {
    await assert.rejects(
        () => Promise.resolve(unwrapResponse({ code: 500, data: null })),
        (err) => err instanceof Error && err.message === '请求失败',
    );
});

test('裸数据没有 code+data 双键时原样透传', () => {
    const raw = { list: [1, 2] };
    assert.equal(unwrapResponse(raw), raw);
    assert.equal(unwrapResponse('plain'), 'plain');
    assert.equal(unwrapResponse(null), null);
});

test('String code 信封（z-boot-web-starter Result）："0" / "200" 视为成功并返回 data', () => {
    assert.deepEqual(unwrapResponse({ success: true, code: '0', message: 'success', data: { id: 7 } }), { id: 7 });
    assert.equal(unwrapResponse({ code: '200', data: 'ok' }), 'ok');
});

test('String code 信封失败：success=false 或非成功码拒绝并带原样 message', async () => {
    await assert.rejects(
        () => Promise.resolve(unwrapResponse({ success: false, code: '500', message: '系统繁忙', data: null })),
        (err) => err instanceof Error && err.message === '系统繁忙',
    );
    await assert.rejects(
        () => Promise.resolve(unwrapResponse({ success: false, code: '0', message: '业务校验失败', data: null })),
        (err) => err instanceof Error && err.message === '业务校验失败',
    );
});
