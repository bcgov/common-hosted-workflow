import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { ActionDetailHeader } from '../../../src/components/action-handlers/action-detail-header';
import type { WilActionItem } from '../../../src/services/backend/wil';

const action = {
  id: '2a1233a8-55b1-444b-8bd4-51d974c942f6',
  actionType: 'getapproval',
  actionTitle: 'Sample wait on event',
  actorId: 'Reviewer',
  status: 'completed',
  priority: 'critical',
} as WilActionItem;

function renderHeader(fullPageTo?: string) {
  return render(
    <MemoryRouter>
      <ActionDetailHeader action={action} fullPageTo={fullPageTo} />
    </MemoryRouter>,
  );
}

describe('ActionDetailHeader', () => {
  it('renders "Open full page" as a real link so new-tab gestures work natively', () => {
    renderHeader('/workflow-interaction/tenants/t1/actions/a1');
    expect(screen.getByRole('link', { name: /Open full page/ })).toHaveAttribute(
      'href',
      '/workflow-interaction/tenants/t1/actions/a1',
    );
  });

  it('omits the link when there is no full-page target', () => {
    renderHeader();
    expect(screen.queryByRole('link', { name: /Open full page/ })).not.toBeInTheDocument();
  });

  it('shows status, Critical, type, short id and assignee', () => {
    renderHeader();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.getByText('#42f6')).toBeInTheDocument();
    expect(screen.getByText('Assigned to Reviewer')).toBeInTheDocument();
  });
});
