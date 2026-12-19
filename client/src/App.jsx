import { Route, Routes } from 'react-router';
import { AppLayout } from './components/AppLayout.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { Notification } from './components/Notification.jsx';
import { OfflineBanner } from './components/OfflineBanner.jsx';
import {
  AccountLayout,
  AppearancePage,
  PasswordPage,
  ProfilePage,
} from './features/account/AccountPages.jsx';
import { GithubAccountPage } from './features/account/GithubAccountPage.jsx';
import { AuthPage } from './features/auth/AuthPage.jsx';
import { DashboardPage } from './features/dashboard/DashboardPage.jsx';
import { ReportsPage } from './features/dashboard/ReportsPage.jsx';
import { GithubPage } from './features/github/GithubPage.jsx';
import { HelpPage } from './features/help/HelpPage.jsx';
import { BoardPage } from './features/issues/BoardPage.jsx';
import { CalendarPage } from './features/issues/CalendarPage.jsx';
import { IssueListPage } from './features/issues/IssueListPage.jsx';
import { IssuePage } from './features/issues/IssuePage.jsx';
import { NewIssuePage } from './features/issues/NewIssuePage.jsx';
import { HomePage } from './features/my/HomePage.jsx';
import { MyIssuesPage } from './features/my/MyIssuesPage.jsx';
import { NotificationsPage } from './features/my/NotificationsPage.jsx';
import { SearchPage } from './features/my/SearchPage.jsx';
import { InvitesPage } from './features/organisations/InvitesPage.jsx';
import { JoinPage } from './features/organisations/JoinPage.jsx';
import { OrganisationHistoryPage } from './features/organisations/OrganisationHistoryPage.jsx';
import { OrganisationLayout } from './features/organisations/OrganisationLayout.jsx';
import { OrganisationProjectsPage } from './features/organisations/OrganisationProjectsPage.jsx';
import { OrganisationSettingsPage } from './features/organisations/OrganisationSettingsPage.jsx';
import { OrganisationsPage } from './features/organisations/OrganisationsPage.jsx';
import { PeoplePage } from './features/organisations/PeoplePage.jsx';
import { ActivityPage } from './features/projects/ActivityPage.jsx';
import { MembersPage } from './features/projects/MembersPage.jsx';
import { NewProjectPage } from './features/projects/NewProjectPage.jsx';
import { ProjectLayout } from './features/projects/ProjectLayout.jsx';
import { ProjectsPage } from './features/projects/ProjectsPage.jsx';
import {
  ArchivePage,
  DetailsPage,
  LabelsPage,
  SettingsLayout,
} from './features/projects/SettingsPages.jsx';
import { PrivacyPage, TermsPage } from './features/public/LegalPages.jsx';
import { NotFoundPage } from './features/public/NotFoundPage.jsx';
import { PublicLayout } from './features/public/PublicLayout.jsx';
import { WelcomePage } from './features/public/WelcomePage.jsx';

export function App() {
  return (
    <ErrorBoundary>
      <OfflineBanner />
      <Notification />
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="/join" element={<JoinPage />} />
        <Route element={<PublicLayout />}>
          <Route index element={<WelcomePage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route element={<AppLayout />}>
          <Route path="/home" element={<HomePage />} />
          <Route path="/my-issues" element={<MyIssuesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/account" element={<AccountLayout />}>
            <Route index element={<ProfilePage />} />
            <Route path="password" element={<PasswordPage />} />
            <Route path="github" element={<GithubAccountPage />} />
            <Route path="appearance" element={<AppearancePage />} />
          </Route>
          <Route path="/organisations" element={<OrganisationsPage />} />
          <Route path="/organisations/:organisationId" element={<OrganisationLayout />}>
            <Route index element={<OrganisationProjectsPage />} />
            <Route path="people" element={<PeoplePage />} />
            <Route path="invites" element={<InvitesPage />} />
            <Route path="history" element={<OrganisationHistoryPage />} />
            <Route path="settings" element={<OrganisationSettingsPage />} />
          </Route>
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/new" element={<NewProjectPage />} />
          <Route path="/projects/:projectId" element={<ProjectLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="issues" element={<IssueListPage />} />
            <Route path="issues/new" element={<NewIssuePage />} />
            <Route path="issues/:issueId" element={<IssuePage />} />
            <Route path="board" element={<BoardPage />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="activity" element={<ActivityPage />} />
            <Route path="github" element={<GithubPage />} />
            <Route path="members" element={<MembersPage />} />
            <Route path="settings" element={<SettingsLayout />}>
              <Route index element={<DetailsPage />} />
              <Route path="labels" element={<LabelsPage />} />
              <Route path="archive" element={<ArchivePage />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}
