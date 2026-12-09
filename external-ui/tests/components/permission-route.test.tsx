import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { PermissionRoute } from '../../src/components/permission-route';

const state = vi.hoisted(() => ({
  user: null as { email: string } | null,
  permissions: null as Record<string, boolean> | null,
  isLoading: false,
}));

vi.mock('../../src/components/signed-out-screen', () => ({ SignedOutScreen: () => <p>default sign in</p> }));
vi.mock('../../src/state/session', () => ({
  useAuthUser: () => state.user,
  usePermissions: () => state.permissions,
  useSessionLoading: () => state.isLoading,
}));

function renderRoute(props: Partial<React.ComponentProps<typeof PermissionRoute>> = {}) {
  return render(
    <MemoryRouter initialEntries={['/protected']}>
      <Routes>
        <Route path="/" element={<p>home</p>} />
        <Route
          path="/protected"
          element={
            <PermissionRoute permissionKey="canManageWil" {...props}>
              <p>protected content</p>
            </PermissionRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PermissionRoute', () => {
  beforeEach(() => {
    state.user = null;
    state.permissions = null;
    state.isLoading = false;
  });

  it('renders nothing while the session loads', () => {
    state.isLoading = true;
    const { container } = renderRoute({ signedOut: <p>sign in</p> });
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the sign-in screen in place (URL kept) for signed-out users by default', () => {
    renderRoute();
    expect(screen.getByText('default sign in')).toBeInTheDocument();
    expect(screen.queryByText('home')).not.toBeInTheDocument();
  });

  it('keeps the URL and shows the signed-out fallback when provided (deep links)', () => {
    renderRoute({ signedOut: <p>sign in</p> });
    expect(screen.getByText('sign in')).toBeInTheDocument();
    expect(screen.queryByText('default sign in')).not.toBeInTheDocument();
  });

  it('redirects signed-in users without the permission by default', () => {
    state.user = { email: 'me@gov.bc.ca' };
    state.permissions = { canManageWil: false };
    renderRoute({ signedOut: <p>sign in</p>, noAccess: undefined });
    expect(screen.getByText('home')).toBeInTheDocument();
  });

  it('shows the no-access fallback to signed-in users without the permission', () => {
    state.user = { email: 'me@gov.bc.ca' };
    state.permissions = { canManageWil: false };
    renderRoute({ signedOut: <p>sign in</p>, noAccess: <p>no access</p> });
    expect(screen.getByText('no access')).toBeInTheDocument();
  });

  it('renders children when permitted', () => {
    state.user = { email: 'me@gov.bc.ca' };
    state.permissions = { canManageWil: true };
    renderRoute({ signedOut: <p>sign in</p>, noAccess: <p>no access</p> });
    expect(screen.getByText('protected content')).toBeInTheDocument();
  });
});
