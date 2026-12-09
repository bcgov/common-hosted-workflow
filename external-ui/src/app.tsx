import { Routes, Route, Navigate, useParams } from 'react-router';
import { AppLayout } from './layouts/app-layout';
import { Home } from './pages/home';
import { Workflows } from './pages/workflows';
import { AccessRequest } from './pages/access-request';
import { AccessRequests } from './pages/access-requests';
import { WorkflowInteraction } from './pages/workflow-interaction';
import { ActionDetail } from './pages/action-detail';
import { ActionDetailNoAccess, ActionDetailSignedOut } from './components/wil/action-detail-screens';
import { Projects } from './pages/projects';
import { ProjectDetail } from './pages/project-detail';
import { useAuthUser, usePermissions, useSessionLoading } from './state/session';
import { PermissionRoute } from './components/permission-route';
import { SignedOutScreen } from './components/signed-out-screen';
import { buildWilTabPath } from './lib/wil-links';

function AccessRequestRoute() {
  const permissions = usePermissions();
  const user = useAuthUser();
  const isLoading = useSessionLoading();
  const canRequestAccess = permissions?.canRequestAccess ?? false;

  if (isLoading) {
    return null;
  }

  // Keep the URL for signed-out visitors so they return here after signing in.
  if (!user) {
    return <SignedOutScreen />;
  }

  if (!canRequestAccess) {
    return <Navigate to="/" replace />;
  }

  return <AccessRequest />;
}

/** `/workflow-interaction/<tenant-id>` has no tab: default to the actions tab. */
function WilTenantRedirect() {
  const { tenantId = '' } = useParams();
  return <Navigate to={buildWilTabPath(tenantId, 'actions')} replace />;
}

export function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/workflows"
          element={
            <PermissionRoute permissionKey="canViewWorkflows">
              <Workflows />
            </PermissionRoute>
          }
        />
        <Route path="/access-request" element={<AccessRequestRoute />} />
        <Route path="/access-requests" element={<AccessRequests />} />
        <Route
          path="/workflow-interaction"
          element={
            <PermissionRoute permissionKey="canManageWil">
              <WorkflowInteraction />
            </PermissionRoute>
          }
        />
        <Route
          path="/workflow-interaction/:tenantId"
          element={
            <PermissionRoute permissionKey="canManageWil">
              <WilTenantRedirect />
            </PermissionRoute>
          }
        />
        <Route
          path="/workflow-interaction/:tenantId/:tab"
          element={
            <PermissionRoute permissionKey="canManageWil">
              <WorkflowInteraction />
            </PermissionRoute>
          }
        />
        <Route
          path="/workflow-interaction/tenants/:tenantId/actions/:actionId"
          element={
            <PermissionRoute
              permissionKey="canManageWil"
              signedOut={<ActionDetailSignedOut />}
              noAccess={<ActionDetailNoAccess />}
            >
              <ActionDetail />
            </PermissionRoute>
          }
        />
        <Route
          path="/projects"
          element={
            <PermissionRoute permissionKey="canManageProject">
              <Projects />
            </PermissionRoute>
          }
        />
        <Route
          path="/projects/:projectId"
          element={
            <PermissionRoute permissionKey="canManageProject">
              <ProjectDetail />
            </PermissionRoute>
          }
        />
      </Routes>
    </AppLayout>
  );
}
