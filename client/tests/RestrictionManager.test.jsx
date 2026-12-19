import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import RestrictionManager from '../src/components/RestrictionManager';

describe('RestrictionManager', () => {
  const participants = [
    { userId: 'u1', displayName: 'Sumit', status: 'ACTIVE' },
    { userId: 'u2', displayName: 'Priya', status: 'ACTIVE' },
    { userId: 'u3', displayName: 'Rahul', status: 'ACTIVE' },
  ];

  it('groups mutual rules into one row, deletes both directions, and warns on impossible rules', async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const restrictions = [
      { restrictionId: 'u1#u2', giverId: 'u1', receiverId: 'u2' },
      { restrictionId: 'u2#u1', giverId: 'u2', receiverId: 'u1' },
      { restrictionId: 'u1#u3', giverId: 'u1', receiverId: 'u3' },
    ];

    render(
      <RestrictionManager
        participants={participants}
        restrictions={restrictions}
        locked={false}
        onAdd={vi.fn()}
        onDelete={onDelete}
      />
    );

    // Mutual u1<->u2 grouped into one row with Mutual badge
    expect(screen.getByText('Mutual')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /remove exclusion rule/i })).toHaveLength(2);

    // Live feasibility check flags Sumit having 0 allowed recipients (u1#u2 and u1#u3 blocked)
    expect(screen.getByRole('alert')).toHaveTextContent(/sumit has no allowed recipients/i);

    // Removing the mutual rule calls onDelete for both u1#u2 and u2#u1
    fireEvent.click(screen.getAllByRole('button', { name: /remove exclusion rule/i })[0]);
    await waitFor(() => {
      expect(onDelete).toHaveBeenCalledWith('u1#u2');
      expect(onDelete).toHaveBeenCalledWith('u2#u1');
    });
  });
});
