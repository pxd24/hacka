import { lazy, StrictMode, Suspense, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import "./styles/index.css";
import { I18nProvider } from "./i18n";
import { AccountProvider, useAccount } from "./state/account";
import { DemoProvider } from "./state/demo";
import { Layout, SiteLayout } from "./components/Layout";
import { Landing } from "./pages/Home";
import { AfterLogin, JoinPage, LoginPage, ResetPasswordPage, StartDemo } from "./pages/AuthPages";
import { NotFound } from "./pages/Placeholders";

const named = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, key: K) => lazy(() => load().then((m) => ({ default: m[key] })));
const EmployeeDashboard = named(() => import("./pages/EmployeeDashboard"), "EmployeeDashboard");
const ManagerDashboard = named(() => import("./pages/ManagerDashboard"), "ManagerDashboard");
const StudioPage = named(() => import("./pages/StudioPage"), "StudioPage");
const PeoplePage = named(() => import("./pages/PeoplePage"), "PeoplePage");
const OwnerPage = named(() => import("./pages/OwnerPage"), "OwnerPage");
const PrivacyPage = named(() => import("./pages/PrivacyPage"), "PrivacyPage");
const ModulePage = named(() => import("./pages/ModulePage"), "ModulePage");
const ChallengePage = named(() => import("./pages/ChallengePage"), "ChallengePage");
const S = ({ children }: { children: ReactNode }) => <Suspense fallback={<p className="p-8 text-ink-muted" role="status">…</p>}>{children}</Suspense>;

/** The workspace needs the demo or a company membership. */
function RequireWorkspace({ children }: { children: ReactNode }) {
  const { account, loading } = useAccount();
  const here = useLocation();
  if (loading) return null;
  if (account.kind === "demo" || account.kind === "member") return <>{children}</>;
  if (account.kind === "owner") return <Navigate to="/owner" replace />;
  if (account.kind === "pending") return <Navigate to="/join" replace />;
  if (account.kind === "leaving") return null; // signing out: the page is about to reload
  return <Navigate to={`/login?next=${encodeURIComponent(here.pathname)}`} replace />;
}

function RequireManager({ children }: { children: ReactNode }) {
  const { isManager } = useAccount();
  return isManager ? <>{children}</> : <Navigate to="/app" replace />;
}

function RequireOwner({ children }: { children: ReactNode }) {
  const { account, loading } = useAccount();
  if (loading) return null;
  if (account.kind === "owner" || (account.kind === "member" && account.isOwner)) return <>{children}</>;
  if (account.kind === "leaving") return null;
  return <Navigate to={account.kind === "visitor" || account.kind === "demo" ? "/login?next=/owner" : "/app"} replace />;
}

/** Old paths from the prototype keep working. */
function Legacy({ to }: { to: string }) {
  const p = useParams();
  return <Navigate to={to.replace(":id", p.id ?? "")} replace />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nProvider>
      <AccountProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route index element={<Landing />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="join" element={<JoinPage />} />
              <Route path="reset-password" element={<ResetPasswordPage />} />
              <Route path="after-login" element={<AfterLogin />} />
              <Route path="demo" element={<StartDemo />} />
              <Route path="privacy" element={<S><PrivacyPage /></S>} />
              <Route path="owner" element={<RequireOwner><S><OwnerPage /></S></RequireOwner>} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="app" element={<RequireWorkspace><DemoProvider><Layout /></DemoProvider></RequireWorkspace>}>
              <Route index element={<S><EmployeeDashboard /></S>} />
              <Route path="team" element={<RequireManager><S><ManagerDashboard /></S></RequireManager>} />
              <Route path="studio" element={<RequireManager><S><StudioPage /></S></RequireManager>} />
              <Route path="people" element={<RequireManager><S><PeoplePage /></S></RequireManager>} />
              <Route path="module/:moduleId" element={<S><ModulePage /></S>} />
              <Route path="challenge/:challengeId" element={<S><ChallengePage /></S>} />
            </Route>
            <Route path="employee" element={<Legacy to="/app" />} />
            <Route path="manager" element={<Legacy to="/app/team" />} />
            <Route path="studio" element={<Legacy to="/app/studio" />} />
            <Route path="module/:id" element={<Legacy to="/app/module/:id" />} />
            <Route path="challenge/:id" element={<Legacy to="/app/challenge/:id" />} />
          </Routes>
        </BrowserRouter>
      </AccountProvider>
    </I18nProvider>
  </StrictMode>,
);
