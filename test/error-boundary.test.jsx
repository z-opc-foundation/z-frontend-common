/**
 * ErrorBoundary（兜底错误边界，0.1.1 契约）行为测试。
 *
 * 以前没测过；vitest + jsdom 后可以真渲染真崩：
 *   - 子组件 render 抛错 → 边界兜住，落 antd Result「页面出错了」+ 错误 message
 *   - 点「重试」清内部态并回调 onReset，子组件有机会重挂
 *   - 子组件健康时不包一层
 *
 * 运行：npm test（= vitest run）
 */
import { test, beforeEach, vi, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import ErrorBoundary from '../src/components/ErrorBoundary/index.jsx';

function Bomb({ shouldThrow }) {
    if (shouldThrow) throw new Error('boom-xyz');
    return <div>健康内容</div>;
}

// React 会在控制台打 caught error 的 error 日志，测试期静音避免噪音
beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
});

test('子组件健康时不包一层，直接渲染 children', () => {
    render(<ErrorBoundary><Bomb shouldThrow={false} /></ErrorBoundary>);
    expect(screen.getByText('健康内容')).toBeInTheDocument();
});

test('子组件 render 崩了 → 落「页面出错了」兜底，透出错误 message', async () => {
    render(<ErrorBoundary><Bomb shouldThrow /></ErrorBoundary>);
    expect(await screen.findByText('页面出错了')).toBeInTheDocument();
    expect(document.body.textContent).toContain('boom-xyz');
    expect(screen.queryByText('健康内容')).not.toBeInTheDocument();
});

test('点「重试」清兜底态 + 回调 onReset，配合宿主换上健康子树可恢复', async () => {
    const onReset = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
        <ErrorBoundary onReset={onReset}><Bomb shouldThrow /></ErrorBoundary>
    );
    await screen.findByText('页面出错了');

    // 宿主先修好子树（真实用法：onReset 里换数据/换组件），边界此时仍显示兜底
    rerender(<ErrorBoundary onReset={onReset}><Bomb shouldThrow={false} /></ErrorBoundary>);
    expect(screen.getByText('页面出错了')).toBeInTheDocument();

    // 点「重试」清兜底态 → 健康子树露出
    await user.click(screen.getByRole('button', { name: /重\s*试/ }));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByText('健康内容')).toBeInTheDocument();
    expect(screen.queryByText('页面出错了')).not.toBeInTheDocument();
});
