import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";

import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";

import CreateLeague from "./pages/CreateLeague";
import JoinLeague from "./pages/JoinLeague";
import JoinInviteRedirect from "./pages/JoinInviteRedirect";
import MyLeagues from "./pages/MyLeagues";
import PublicLeagues from "./pages/PublicLeagues";

import LeagueLayout from "./components/league/LeagueLayout";
import TeamSelection from "./pages/TeamSelection";
import Members from "./pages/Members";
import Standings from "./pages/Standings";
import LeagueAnnouncementsPage from "./pages/league/LeagueAnnouncementsPage";
import LeagueActivityPage from "./pages/league/LeagueActivityPage";
import LeagueMVPPage from "./pages/league/LeagueMVPPage";
import LeagueRecordsPage from "./pages/league/LeagueRecordsPage";
import LeagueHistoryPage from "./pages/league/LeagueHistoryPage";
import LeagueOverviewPage from "./pages/league/LeagueOverviewPage";

import MyHistory from "./pages/MyHistory";
import WeeklyResults from "./pages/WeeklyResults";
import SubmitFeedback from "./pages/SubmitFeedback";

import AdminScoring from "./pages/AdminScoring";
import AdminDashboard from "./pages/AdminDashboard";
import AdminMemberSync from "./pages/AdminMemberSync";
import AdminLeagueView from "./pages/AdminLeagueView";
import AdminLeagueHistory from "./pages/AdminLeagueHistory";
import AdminManage from "./pages/AdminManage";
import AdminFeedback from "./pages/AdminFeedback";
import AdminOwnerApplications from "./pages/AdminOwnerApplications";
import AdminUsers from "./pages/AdminUsers";
import AdminAuditLog from "./pages/AdminAuditLog";
import AdminReports from "./pages/AdminReports";
import SuspendedAccount from "./pages/SuspendedAccount";

import OwnerApplication from "./pages/OwnerApplication";
import UpgradePlan from "./pages/UpgradePlan";
import LeagueSettings from "./pages/LeagueSettings";

import TermsOfService from "./pages/TermsOfService";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import RefundPolicy from "./pages/RefundPolicy";
import OfficialLeagueOnboarding from "./pages/OfficialLeagueOnboarding";
import ChampionshipPrizesOnboarding from "./pages/ChampionshipPrizesOnboarding";
import OfficialTeamSelectionRedirect from "./pages/OfficialTeamSelectionRedirect";
import OfficialScoring from "./pages/OfficialScoring";
import OfficialFAQ from "./pages/OfficialFAQ";
import SquareDiagnostic from "./pages/SquareDiagnostic";

import AdminOnlyRoute from "./components/AdminOnlyRoute";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <Router>
      <Routes>

        {/* =========================
            PUBLIC ROUTES
        ========================= */}

        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/terms"
          element={<TermsOfService />}
        />

        <Route
          path="/privacy"
          element={<PrivacyPolicy />}
        />

        <Route
          path="/refunds"
          element={<RefundPolicy />}
        />

        <Route
          path="/square-diagnostic"
          element={
            <AdminOnlyRoute>
              <SquareDiagnostic />
            </AdminOnlyRoute>
          }
        />

        <Route
          path="/owner-upgrade"
          element={
            <Navigate
              to="/upgrade-plan"
              replace
            />
          }
        />

        {/* =========================
            PROTECTED ROUTES
        ========================= */}

        <Route
          path="/official/team-selection"
          element={
            <ProtectedRoute>
              <OfficialTeamSelectionRedirect />
            </ProtectedRoute>
          }
        />

        <Route
          path="/official/onboarding"
          element={
            <ProtectedRoute>
              <OfficialLeagueOnboarding />
            </ProtectedRoute>
          }
        />

        <Route
          path="/official/championship-prizes"
          element={
            <ProtectedRoute>
              <ChampionshipPrizesOnboarding />
            </ProtectedRoute>
          }
        />

        <Route
          path="/official/scoring"
          element={
            <ProtectedRoute>
              <OfficialScoring />
            </ProtectedRoute>
          }
        />

        <Route
          path="/official/faq"
          element={
            <ProtectedRoute>
              <OfficialFAQ />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/create-league"
          element={
            <ProtectedRoute>
              <CreateLeague />
            </ProtectedRoute>
          }
        />

        <Route
          path="/join"
          element={<JoinInviteRedirect />}
        />

        <Route
          path="/join/:code"
          element={<JoinInviteRedirect />}
        />

        <Route
          path="/join-league"
          element={
            <ProtectedRoute>
              <JoinLeague />
            </ProtectedRoute>
          }
        />

        <Route
          path="/leagues"
          element={
            <ProtectedRoute>
              <MyLeagues />
            </ProtectedRoute>
          }
        />

        <Route
          path="/public-leagues"
          element={
            <ProtectedRoute>
              <PublicLeagues />
            </ProtectedRoute>
          }
        />

        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <MyHistory />
            </ProtectedRoute>
          }
        />

        <Route
          path="/feedback"
          element={
            <ProtectedRoute>
              <SubmitFeedback />
            </ProtectedRoute>
          }
        />

        <Route
          path="/weekly-results"
          element={
            <ProtectedRoute>
              <WeeklyResults />
            </ProtectedRoute>
          }
        />

        <Route
          path="/owner-application"
          element={
            <ProtectedRoute>
              <OwnerApplication />
            </ProtectedRoute>
          }
        />

        <Route
          path="/upgrade-plan"
          element={
            <ProtectedRoute>
              <UpgradePlan />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/users"
          element={
            <ProtectedRoute>
              <AdminUsers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/audit-log"
          element={
            <ProtectedRoute>
              <AdminAuditLog />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/reports"
          element={
            <ProtectedRoute>
              <AdminReports />
            </ProtectedRoute>
          }
        />

        <Route
          path="/suspended"
          element={
            <ProtectedRoute>
              <SuspendedAccount />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/manage"
          element={
            <ProtectedRoute>
              <AdminManage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/owner-applications"
          element={
            <ProtectedRoute>
              <AdminOwnerApplications />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/feedback"
          element={
            <ProtectedRoute>
              <AdminFeedback />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin-scoring"
          element={
            <ProtectedRoute>
              <AdminScoring />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin-member-sync"
          element={
            <ProtectedRoute>
              <AdminMemberSync />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/league/:leagueId"
          element={
            <ProtectedRoute>
              <AdminLeagueView />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/league/:leagueId/history"
          element={
            <ProtectedRoute>
              <AdminLeagueHistory />
            </ProtectedRoute>
          }
        />

        <Route
          path="/league/:leagueId"
          element={
            <ProtectedRoute>
              <LeagueLayout />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={<Standings />}
          />
          <Route
            path="standings"
            element={<Standings />}
          />
          <Route
            path="team-selection"
            element={<TeamSelection />}
          />
          <Route
            path="members"
            element={<Members />}
          />
          <Route
            path="history"
            element={<LeagueHistoryPage />}
          />
          <Route
            path="announcements"
            element={<LeagueAnnouncementsPage />}
          />
          <Route
            path="activity"
            element={<LeagueActivityPage />}
          />
          <Route
            path="mvp"
            element={<LeagueMVPPage />}
          />
          <Route
            path="records"
            element={<LeagueRecordsPage />}
          />
          <Route
            path="settings"
            element={<LeagueSettings />}
          />
          <Route
            path="overview"
            element={<LeagueOverviewPage />}
          />
        </Route>

      </Routes>
    </Router>
  );
}

export default App;