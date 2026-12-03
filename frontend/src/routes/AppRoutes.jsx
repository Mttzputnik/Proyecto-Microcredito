import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Spin } from "antd";
import { useSelector } from "react-redux";
import { ROUTES } from "./paths";
import LoginPage from "../pages/auth/LoginPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import RegisterPage from "../pages/auth/RegisterPage";
import LandingPage from "../pages/LandingPage";
import TrackApplicationPage from "../pages/public/TrackApplicationPage";
import ApplicantLayout from "../layouts/ApplicantLayout";
import InternalLayout from "../layouts/InternalLayout";
import ApplicantHomePage from "../pages/applicant/ApplicantHomePage";
import ApplicationPage from "../pages/applicant/ApplicationPage";
import NewApplicationPage from "../pages/applicant/NewApplicationPage";
import PaymentSchedulePage from "../pages/applicant/PaymentSchedulePage";
import ReconsiderationPage from "../pages/applicant/ReconsiderationPage";
import LoanPage from "../pages/applicant/LoanPage";
import HelpPage from "../pages/applicant/HelpPage";
import InternalDashboardPage from "../pages/internal/InternalDashboardPage";
import ApplicationsPage from "../pages/internal/ApplicationsPage";
import ApplicationDetailPage from "../pages/internal/ApplicationDetailPage";
import ApplicantsPage from "../pages/internal/ApplicantsPage";
import ApplicantDetailPage from "../pages/internal/ApplicantDetailPage";
import RiskEvaluationPage from "../pages/internal/RiskEvaluationPage";
import ReconsiderationsPage from "../pages/internal/ReconsiderationsPage";
import PoliciesPage from "../pages/internal/PoliciesPage";
import AuditPage from "../pages/internal/AuditPage";
import ReportsPage from "../pages/internal/ReportsPage";
import LoansPage from "../pages/internal/LoansPage";
import RestructuringsPage from "../pages/internal/RestructuringsPage";
import ArrearsPage from "../pages/internal/ArrearsPage";
import UsersPage from "../pages/internal/UsersPage";
import UnauthorizedPage from "../pages/shared/UnauthorizedPage";

function ProtectedRoute() {
  const { token, status } = useSelector((state) => state.auth);
  const location = useLocation();
  if (status === "checking") return <div className="auth-loading"><Spin size="large" tip="Verificando sesión..." /></div>;
  return token && status === "authenticated" ? <Outlet /> : <Navigate to={ROUTES.login} replace state={{ from: location }} />;
}

function RoleRoute({ roles }) {
  const role = useSelector((state) => state.auth.user?.role);
  return roles.includes(role) ? <Outlet /> : <Navigate to={ROUTES.unauthorized} replace />;
}

const CREDIT_OFFICERS = ["CREDIT_OFFICER", "oficial_credito"];
const INTERNAL_ACTORS = ["ADMIN", ...CREDIT_OFFICERS, "analista_riesgo", "administrativo", "comite_supervisor"];

function LegacyRouteRedirect() {
  const { pathname, search, hash } = useLocation();
  const exact = {
    "/login": ROUTES.login,
    "/solicitar": ROUTES.newApplication,
    "/reconsiderar": ROUTES.reconsideration,
    "/applicant": ROUTES.applicant.root,
    "/applicant/application": ROUTES.applicant.application,
    "/applicant/application/new": ROUTES.newApplication,
    "/applicant/application/reconsideration": ROUTES.reconsideration,
    "/applicant/loan": ROUTES.applicant.loan,
    "/applicant/loan/schedule": ROUTES.applicant.schedule,
    "/applicant/help": ROUTES.applicant.help,
    "/internal": ROUTES.internal.root,
    "/internal/applications": ROUTES.internal.applications,
    "/internal/reconsiderations": ROUTES.internal.reconsiderations,
    "/internal/applicants": ROUTES.internal.applicants,
    "/internal/policies": ROUTES.internal.policies,
    "/internal/loans": ROUTES.internal.loans,
    "/internal/arrears": ROUTES.internal.arrears,
    "/internal/audit": ROUTES.internal.audit,
    "/internal/restructurings": ROUTES.internal.restructurings,
    "/internal/reports": ROUTES.internal.reports,
  };

  let destination = exact[pathname];
  let match = pathname.match(/^\/internal\/applications\/([^/]+)\/review$/);
  if (match) destination = ROUTES.internal.applicationReview(match[1]);
  if (!destination) {
    match = pathname.match(/^\/internal\/applications\/([^/]+)$/);
    if (match) destination = ROUTES.internal.application(match[1]);
  }
  if (!destination) {
    match = pathname.match(/^\/internal\/applicants\/([^/]+)$/);
    if (match) destination = ROUTES.internal.applicant(match[1]);
  }
  return <Navigate to={destination ? `${destination}${search}${hash}` : ROUTES.home} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTES.home} element={<LandingPage />} />
      <Route path={ROUTES.login} element={<LoginPage />} />
      <Route path={ROUTES.register} element={<RegisterPage />} />
      <Route path={ROUTES.forgotPassword} element={<ForgotPasswordPage />} />
      <Route path={ROUTES.newApplication} element={<NewApplicationPage />} />
      <Route path={ROUTES.trackApplication} element={<TrackApplicationPage />} />
      <Route path={ROUTES.reconsideration} element={<ReconsiderationPage />} />
      <Route path={ROUTES.unauthorized} element={<UnauthorizedPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute roles={["solicitante"]} />}>
          <Route path={ROUTES.applicant.root} element={<ApplicantLayout />}>
            <Route index element={<ApplicantHomePage />} />
            <Route path="mi-solicitud" element={<ApplicationPage />} />
            <Route path="mi-prestamo" element={<LoanPage />} />
            <Route path="cronograma-pagos" element={<PaymentSchedulePage />} />
            <Route path="ayuda" element={<HelpPage />} />
          </Route>
        </Route>

        <Route element={<RoleRoute roles={INTERNAL_ACTORS} />}>
          <Route path={ROUTES.internal.root} element={<InternalLayout />}>
            <Route index element={<InternalDashboardPage />} />
            <Route element={<RoleRoute roles={CREDIT_OFFICERS} />}>
              <Route path="solicitudes" element={<ApplicationsPage />} />
              <Route path="solicitudes/:id" element={<ApplicationDetailPage />} />
              <Route path="solicitudes/:id/evaluacion" element={<RiskEvaluationPage />} />
              <Route path="reconsideraciones" element={<ReconsiderationsPage />} />
              <Route path="solicitantes" element={<ApplicantsPage />} />
              <Route path="solicitantes/:id" element={<ApplicantDetailPage />} />
            </Route>
            <Route element={<RoleRoute roles={["analista_riesgo", ...CREDIT_OFFICERS]} />}>
              <Route path="politicas" element={<PoliciesPage />} />
            </Route>
            <Route element={<RoleRoute roles={["administrativo"]} />}>
              <Route path="prestamos" element={<LoansPage />} />
              <Route path="mora" element={<ArrearsPage />} />
              <Route path="auditoria" element={<AuditPage />} />
            </Route>
            <Route element={<RoleRoute roles={["administrativo", ...CREDIT_OFFICERS, "analista_riesgo", "comite_supervisor"]} />}>
              <Route path="reestructuraciones" element={<RestructuringsPage />} />
            </Route>
            <Route element={<RoleRoute roles={["administrativo", "comite_supervisor"]} />}>
              <Route path="reportes" element={<ReportsPage />} />
            </Route>
            <Route element={<RoleRoute roles={["ADMIN"]} />}>
              <Route path="usuarios" element={<UsersPage />} />
            </Route>
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<LegacyRouteRedirect />} />
    </Routes>
  );
}
