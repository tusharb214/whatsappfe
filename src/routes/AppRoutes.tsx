import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import Signup from "../pages/auth/Signup";
import Inbox from "../pages/inbox/Inbox";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import SuperAdminRoute from "./SuperAdminRoute";

import Login from "../pages/auth/Login";
import Dashboard from "../pages/dashboard/Dashboard";
import Contacts from "../pages/contacts/Contacts";

import Categories from "../pages/catalogue/Categories";
import Products from "../pages/catalogue/Products";
import ProductDetails from "../pages/catalogue/ProductDetails";

import WhatsApp from "../pages/whatsapp/WhatsApp";
import ConnectWhatsApp from "../pages/whatsapp/ConnectWhatsApp";

import SuperAdminDashboard from "../pages/super-admin/SuperAdminDashboard";
import SuperAdminCompanies from "../pages/super-admin/SuperAdminCompanies";
import SuperAdminUsers from "../pages/super-admin/SuperAdminUsers";
import SuperAdminOrganizations from "../pages/super-admin/SuperAdminOrganizations";
import SuperAdminOrganizationDetail from "../pages/super-admin/SuperAdminOrganizationDetail";
import SuperAdminFeatures from "../pages/super-admin/SuperAdminFeatures";
import SuperAdminRateCards from "../pages/super-admin/SuperAdminRateCards";
import SuperAdminWalletReport from "../pages/super-admin/SuperAdminWalletReport";
import SuperAdminPlatformSettings from "../pages/super-admin/SuperAdminPlatformSettings";
import WalletPage from "../pages/wallet/WalletPage";
import Templates from "../pages/templates/Templates";
import TemplateForm from "../pages/templates/TemplateForm";
import TemplateDetails from "../pages/templates/TemplateDetails";
import Campaigns from "../pages/campaigns/Campaigns";
import CampaignWizard from "../pages/campaigns/CampaignWizard";
import CampaignDetail from "../pages/campaigns/CampaignDetail";
import FlowBuilder from "../pages/flows/FlowBuilder";
import { useParams } from "react-router-dom";
import Flows from "../pages/flows/Flows";
import OrdersPage from "../pages/orders/OrdersPage";
import SubscriptionsPage from "../pages/subscriptions/SubscriptionsPage";
import MembershipsPage from "../pages/memberships/MembershipsPage";
import Settings from "../pages/settings/Settings";
import Integrations from "../pages/integrations/Integrations";
import Appointments from "../pages/appointments/Appointments";
import AppointmentServices from "../pages/appointments/AppointmentServices";
import AppointmentStaff from "../pages/appointments/AppointmentStaff";
import AppointmentSettingsPage from "../pages/appointments/AppointmentSettingsPage";

import MainLayout from "../components/layout/MainLayout";

function FlowBuilderRoute() {
  const { flowId } = useParams();

  const id = Number(flowId);

  if (!flowId || Number.isNaN(id)) {
    return <Navigate to="/flows" replace />;
  }

  return (
    <FlowBuilder
      flowId={id}
      flowName={`Flow #${id}`}
      onBack={() => window.history.back()}
    />
  );
}

export default function AppRoutes() {


  return (
    <BrowserRouter>
      <Routes>

        {/* =========================================
            PUBLIC ROUTES
           ========================================= */}
 <Route element={<PublicRoute />}>
  <Route
    path="/login"
    element={<Login />}
  />

  <Route
    path="/signup"
    element={<Signup />}
  />
</Route>


        {/* =========================================
            SUPER ADMIN ROUTES
           ========================================= */}

        <Route element={<SuperAdminRoute />}>

          <Route element={<MainLayout />}>

            <Route
              path="/super-admin/dashboard"
              element={<SuperAdminDashboard />}
            />

            <Route
              path="/super-admin/companies"
              element={<SuperAdminCompanies />}
            />

            <Route
              path="/super-admin/users"
              element={<SuperAdminUsers />}
            />

            <Route
              path="/super-admin/organizations"
              element={<SuperAdminOrganizations />}
            />

            <Route
              path="/super-admin/organizations/:id"
              element={<SuperAdminOrganizationDetail />}
            />

            <Route
              path="/super-admin/features"
              element={<SuperAdminFeatures />}
            />

            <Route
              path="/super-admin/rate-cards"
              element={<SuperAdminRateCards />}
            />

            <Route
              path="/super-admin/wallet-report"
              element={<SuperAdminWalletReport />}
            />

            <Route
              path="/super-admin/platform-settings"
              element={<SuperAdminPlatformSettings />}
            />

          </Route>

        </Route>


        {/* =========================================
            NORMAL PROTECTED ROUTES
           ========================================= */}

        <Route element={<ProtectedRoute />}>

          <Route element={<MainLayout />}>

            {/* Dashboard */}

            <Route
              path="/dashboard"
              element={<Dashboard />}
            />


            {/* Inbox */}

            <Route
              path="/inbox"
              element={<Inbox />}
            />


            {/* Contacts */}

            <Route
              path="/contacts"
              element={<Contacts />}
            />


            {/* Catalogue */}

            <Route
              path="/catalogue/categories"
              element={<Categories />}
            />

            <Route
              path="/catalogue/products"
              element={<Products />}
            />

            <Route
              path="/catalogue/products/:id"
              element={<ProductDetails />}
            />
            <Route
              path="/flows/:flowId/builder"
              element={<FlowBuilderRoute />}
            />

            {/* Orders */}

            <Route
              path="/orders"
              element={<OrdersPage />}
            />

            {/* Subscriptions */}

            <Route
              path="/subscriptions"
              element={<SubscriptionsPage />}
            />

            <Route
              path="/memberships"
              element={<MembershipsPage />}
            />
            <Route
              path="/settings"
              element={<Settings />}
            />

            <Route
              path="/integrations"
              element={<Integrations />}
            />

            <Route
              path="/wallet"
              element={<WalletPage />}
            />

            {/* Templates */}

            <Route
              path="/templates"
              element={<Templates />}
            />

            <Route
              path="/templates/new"
              element={<TemplateForm />}
            />

            <Route
              path="/templates/:id"
              element={<TemplateDetails />}
            />

            {/* Campaigns */}

            <Route
              path="/campaigns"
              element={<Campaigns />}
            />

            <Route
              path="/campaigns/new"
              element={<CampaignWizard />}
            />

            <Route
              path="/campaigns/:id/edit"
              element={<CampaignWizard />}
            />

            <Route
              path="/campaigns/:id"
              element={<CampaignDetail />}
            />

            {/* Appointments */}

            <Route path="/appointments" element={<Appointments />} />
            <Route path="/appointments/services" element={<AppointmentServices />} />
            <Route path="/appointments/staff" element={<AppointmentStaff />} />
            <Route path="/appointments/settings" element={<AppointmentSettingsPage />} />

            {/* Flows */}

            <Route
              path="/flows"
              element={<Flows />}
            />

            <Route
              path="/flows/:flowId/builder"
              element={<FlowBuilderRoute />}
            />

            {/* =====================================
                WHATSAPP
               ===================================== */}

            <Route
              path="/whatsapp"
              element={<WhatsApp />}
            />

            <Route
              path="/whatsapp/connect"
              element={<ConnectWhatsApp />}
            />

          </Route>

        </Route>


        {/* =========================================
            DEFAULT ROUTES
           ========================================= */}

        <Route
          path="/"
          element={
            <Navigate
              to="/login"
              replace
            />
          }
        />

        <Route
          path="*"
          element={
            <Navigate
              to="/login"
              replace
            />
          }
        />

      </Routes>
    </BrowserRouter>
  );
}