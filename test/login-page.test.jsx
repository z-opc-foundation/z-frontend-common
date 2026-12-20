/**
 * LoginPage（lead 008 §16 统一登录页）行为测试 —— mockAuth / 真实 API 双模式。
 *
 * 此前完全没测过；vitest + jsdom 后真渲染真提交：
 *   - 表单校验：空提交出「请输入用户名 / 请输入密码」
 *   - mockAuth：错误凭据报错不落 token；正确凭据写 localStorage 并回调 onSuccess
 *   - 真实 API：POST loginApi 成功写返回的 token；失败透出后端 message
 *
 * 运行：npm test（= vitest run）
 */
import { test, beforeEach, vi, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from '../src/components/LoginPage/index.jsx';

// LoginPage 只用到 request.post；axios 实例不出网
vi.mock('../src/services/request.js', () => ({
    request: { post: vi.fn() },
    createRequest: vi.fn(() => ({ post: vi.fn() })),
    unwrapResponse: vi.fn(),
}));

import { request } from '../src/services/request.js';

const fillAndSubmit = async (user, scope, username, password) => {
    if (username) await user.type(within(scope).getByPlaceholderText('用户名'), username);
    if (password) await user.type(within(scope).getByPlaceholderText('密码'), password);
    await user.click(within(scope).getByRole('button', { name: '登 录' }));
};

beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
});

test('空提交触发必填校验（请输入用户名 / 请输入密码）', async () => {
    const user = userEvent.setup();
    const { container } = render(<LoginPage />);
    await fillAndSubmit(user, container, '', '');
    expect(await screen.findByText('请输入用户名')).toBeInTheDocument();
    expect(screen.getByText('请输入密码')).toBeInTheDocument();
    expect(request.post).not.toHaveBeenCalled();
});

test('mockAuth：卡片上有 mock 模式提示；错误凭据报错、不落 token、不回调', async () => {
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
        <LoginPage
            mockAuth={{ username: 'admin', password: '123456', user: { name: '管理员', role: 'admin' } }}
            onSuccess={onSuccess}
        />
    );
    expect(await screen.findByText(/Mock 模式：用户名 admin/)).toBeInTheDocument();

    await fillAndSubmit(user, container, 'admin', 'wrong-pass');
    await vi.waitFor(() => expect(document.body.textContent).toContain('用户名或密码错误'));
    expect(onSuccess).not.toHaveBeenCalled();
    expect(localStorage.getItem('token')).toBeNull();
});

test('mockAuth：正确凭据写 token + userInfo 并回调 onSuccess（不跳转）', async () => {
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
        <LoginPage
            mockAuth={{ username: 'admin', password: '123456', user: { name: '管理员', role: 'admin' } }}
            onSuccess={onSuccess}
        />
    );
    await fillAndSubmit(user, container, 'admin', '123456');
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(onSuccess).toHaveBeenCalledWith({ name: '管理员', role: 'admin' });
    expect(localStorage.getItem('token')).toBe('mock-admin');
    expect(JSON.parse(localStorage.getItem('userInfo'))).toEqual({ name: '管理员', role: 'admin' });
});

test('真实 API：登录成功写返回的 token 与 user 并回调 onSuccess', async () => {
    request.post.mockResolvedValueOnce({ token: 'jwt-abc', user: { name: '真用户' } });
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<LoginPage loginApi="/auth/login" onSuccess={onSuccess} />);

    await fillAndSubmit(user, container, 'zifang', 'secret');
    expect(request.post).toHaveBeenCalledWith('/auth/login', { username: 'zifang', password: 'secret' });
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(onSuccess).toHaveBeenCalledWith({ token: 'jwt-abc', user: { name: '真用户' } });
    expect(localStorage.getItem('token')).toBe('jwt-abc');
    expect(JSON.parse(localStorage.getItem('userInfo')).name).toBe('真用户');
});

test('真实 API：后端失败透出业务 message；返回缺 token 时报「未获取到 token」', async () => {
    const user = userEvent.setup();

    request.post.mockRejectedValueOnce({
        response: { data: { message: '验证码错误' } },
    });
    const first = render(<LoginPage onSuccess={vi.fn()} />);
    await fillAndSubmit(user, first.container, 'zifang', 'bad');
    await vi.waitFor(() => expect(document.body.textContent).toContain('验证码错误'));

    request.post.mockResolvedValueOnce({ message: 'ok' });
    const second = render(<LoginPage onSuccess={vi.fn()} />);
    await fillAndSubmit(user, second.container, 'zifang', 'x');
    await vi.waitFor(() => expect(document.body.textContent).toContain('未获取到 token'));
});
