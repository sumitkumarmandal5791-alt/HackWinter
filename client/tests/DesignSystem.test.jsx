import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { Gift } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
} from '../src/components/common';
import PublicLayout from '../src/layouts/PublicLayout';
import AppLayout from '../src/layouts/AppLayout';
import Snowfall from '../src/components/animations/Snowfall';

vi.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({
    user: { userId: 'u-1', email: 'sumit@example.com', name: 'Sumit' },
    isConfigured: true,
    logout: vi.fn(),
  }),
}));

describe('Frontend Step 1: Design system & layouts', () => {
  it('renders common SaaS UI primitives with accessible attributes', () => {
    const onClose = vi.fn();
    render(
      <div>
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Winter Exchange</CardTitle>
              <CardDescription>Gift exchange summary</CardDescription>
            </div>
            <Badge tone="forest">OPEN</Badge>
          </CardHeader>
          <Input id="budget" label="Gift Budget" error="Must be positive" />
          <Alert tone="error">Impossible constraints detected.</Alert>
          <Button variant="festive" loading>
            Run Draw
          </Button>
          <EmptyState
            icon={Gift}
            title="No events yet"
            description="Create your first Secret Santa event."
          />
        </Card>
        <Modal open title="Confirm Action" onClose={onClose}>
          <p>Modal content</p>
        </Modal>
      </div>
    );

    expect(screen.getByText('Winter Exchange')).toBeInTheDocument();
    expect(screen.getByText('OPEN')).toBeInTheDocument();
    expect(screen.getByLabelText('Gift Budget')).toHaveAttribute('aria-invalid', 'true');
    const alerts = screen.getAllByRole('alert');
    expect(alerts[0]).toHaveTextContent('Must be positive');
    expect(alerts[1]).toHaveTextContent('Impossible constraints detected.');
    expect(screen.getByRole('button', { name: /run draw/i })).toBeDisabled();
    expect(screen.getByText('No events yet')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close dialog/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders PublicLayout and AppLayout with responsive navigation', () => {
    render(
      <MemoryRouter>
        <PublicLayout>
          <p>Public body</p>
        </PublicLayout>
        <AppLayout>
          <p>App body</p>
        </AppLayout>
      </MemoryRouter>
    );

    expect(screen.getByText('Public body')).toBeInTheDocument();
    expect(screen.getByText('App body')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /application navigation/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open menu/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /secret santa sorted/i })).toHaveAttribute('href', '/');

    const { container } = render(<Snowfall desktopCount={10} mobileCount={6} />);
    expect(container.querySelectorAll('span').length).toBeLessThanOrEqual(10);
  });
});
