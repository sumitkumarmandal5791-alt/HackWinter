import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import AuthPage from '../src/pages/AuthPage';

const mockLogin = vi.fn();
const mockRequestPasswordReset = vi.fn();

vi.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({
    isConfigured: true,
    login: mockLogin,
    register: vi.fn(),
    confirmRegistration: vi.fn(),
    resendCode: vi.fn(),
    requestPasswordReset: mockRequestPasswordReset,
    confirmPasswordReset: vi.fn(),
  }),
}));

describe('AuthPage', () => {
  it('switches between Sign In, Create Account, and Forgot Password modes', async () => {
    render(
      <MemoryRouter initialEntries={['/auth']}>
        <AuthPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /create account/i }));
    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /sign in/i }));
    fireEvent.click(screen.getByRole('button', { name: /forgot password\?/i }));
    expect(screen.getByRole('heading', { name: /reset your password/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send reset code/i })).toBeInTheDocument();
  });
});
