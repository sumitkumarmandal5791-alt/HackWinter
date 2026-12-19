import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AuthPage from '../src/pages/AuthPage';

const mockLogin = vi.fn();
const mockRegister = vi.fn();
const mockRequestPasswordReset = vi.fn();

vi.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({
    isConfigured: true,
    login: mockLogin,
    register: mockRegister,
    confirmRegistration: vi.fn(),
    resendCode: vi.fn(),
    requestPasswordReset: mockRequestPasswordReset,
    confirmPasswordReset: vi.fn(),
  }),
}));

describe('AuthPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders vintage telephone & typewriter showcase, switches modes, toggles password visibility, and validates confirm password', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/auth']}>
        <AuthPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /vintage rotary telephone dial/i }).length).toBeGreaterThan(0);

    // Show/hide password toggle works
    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    // Remember me stores email preference cleanly on submit
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'sumit@example.com' },
    });
    fireEvent.change(passwordInput, { target: { value: 'Holiday2026' } });
    fireEvent.click(screen.getByLabelText(/remember me/i));
    mockLogin.mockResolvedValue({});
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('sumit@example.com', 'Holiday2026');
    });
    expect(localStorage.getItem('secret_santa_remembered_email')).toBe('sumit@example.com');

    // Switch to Create Account and verify confirm-password validation
    fireEvent.click(screen.getByRole('tab', { name: /create account/i }));
    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Sumit' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Holiday2026' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Mismatch1' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();

    // Forgot password mode still reachable cleanly
    fireEvent.click(screen.getByRole('tab', { name: /sign in/i }));
    fireEvent.click(screen.getByRole('button', { name: /forgot password\?/i }));
    expect(screen.getByRole('heading', { name: /reset your password/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send reset code/i })).toBeInTheDocument();

    unmount();
  });
});
