import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { RequireAuth } from './auth/RequireAuth';
import { AppLayout } from './components/AppLayout';
import { FullPageSpinner } from './components/FullPageSpinner';
import { NotFoundPage } from './pages/NotFoundPage';
import { TreesPage } from './pages/TreesPage';

// Split off the heavier screens (charts, drag and drop, phone sign-in).
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const TreeEditorPage = lazy(() => import('./pages/TreeEditorPage').then((m) => ({ default: m.TreeEditorPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));

export function App() {
  return (
    <Suspense fallback={<FullPageSpinner />}>
      {/* A new first segment must also go in src/public/routes.ts. "/" is the landing page (server/). */}
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/trees" element={<TreesPage />} />
            <Route path="/trees/:treeId" element={<TreeEditorPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            {/* Old routes from the CRA app */}
            <Route path="/home" element={<Navigate to="/trees" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
