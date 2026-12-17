import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AccessRequest } from '@/pages/access-request';
import { createAccessRequest, getMyAccessRequest } from '@/services/backend/access-requests';

vi.mock('@/services/backend/access-requests', () => ({
  createAccessRequest: vi.fn(),
  getMyAccessRequest: vi.fn(),
}));

vi.mock('@/services/backend/axios', async () => {
  const actual = await vi.importActual<typeof import('@/services/backend/axios')>('@/services/backend/axios');
  return { ...actual, getStoredAppToken: vi.fn(() => 'token') };
});

vi.mock('@/state/session', () => ({
  useAuthUser: () => ({ email: 'me@gov.bc.ca' }),
  useSessionLoading: () => false,
}));

const createMock = vi.mocked(createAccessRequest);
const getMyMock = vi.mocked(getMyAccessRequest);

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AccessRequest />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AccessRequest form validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getMyMock.mockResolvedValue({ accessRequest: null });
    createMock.mockResolvedValue({
      accessRequest: {
        id: 'req-1',
        requesterEmail: 'me@gov.bc.ca',
        justification: 'I need workflow access',
        status: 'pending',
        reviewerEmail: null,
        reviewerN8nUserId: null,
        denyReason: null,
        createdAt: '2026-12-17T00:00:00.000Z',
        updatedAt: '2026-12-17T00:00:00.000Z',
      },
    });
  });

  it('shows no validation errors on first render', async () => {
    renderPage();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(await screen.findByLabelText(/Justification/i)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('blocks an empty submit, marks the textarea invalid and sends nothing', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByLabelText(/Justification/i);

    await user.click(screen.getByRole('button', { name: 'Submit Request' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Justification is required and must be at least 10 characters.',
    );
    expect(screen.getByLabelText(/Justification/i)).toHaveAttribute('aria-invalid', 'true');
    expect(createMock).not.toHaveBeenCalled();
  });

  it('blocks a 9-character justification the same way', async () => {
    const user = userEvent.setup();
    renderPage();
    const textarea = await screen.findByLabelText(/Justification/i);

    await user.type(textarea, 'too short');
    await user.click(screen.getByRole('button', { name: 'Submit Request' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Justification is required and must be at least 10 characters.',
    );
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(createMock).not.toHaveBeenCalled();
  });

  it('shows the error when the empty field is blurred', async () => {
    const user = userEvent.setup();
    renderPage();
    const textarea = await screen.findByLabelText(/Justification/i);

    await user.click(textarea);
    await user.tab();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Justification is required and must be at least 10 characters.',
    );
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(createMock).not.toHaveBeenCalled();
  });

  it('clears the error when the text is corrected', async () => {
    const user = userEvent.setup();
    renderPage();
    const textarea = await screen.findByLabelText(/Justification/i);

    await user.click(screen.getByRole('button', { name: 'Submit Request' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    await user.type(textarea, 'I need access');
    await user.tab();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    // Field only marks invalid controls; a valid textarea carries no aria-invalid.
    expect(textarea).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('submits the trimmed justification and shows the success state', async () => {
    const user = userEvent.setup();
    renderPage();
    const textarea = await screen.findByLabelText(/Justification/i);

    await user.type(textarea, '  I need workflow access  ');
    await user.click(screen.getByRole('button', { name: 'Submit Request' }));

    expect(createMock).toHaveBeenCalledWith('I need workflow access');
    expect(await screen.findByRole('heading', { name: 'Request Submitted' })).toBeInTheDocument();
  });
});
