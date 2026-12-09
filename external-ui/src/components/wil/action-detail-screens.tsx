import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { IconBan, IconLock, IconSearch } from '@tabler/icons-react';
import { login } from '../../auth/session-actions';
import { WIL_ACTIONS_PATH } from '../../lib/wil-links';
import { Button } from '@/components/ui/button';
import { PageContainer } from '@/components/layout/page-container';
import { EmptyState } from '@/components/patterns/empty-state';
import { PageHeader } from '@/components/patterns/page-header';
import { SignedOutView } from '@/components/patterns/signed-out-view';

function ScreenFrame({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="min-h-[calc(100svh-var(--ds-header-height)-var(--ds-footer-height))] bg-surface-muted">
      <PageContainer>{children}</PageContainer>
    </div>
  );
}

const ACTIONS_LINK = (
  <Button asChild>
    <Link to={WIL_ACTIONS_PATH}>Go to my actions</Link>
  </Button>
);

/** Signed out: sign in, then `login()` returns to this exact action URL. */
export function ActionDetailSignedOut() {
  return (
    <ScreenFrame>
      <div className="space-y-6">
        <PageHeader
          title="Sign in to view this action"
          description="You were sent a link to a workflow action. Sign in and you will return to this page automatically."
        />
        <SignedOutView onSignIn={login} />
      </div>
    </ScreenFrame>
  );
}

/** Signed in without `canManageWil`. */
export function ActionDetailNoAccess() {
  return (
    <ScreenFrame>
      <EmptyState
        icon={<IconLock size={28} aria-hidden="true" />}
        title="You do not have access to workflow actions"
        description="Your account is not set up to work on workflow actions. Request access, then open the link again."
        action={
          <Button asChild>
            <Link to="/access-request">Request access</Link>
          </Button>
        }
      />
    </ScreenFrame>
  );
}

/** The tenant in the URL is not in the user's `GET /ui-api/wil/tenants` list. */
export function ActionDetailTenantUnavailable() {
  return (
    <ScreenFrame>
      <EmptyState
        icon={<IconBan size={28} aria-hidden="true" />}
        title="Tenant not available"
        description="The tenant in this link is not available to your account. Ask the tenant administrator to add you, or open one of your own tenants."
        action={ACTIONS_LINK}
      />
    </ScreenFrame>
  );
}

/**
 * Shared screen for a missing, out-of-scope or not-assigned action.
 * Deliberately identical for every case so it never reveals whether the action exists.
 */
export function ActionDetailUnavailable() {
  return (
    <ScreenFrame>
      <EmptyState
        icon={<IconSearch size={28} aria-hidden="true" />}
        title="We can't show this action"
        description="It may have been deleted, assigned to someone else, or the link is wrong."
        action={ACTIONS_LINK}
      />
    </ScreenFrame>
  );
}
