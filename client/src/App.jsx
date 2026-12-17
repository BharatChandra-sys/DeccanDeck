import { Link, Route, Routes } from 'react-router';
import { AppLayout } from './components/AppLayout.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { Notification } from './components/Notification.jsx';
import { OfflineBanner } from './components/OfflineBanner.jsx';
import { AuthPage } from './features/auth/AuthPage.jsx';
import { DashboardPage } from './features/dashboard/DashboardPage.jsx';
import { GithubPage } from './features/github/GithubPage.jsx';
import { BoardPage } from './features/issues/BoardPage.jsx';
import { IssueListPage } from './features/issues/IssueListPage.jsx';
import { IssuePage } from './features/issues/IssuePage.jsx';
import { NewIssuePage } from './features/issues/NewIssuePage.jsx';
import { ActivityPage } from './features/projects/ActivityPage.jsx';
import { ProjectLayout } from './features/projects/ProjectLayout.jsx';
import { ProjectSettingsPage } from './features/projects/ProjectSettingsPage.jsx';
import { ProjectsPage } from './features/projects/ProjectsPage.jsx';

function NotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <Link to="/" className="text-accent underline">
        Go to your projects
      </Link>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <OfflineBanner />
      <Notification />
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route element={<AppLayout />}>
          <Route index element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="issues" element={<IssueListPage />} />
            <Route path="issues/new" element={<NewIssuePage />} />
            <Route path="issues/:issueId" element={<IssuePage />} />
            <Route path="board" element={<BoardPage />} />
            <Route path="activity" element={<ActivityPage />} />
            <Route path="github" element={<GithubPage />} />
            <Route path="settings" element={<ProjectSettingsPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}
