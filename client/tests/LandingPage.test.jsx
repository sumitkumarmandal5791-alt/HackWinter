import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import Layout from '../src/components/Layout';
import LandingPage from '../src/pages/LandingPage';

vi.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({ user: null, isConfigured: true, logout: vi.fn() }),
}));

describe('Full-page background and LandingPage', () => {
  it('applies the Secret Santa image as the full-page background in Layout', () => {
    render(
      <MemoryRouter>
        <Layout>
          <LandingPage />
        </Layout>
      </MemoryRouter>
    );

    const pageWrapper = screen.getByTestId('app-page-background');
    expect(pageWrapper.style.backgroundImage).toContain('secret-santa-hero');
    expect(screen.getByRole('link', { name: /create secret santa/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /join/i })).toBeInTheDocument();
  });
});
