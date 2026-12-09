import { login } from '../auth/session-actions';
import { useSessionExpired } from '../state/session';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/patterns/page-header';
import { SignedOutView } from '@/components/patterns/signed-out-view';

/**
 * Default screen for a protected route when nobody is signed in.
 *
 * It is rendered in place (no redirect), so the browser keeps the requested URL.
 * `login()` sends that URL as `returnTo`, and the server returns the user to it after sign-in.
 */
export function SignedOutScreen() {
  const expired = useSessionExpired();
  return (
    <div className="min-h-[calc(100svh-var(--ds-header-height)-var(--ds-footer-height))] bg-surface-muted">
      <PageContainer>
        <div className="space-y-6">
          <PageHeader
            title={expired ? "You've been signed out" : 'Sign in to continue'}
            description={
              expired
                ? 'Your session has ended. Please sign in again; you will return to this page automatically.'
                : 'You need to sign in to view this page. You will return here automatically after signing in.'
            }
          />
          <SignedOutView onSignIn={login} />
        </div>
      </PageContainer>
    </div>
  );
}
