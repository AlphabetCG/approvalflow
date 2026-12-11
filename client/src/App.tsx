import { useState } from "react";
import { BrowserRouter, NavLink, Route, Routes } from "react-router";
import { AuthProvider, ROLE_LABELS, useAuth } from "./auth/AuthContext";
import LoginPage from "./auth/LoginPage";
import MyRequestsPage from "./requests/MyRequestsPage";
import NewRequestPage from "./requests/NewRequestPage";
import RequestDetailPage from "./requests/RequestDetailPage";
import EditRequestPage from "./requests/EditRequestPage";
import DecisionSummaryPage from "./reviews/DecisionSummaryPage";
import ReviewQueuePage from "./reviews/ReviewQueuePage";
import VersionFooter from "./VersionFooter";

// Signed-in pages. Each feature adds its route here, for example:
//   <Route path="/requests/new" element={<NewRequestPage />} />   // F-02
//   <Route path="/requests/:id" element={<RequestDetailPage />} />  // F-03
function SignedInApp() {
  const { user, logout } = useAuth();
  const [signOutError, setSignOutError] = useState<string | null>(null);
  if (!user) return null;

  async function signOut() {
    setSignOutError(null);
    try {
      await logout();
    } catch {
      setSignOutError("Sign out failed. Try again.");
    }
  }

  return (
    <>
      <header>
        <strong>ApprovalFlow</strong>
        <nav>
          {/* #71: NavLink marks the current page (aria-current="page") for the header style. */}
          <NavLink to="/requests" end>
            My requests
          </NavLink>
          <NavLink to="/requests/new">New request</NavLink>
          {/* F-04b: only the links the role can use; the API still enforces every rule. */}
          {user.role === "REVIEWER" && (
            <NavLink to="/reviews" end>
              Review queue
            </NavLink>
          )}
          {user.role === "REVIEWER" && <NavLink to="/reviews/summary">My decisions</NavLink>}
        </nav>
        <span>
          <span>{user.name}</span> · <span>{ROLE_LABELS[user.role]}</span>
        </span>
        <button type="button" onClick={() => void signOut()}>
          Sign out
        </button>
        {signOutError && <p role="alert">{signOutError}</p>}
      </header>
      <main>
        <Routes>
          <Route path="/requests" element={<MyRequestsPage />} />
          <Route path="/requests/new" element={<NewRequestPage />} />
          <Route path="/requests/:id" element={<RequestDetailPage currentUserId={user.id} />} />
          <Route path="/requests/:id/edit" element={<EditRequestPage />} />
          <Route path="/reviews" element={<ReviewQueuePage />} />
          <Route path="/reviews/summary" element={<DecisionSummaryPage />} />
          <Route
            path="*"
            element={<p>Welcome, {user.name}. Use the links above to submit a request or follow its status.</p>}
          />
        </Routes>
      </main>
    </>
  );
}

function Shell() {
  const { user, loading } = useAuth();
  if (loading) return <p role="status">Loading…</p>;
  return user ? <SignedInApp /> : <LoginPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Shell />
        <VersionFooter />
      </BrowserRouter>
    </AuthProvider>
  );
}
