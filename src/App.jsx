import {
  BrowserRouter as Router,
  Routes,
  Route,
} from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";

import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";

import CreateLeague from "./pages/CreateLeague";
import JoinLeague from "./pages/JoinLeague";
import PublicLeagues from "./pages/PublicLeagues";

import LeagueDetails from "./pages/LeagueDetails";
import TeamSelection from "./pages/TeamSelection";
import Members from "./pages/Members";
import Standings from "./pages/Standings";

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

import OwnerApplication from "./pages/OwnerApplication";
import OwnerUpgrade from "./pages/OwnerUpgrade";
import LeagueSettings from "./pages/LeagueSettings";

import TermsOfService from "./pages/TermsOfService";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import RefundPolicy from "./pages/RefundPolicy";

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

        {/* =========================
            PROTECTED ROUTES
        ========================= */}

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
          path="/join-league"
          element={
            <ProtectedRoute>
              <JoinLeague />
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
          path="/owner-upgrade"
          element={
            <ProtectedRoute>
              <OwnerUpgrade />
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
              <LeagueDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/league/:leagueId/team-selection"
          element={
            <ProtectedRoute>
              <TeamSelection />
            </ProtectedRoute>
          }
        />

        <Route
          path="/league/:leagueId/members"
          element={
            <ProtectedRoute>
              <Members />
            </ProtectedRoute>
          }
        />

        <Route
          path="/league/:leagueId/standings"
          element={
            <ProtectedRoute>
              <Standings />
            </ProtectedRoute>
          }
        />

        <Route
          path="/league/:leagueId/settings"
          element={
            <ProtectedRoute>
              <LeagueSettings />
            </ProtectedRoute>
          }
        />

      </Routes>
    </Router>
  );
}

export default App;