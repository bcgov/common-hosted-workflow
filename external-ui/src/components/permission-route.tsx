import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useAuthUser, usePermissions, useSessionLoading } from '../state/session';
import type { Permissions } from '../services/backend/auth';
import { SignedOutScreen } from './signed-out-screen';

interface PermissionRouteProps {
  readonly permissionKey: keyof Permissions;
  readonly children: ReactNode;
  /**
   * Rendered when nobody is signed in, in place of the generic sign-in screen.
   * Either way the URL is kept (no redirect), so `login()` returns the user to it after sign-in.
   */
  readonly signedOut?: ReactNode;
  /** Rendered in place of the default redirect to `/` when a signed-in user lacks the permission. */
  readonly noAccess?: ReactNode;
}

export function PermissionRoute({ permissionKey, children, signedOut, noAccess }: PermissionRouteProps) {
  const permissions = usePermissions();
  const user = useAuthUser();
  const isLoading = useSessionLoading();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return <>{signedOut ?? <SignedOutScreen />}</>;
  }

  if (!permissions?.[permissionKey]) {
    return noAccess ? <>{noAccess}</> : <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
