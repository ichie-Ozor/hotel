import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Toaster } from "react-hot-toast";

// --- Auth & Layouts ---
import Login from "./pages/Login";
import ReceptionLayout from "./pages/reception/layout/ReceptionLayout.jsx";
import AdminLayout from "./pages/admin/AdminLayouts.jsx";
import KitchenLayout from "./pages/kitchen/KitchenLayout.jsx"; // Adjust path if needed
import RestaurantRoute from "./pages/Restaurant/RestaurantRoute.jsx";
import RestaurantLayout from "./pages/Restaurant/RestaurantLayout.jsx";

import RestaurantDashboard from "./pages/Restaurant/Dashboard.jsx";
import RestaurantPOS from "./pages/Restaurant/POS.jsx";
import RestaurantTables from "./pages/Restaurant/Tables.jsx";
import RestaurantOrders from "./pages/Restaurant/Orders.jsx";
import RestaurantMenu from "./pages/Restaurant/Menu.jsx";
import RestaurantReservations from "./pages/Restaurant/Reservations.jsx";
import RestaurantReports from "./pages/Restaurant/Report.jsx";
import RestaurantSettings from "./pages/Restaurant/Settings.jsx";

// --- Bar Pages ---
import BarRoute from "./pages/Bar/BarRoute.jsx";
import BarLayout from "./pages/Bar/BarLayout.jsx";
import BarDashboard from "./pages/Bar/Dashboard.jsx";
import BarCounters from "./pages/Bar/Counters.jsx";
import BarCounterDetail from "./pages/Bar/CounterDetail.jsx";
import BarPOS from "./pages/Bar/POS.jsx";
import BarOrders from "./pages/Bar/Orders.jsx";
import BarMenu from "./pages/Bar/Menu.jsx";
import BarMenuItemForm from "./pages/Bar/MenuItemForm.jsx";
import BarCategories from "./pages/Bar/Categories.jsx";
import BarRecipes from "./pages/Bar/Recipes.jsx";
import BarRecipeForm from "./pages/Bar/RecipeForm.jsx";
import BarStock from "./pages/Bar/Stock.jsx";
import BarStockRequests from "./pages/Bar/StockRequests.jsx";
import BarWastage from "./pages/Bar/Wastage.jsx";
import BarReports from "./pages/Bar/Reports.jsx";
import BarStaff from "./pages/Bar/Staff.jsx";
import BarSettings from "./pages/Bar/Settings.jsx";

// --- Reception Pages ---
import Dashboard from "./pages/reception/Dashboard";
import GuestList from "./pages/reception/GuestList";
import GuestProfile from "./pages/reception/GuestProfile.jsx";
import ReservationList from "./pages/reception/ReservationList";
import NewReservation from "./pages/reception/NewReservation";
import RoomGrid from "./pages/reception/RoomGrid";
import CheckInPage from "./pages/reception/checkInPage.jsx";
import CheckOutPage from "./pages/reception/CheckOutPage";
import FolioList from "./pages/reception/FolioList";
import FolioDetail from "./pages/reception/FolioDetail";
import InvoiceView from "./pages/reception/InvoiceView";
import ReceptionHelp from "./pages/reception/Help";
import ReceptionProfile from "./pages/reception/Profile";
import ReservationDetail from "./pages/reception/ReservationDetail";
import RoomDetail from "./pages/reception/RoomDetail";
import CurrentGuests from "./pages/reception/CurrentGuests";
import Arrivals from "./pages/reception/Arrivals";
import Departures from "./pages/reception/Departures";
import PaymentsList from "./pages/reception/PaymentsList";
import InvoicesList from "./pages/reception/InvoicesList";
import ActivityLog from "./pages/reception/ActivityLog";
import ReceptionSettings from "./pages/reception/ReceptionSettings";

// --- Admin Pages ---
import UserManagement from "./pages/admin/UserManagement.jsx";
import RoomTypeManagement from "./pages/admin/RoomTypeManagement";
import RoomManagement from "./pages/admin/RoomManagement";

// --- Hotel Administration Pages ---
import HotelAdminLayout from "./pages/hotel-admin/HotelAdminLayout";
import HotelOverview from "./pages/hotel-admin/Overview";
import HotelProfile from "./pages/hotel-admin/HotelProfile";
import HotelProperties from "./pages/hotel-admin/Properties";
import HotelDepartments from "./pages/hotel-admin/Departments";
import HotelOutlets from "./pages/hotel-admin/Outlets";
import HotelSettings from "./pages/hotel-admin/GeneralSettings";
import HotelConfigurationHistory from "./pages/hotel-admin/ConfigurationHistory";
import HotelDepartmentOverview from "./pages/hotel-admin/DepartmentOverview";
import HotelSettingsHub from "./pages/hotel-admin/SettingsHub";
import HotelApprovalCenter from "./pages/hotel-admin/ApprovalCenter";
import HotelApprovalWorkflows from "./pages/hotel-admin/ApprovalWorkflows";
import HotelFinanceConfiguration from "./pages/hotel-admin/FinanceConfiguration";
import HotelApprovalHistory from "./pages/hotel-admin/ApprovalHistory";
import HotelNotifications from "./pages/hotel-admin/Notifications";
import HotelNotificationPreferences from "./pages/hotel-admin/NotificationPreferences";
import HotelDepartmentSettings from "./pages/hotel-admin/DepartmentSettings";
import HotelConfigurationApprovals from "./pages/hotel-admin/ConfigurationApprovals";
import HotelPeople from "./pages/hotel-admin/People";
import DepartmentManagers from "./pages/hotel-admin/DepartmentManagers";
import DepartmentSettingsShortcut from "./pages/hotel-admin/settings/DepartmentSettingsShortcut";
import { homeRouteFor } from "./utils/homeRoute";
import LeaveWorkspace from "./components/WorkspaceFallback";

// The roles a workspace accepts. They use the role names the security module
// stores, so an account created from a department (BARTENDER, CHEF, WAITER,
// STOREKEEPER, HOUSEKEEPING_STAFF ...) opens its own module instead of being
// refused and sent back and forth.
const BAR_ROLES = ["BAR", "BAR_MANAGER", "BARTENDER"];
const RESTAURANT_ROLES = [
  "RESTAURANT",
  "RESTAURANT_MANAGER",
  "WAITER",
  "CASHIER",
];
const KITCHEN_ROLES = [
  "KITCHEN",
  "KITCHEN_MANAGER",
  "CHEF",
  "kitchen_manager",
  "head_chef",
  "sous_chef",
  "chef",
  "cook",
  "kitchen_assistant",
  "pastry_chef",
  "grill_chef",
  "kitchen_steward",
  "kitchen_supervisor",
];
const INVENTORY_ROLES = ["STORE_MANAGER", "STOREKEEPER"];
const FINANCE_ROLES = ["FINANCE_MANAGER", "ACCOUNTANT", "AUDITOR"];
const RECEPTION_ROLES = [
  "RECEPTION_MANAGER",
  "RECEPTIONIST",
  "HOUSEKEEPING_MANAGER",
  "HOUSEKEEPING_STAFF",
];
const PRIVILEGED_ROLE_LIST = ["ADMIN", "SUPER_ADMIN", "MANAGER"];

/** True when the account holds a permission, from the server's resolved list. */
const grantedPermissions = (user) =>
  user?.effectivePermissions || user?.permissions || [];

const holdsPermission = (user, prefix) =>
  grantedPermissions(user).some(
    (permission) =>
      permission === "*" || String(permission).startsWith(prefix),
  );

// --- Inventory Pages ---
import InventoryLayout from "./pages/inventory/InventoryLayout";
import InventoryDashboard from "./pages/inventory/Dashboard";
import InventoryItems from "./pages/inventory/Items";
import InventoryCategories from "./pages/inventory/Categories";
import InventoryStores from "./pages/inventory/Stores";
import InventoryDepartmentInventory from "./pages/inventory/DepartmentInventory";
import InventorySuppliers from "./pages/inventory/Suppliers";
import InventoryRequisitions from "./pages/inventory/Requisitions";
import InventoryPurchaseOrders from "./pages/inventory/PurchaseOrders";
import InventoryGoodsReceived from "./pages/inventory/GoodsReceived";
import InventoryRequests from "./pages/inventory/Requests";
import InventoryTransfers from "./pages/inventory/Transfers";
import InventoryReturns from "./pages/inventory/Returns";
import InventoryAdjustments from "./pages/inventory/Adjustments";
import InventoryStocktakes from "./pages/inventory/Stocktakes";
import InventoryWastage from "./pages/inventory/Wastage";
import InventoryExpiring from "./pages/inventory/Expiring";
import InventoryReports from "./pages/inventory/Reports";
import InventoryAuditTrail from "./pages/inventory/AuditTrail";
import InventorySettings from "./pages/inventory/Settings";

// --- Finance Pages ---
import FinanceLayout from "./pages/finance/FinanceLayout";
import FinanceDashboard from "./pages/finance/Dashboard";
import FinanceAccounts from "./pages/finance/Accounts";
import FinanceJournals from "./pages/finance/Journals";
import FinanceTrialBalance from "./pages/finance/TrialBalance";
import FinancePeriods from "./pages/finance/Periods";
import FinanceRevenue from "./pages/finance/Revenue";
import FinancePayments from "./pages/finance/Payments";
import FinanceFolios from "./pages/finance/Folios";
import FinanceInvoices from "./pages/finance/Invoices";
import FinanceCashier from "./pages/finance/Cashier";
import FinanceBanks from "./pages/finance/Banks";
import FinanceExpenses from "./pages/finance/Expenses";
import FinancePayables from "./pages/finance/Payables";
import FinanceReceivables from "./pages/finance/Receivables";
import FinancePayroll from "./pages/finance/Payroll";
import FinanceBudgets from "./pages/finance/Budgets";
import FinanceAssets from "./pages/finance/Assets";
import FinanceLoans from "./pages/finance/Loans";
import FinanceTaxes from "./pages/finance/Taxes";
import FinanceReports from "./pages/finance/Reports";
import FinanceSettings from "./pages/finance/Settings";
import FinanceApprovals from "./pages/finance/Approvals";

// --- Kitchen Pages ---
import KitchenDashboard from "./pages/kitchen/KitchenDashboard";
import KitchenDisplay from "./pages/kitchen/KitchenDisplay";
import KitchenOrders from "./pages/kitchen/KitchenOrders";
import KitchenStations from "./pages/kitchen/KitchenStations";
import KitchenStaff from "./pages/kitchen/KitchenStaff";
import KitchenMenu from "./pages/kitchen/KitchenMenu.jsx";
import KitchenRecipes from "./pages/kitchen/KitchenRecipes.jsx";
import KitchenIngredients from "./pages/kitchen/KitchenIngredients";
import KitchenStockRequests from "./pages/kitchen/KitchenStockRequests";
import KitchenProduction from "./pages/kitchen/KitchenProduction";
import KitchenWastage from "./pages/kitchen/KitchenWastage";
import KitchenQualityControl from "./pages/kitchen/KitchenQualityControl";
import KitchenReports from "./pages/kitchen/KitchenReports";
import KitchenSettings from "./pages/kitchen/KitchenSettings";

// --- Security Pages ---
import SecurityLayout from "./pages/security/SecurityLayout";
import SecurityDashboard from "./pages/security/SecurityDashboard";
import SecurityUsers from "./pages/security/Users";
import SecurityRoles from "./pages/security/Roles";
import SecurityPermissions from "./pages/security/Permissions";
import SecuritySessions from "./pages/security/Sessions";
import SecurityAuditLogs from "./pages/security/AuditLogs";
import SecurityEvents from "./pages/security/SecurityEvents";
import SecuritySettings from "./pages/security/SecuritySettings";

// --- Reporting Pages ---
import ReportsLayout from "./pages/reports/ReportsLayout";
import ReportsDashboard from "./pages/reports/ReportsDashboard";
import ReportCatalog from "./pages/reports/ReportCatalog";
import ReportView from "./pages/reports/ReportView";
import CustomReport from "./pages/reports/CustomReport";
import SavedReports from "./pages/reports/SavedReports";
import Schedules from "./pages/reports/Schedules";
import PropertyComparison from "./pages/reports/PropertyComparison";

// ==========================================
// ROUTE GUARDS
// ==========================================

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  return user ? children : <Navigate to="/login" />;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    return <LeaveWorkspace user={user} module="/admin" />;
  }
  return children;
}

function ReceptionRoute({ children }) {
  const { user, loading, hasPermission } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;

  const mayEnterReception =
    [...PRIVILEGED_ROLE_LIST, ...RECEPTION_ROLES].includes(user.role) ||
    hasPermission("reception.view");

  if (!mayEnterReception) {
    // Send the user to their own workspace, never back to this one.
    return <LeaveWorkspace user={user} module="/reception" />;
  }

  return children;
}

function KitchenRoute({ children }) {
  const { user, loading } = useAuth();
  // console.log(user, "inside app.js", loading);
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;

  const mayEnterKitchen =
    [...PRIVILEGED_ROLE_LIST, ...KITCHEN_ROLES].includes(user.role) ||
    holdsPermission(user, "kitchen.");

  if (!mayEnterKitchen) {
    return <LeaveWorkspace user={user} module="/kitchen" />;
  }

  return children;
}

function InventoryRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;

  const mayEnterInventory =
    [...PRIVILEGED_ROLE_LIST, ...INVENTORY_ROLES].includes(user.role) ||
    holdsPermission(user, "inventory.");

  if (!mayEnterInventory) {
    return <LeaveWorkspace user={user} module="/inventory" />;
  }
  return children;
}

function FinanceRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;

  const mayEnterFinance =
    [...PRIVILEGED_ROLE_LIST, ...FINANCE_ROLES].includes(user.role) ||
    holdsPermission(user, "finance.");

  if (!mayEnterFinance) {
    return <LeaveWorkspace user={user} module="/finance" />;
  }
  return children;
}

function SecurityRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;

  const granted = user.effectivePermissions || user.permissions || [];
  const mayEnterSecurity =
    ["ADMIN", "SUPER_ADMIN"].includes(user.role) ||
    granted.includes("*") ||
    granted.some((permission) => String(permission).startsWith("security."));

  if (!mayEnterSecurity) return <LeaveWorkspace user={user} module="/security" />;
  return children;
}

const APPROVAL_ACCESS = [
  "finance.expenses.approve",
  "finance.payroll.approve",
  "finance.budget.manage",
  "inventory.purchase.approve",
  "inventory.stock.approve",
];

function HotelAdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;

  const granted = user.effectivePermissions || user.permissions || [];
  const mayEnterHotelAdmin =
    ["ADMIN", "SUPER_ADMIN"].includes(user.role) ||
    granted.includes("*") ||
    granted.some(
      (permission) =>
        String(permission).startsWith("hotel.") ||
        // A delegated department manager reaches their Settings section here
        // without holding any hotel-level permission.
        String(permission).startsWith("department.") ||
        APPROVAL_ACCESS.includes(permission),
    );

  if (!mayEnterHotelAdmin)
    return <LeaveWorkspace user={user} module="/hotel-admin" />;
  return children;
}

function DepartmentSettingsRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;

  const granted = user.effectivePermissions || user.permissions || [];
  const mayEnter =
    ["ADMIN", "SUPER_ADMIN"].includes(user.role) ||
    granted.includes("*") ||
    granted.some((permission) => String(permission).startsWith("hotel.")) ||
    granted.some((permission) => String(permission).startsWith("department."));

  if (!mayEnter) return <Navigate to={homeRouteFor(user)} replace />;
  return children;
}

function PeopleRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;

  const granted = user.effectivePermissions || user.permissions || [];
  const mayEnter =
    ["ADMIN", "SUPER_ADMIN"].includes(user.role) ||
    granted.includes("*") ||
    granted.includes("security.users.view") ||
    granted.includes("department.staff.view");

  if (!mayEnter) return <Navigate to={homeRouteFor(user)} replace />;
  return children;
}

function ConfigurationApprovalsRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;

  const granted = user.effectivePermissions || user.permissions || [];
  const mayApprove =
    ["ADMIN", "SUPER_ADMIN"].includes(user.role) ||
    granted.includes("*") ||
    granted.includes("department.settings.approve");

  if (!mayApprove) return <Navigate to="/hotel-admin" replace />;
  return children;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  return <Navigate to={user ? homeRouteFor(user) : "/login"} replace />;
}

function ReportsRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  if (!user) return <Navigate to="/login" />;

  const granted = user.effectivePermissions || user.permissions || [];
  const mayEnterReports =
    ["ADMIN", "SUPER_ADMIN"].includes(user.role) ||
    granted.includes("*") ||
    granted.some((permission) => String(permission).startsWith("reports."));

  if (!mayEnterReports) return <LeaveWorkspace user={user} module="/reports" />;
  return children;
}

// ==========================================
// MAIN APP COMPONENT
// ==========================================

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              borderRadius: "8px",
              background: "#334155",
              color: "#fff",
            },
          }}
        />
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<HomeRedirect />} />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<Navigate to="users" />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="room-types" element={<RoomTypeManagement />} />
            <Route path="rooms" element={<RoomManagement />} />
          </Route>

          {/* Hotel Administration Routes */}
          <Route
            path="/hotel-admin"
            element={
              <HotelAdminRoute>
                <HotelAdminLayout />
              </HotelAdminRoute>
            }
          >
            <Route index element={<HotelOverview />} />
            <Route path="profile" element={<HotelProfile />} />
            <Route path="properties" element={<HotelProperties />} />
            <Route path="departments" element={<HotelDepartments />} />
            <Route
              path="department-settings"
              element={
                <DepartmentSettingsRoute>
                  <HotelDepartmentSettings />
                </DepartmentSettingsRoute>
              }
            />
            <Route
              path="config-approvals"
              element={
                <ConfigurationApprovalsRoute>
                  <HotelConfigurationApprovals />
                </ConfigurationApprovalsRoute>
              }
            />
            <Route
              path="people"
              element={
                <PeopleRoute>
                  <HotelPeople />
                </PeopleRoute>
              }
            />
            <Route
              path="department-managers"
              element={
                <PeopleRoute>
                  <DepartmentManagers />
                </PeopleRoute>
              }
            />
            <Route
              path="department-overview"
              element={<HotelDepartmentOverview />}
            />
            <Route path="outlets" element={<HotelOutlets />} />
            {/* Staff now lives on the People screen. */}
            <Route path="staff" element={<Navigate to="/hotel-admin/people" replace />} />
            <Route path="users" element={<SecurityUsers />} />
            <Route path="roles" element={<SecurityRoles />} />
            <Route path="settings" element={<HotelSettings />} />
            <Route path="settings/hub" element={<HotelSettingsHub />} />
            <Route
              path="finance-configuration"
              element={<HotelFinanceConfiguration />}
            />
            <Route path="approvals" element={<HotelApprovalCenter />} />
            <Route
              path="approvals/workflows"
              element={<HotelApprovalWorkflows />}
            />
            <Route
              path="approvals/history"
              element={<HotelApprovalHistory />}
            />
            <Route path="notifications" element={<HotelNotifications />} />
            <Route
              path="notifications/preferences"
              element={<HotelNotificationPreferences />}
            />
            <Route path="sessions" element={<SecuritySessions />} />
            <Route path="security/audit" element={<SecurityAuditLogs />} />
            <Route path="security/events" element={<SecurityEvents />} />
            <Route
              path="settings/history"
              element={<HotelConfigurationHistory />}
            />
          </Route>

          {/* Delegated managers: the same settings workspace without the
              administration prefix, reachable from any department dashboard. */}
          <Route
            path="/department-settings"
            element={
              <ProtectedRoute>
                <HotelAdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<HotelDepartmentSettings />} />
          </Route>

          {/* Reception Routes */}
          <Route
            path="/reception"
            element={
              <ReceptionRoute>
                <ReceptionLayout />
              </ReceptionRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="guests" element={<GuestList />} />
            <Route path="guests/:id" element={<GuestProfile />} />
            <Route path="reservations" element={<ReservationList />} />
            <Route path="reservations/new" element={<NewReservation />} />
            <Route path="reservations/:id" element={<ReservationDetail />} />
            <Route path="rooms" element={<RoomGrid />} />
            <Route path="rooms/:id" element={<RoomDetail />} />
            <Route path="current-guests" element={<CurrentGuests />} />
            <Route path="arrivals" element={<Arrivals />} />
            <Route path="departures" element={<Departures />} />
            <Route path="check-in" element={<CheckInPage />} />
            <Route path="check-out" element={<CheckOutPage />} />
            <Route path="folios" element={<FolioList />} />
            <Route path="folios/:stayId" element={<FolioDetail />} />
            <Route path="payments" element={<PaymentsList />} />
            <Route path="invoices" element={<InvoicesList />} />
            <Route path="invoices/:id" element={<InvoiceView />} />
            <Route path="activity" element={<ActivityLog />} />
            <Route path="settings" element={<ReceptionSettings />} />
            <Route path="help" element={<ReceptionHelp />} />
            <Route path="profile" element={<ReceptionProfile />} />
          </Route>

          {/* Kitchen Routes */}
          <Route
            path="/kitchen"
            element={
              <KitchenRoute>
                <KitchenLayout />
              </KitchenRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<KitchenDashboard />} />
            <Route path="kds" element={<KitchenDisplay />} />
            <Route path="orders" element={<KitchenOrders />} />
            <Route path="orders/:id" element={<KitchenOrders />} />
            <Route path="stations" element={<KitchenStations />} />
            <Route path="staff" element={<KitchenStaff />} />
            <Route path="menu" element={<KitchenMenu />} />
            <Route path="recipes" element={<KitchenRecipes />} />
            <Route path="recipes/new" element={<KitchenRecipes />} />
            <Route path="recipes/:id" element={<KitchenRecipes />} />
            <Route path="ingredients" element={<KitchenIngredients />} />
            <Route path="stock-requests" element={<KitchenStockRequests />} />
            <Route path="production" element={<KitchenProduction />} />
            <Route path="production/:id" element={<KitchenProduction />} />
            <Route path="wastage" element={<KitchenWastage />} />
            <Route path="waste" element={<KitchenWastage />} />
            <Route path="quality-control" element={<KitchenQualityControl />} />
            <Route path="reports" element={<KitchenReports />} />
            <Route
              path="reports/orders"
              element={<KitchenReports defaultTab="orders" />}
            />
            <Route
              path="reports/stations"
              element={<KitchenReports defaultTab="stations" />}
            />
            <Route
              path="reports/staff"
              element={<KitchenReports defaultTab="staff" />}
            />
            <Route
              path="reports/production"
              element={<KitchenReports defaultTab="production" />}
            />
            <Route
              path="reports/wastage"
              element={<KitchenReports defaultTab="wastage" />}
            />
            <Route
              path="reports/ingredients"
              element={<KitchenReports defaultTab="ingredients" />}
            />
            <Route path="settings" element={<KitchenSettings />} />
          </Route>

          {/* Inventory Routes */}
          <Route
            path="/inventory"
            element={
              <InventoryRoute>
                <InventoryLayout />
              </InventoryRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<InventoryDashboard />} />
            <Route path="items" element={<InventoryItems />} />
            <Route path="items/new" element={<InventoryItems />} />
            <Route path="items/:id" element={<InventoryItems />} />
            <Route path="categories" element={<InventoryCategories />} />
            <Route path="stores" element={<InventoryStores />} />
            <Route path="stores/:id" element={<InventoryStores />} />
            <Route
              path="departments"
              element={<InventoryDepartmentInventory />}
            />
            <Route path="suppliers" element={<InventorySuppliers />} />
            <Route path="suppliers/:id" element={<InventorySuppliers />} />
            <Route path="requisitions" element={<InventoryRequisitions />} />
            <Route
              path="purchase-orders"
              element={<InventoryPurchaseOrders />}
            />
            <Route
              path="purchase-orders/:id"
              element={<InventoryPurchaseOrders />}
            />
            <Route path="grn" element={<InventoryGoodsReceived />} />
            <Route path="requests" element={<InventoryRequests />} />
            <Route path="requests/:id" element={<InventoryRequests />} />
            <Route path="issue" element={<InventoryRequests />} />
            <Route path="transfers" element={<InventoryTransfers />} />
            <Route path="returns" element={<InventoryReturns />} />
            <Route path="adjustments" element={<InventoryAdjustments />} />
            <Route path="stocktakes" element={<InventoryStocktakes />} />
            <Route path="wastage" element={<InventoryWastage />} />
            <Route path="expiring" element={<InventoryExpiring />} />
            <Route path="reports" element={<InventoryReports />} />
            <Route path="reports/:type" element={<InventoryReports />} />
            <Route path="audit" element={<InventoryAuditTrail />} />
            <Route path="settings" element={<InventorySettings />} />
          </Route>

          {/* Finance Routes */}
          <Route
            path="/finance"
            element={
              <FinanceRoute>
                <FinanceLayout />
              </FinanceRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<FinanceDashboard />} />
            <Route path="approvals" element={<FinanceApprovals />} />
            <Route path="accounts" element={<FinanceAccounts />} />
            <Route path="journals" element={<FinanceJournals />} />
            <Route path="trial-balance" element={<FinanceTrialBalance />} />
            <Route path="periods" element={<FinancePeriods />} />
            <Route path="revenue" element={<FinanceRevenue />} />
            <Route path="payments" element={<FinancePayments />} />
            <Route path="folios" element={<FinanceFolios />} />
            <Route path="invoices" element={<FinanceInvoices />} />
            <Route path="cashier" element={<FinanceCashier />} />
            <Route path="banks" element={<FinanceBanks />} />
            <Route path="expenses" element={<FinanceExpenses />} />
            <Route path="payables" element={<FinancePayables />} />
            <Route path="receivables" element={<FinanceReceivables />} />
            <Route path="payroll" element={<FinancePayroll />} />
            <Route path="budgets" element={<FinanceBudgets />} />
            <Route path="assets" element={<FinanceAssets />} />
            <Route path="loans" element={<FinanceLoans />} />
            <Route path="taxes" element={<FinanceTaxes />} />
            <Route path="reports" element={<FinanceReports />} />
            <Route path="settings" element={<FinanceSettings />} />
          </Route>

          <Route
            path="/restaurant"
            element={
              <RestaurantRoute>
                <RestaurantLayout />
              </RestaurantRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<RestaurantDashboard />} />
            <Route path="pos" element={<RestaurantPOS />} />
            <Route path="tables" element={<RestaurantTables />} />
            <Route path="orders" element={<RestaurantOrders />} />
            <Route path="menu" element={<RestaurantMenu />} />
            <Route path="reservations" element={<RestaurantReservations />} />
            <Route path="reports" element={<RestaurantReports />} />
            <Route path="settings" element={<RestaurantSettings />} />
          </Route>

          <Route
            path="/bar"
            element={
              <BarRoute>
                <BarLayout />
              </BarRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<BarDashboard />} />
            <Route path="counters" element={<BarCounters />} />
            <Route path="counters/:id" element={<BarCounterDetail />} />
            <Route path="pos" element={<BarPOS />} />
            <Route path="orders" element={<BarOrders />} />
            <Route path="menu" element={<BarMenu />} />
            <Route path="menu/new" element={<BarMenuItemForm />} />
            <Route path="menu/:id" element={<BarMenuItemForm />} />
            <Route path="categories" element={<BarCategories />} />
            <Route path="recipes" element={<BarRecipes />} />
            <Route path="recipes/new" element={<BarRecipeForm />} />
            <Route path="recipes/:id" element={<BarRecipeForm />} />
            <Route path="stock" element={<BarStock />} />
            <Route path="stock-requests" element={<BarStockRequests />} />
            <Route path="wastage" element={<BarWastage />} />
            <Route path="reports" element={<BarReports />} />
            <Route
              path="reports/sales"
              element={<BarReports defaultTab="sales" />}
            />
            <Route
              path="reports/stock"
              element={<BarReports defaultTab="stock" />}
            />
            <Route
              path="reports/wastage"
              element={<BarReports defaultTab="wastage" />}
            />
            <Route path="staff" element={<BarStaff />} />
            <Route path="settings" element={<BarSettings />} />
          </Route>

          {/* Security Routes */}
          <Route
            path="/security"
            element={
              <SecurityRoute>
                <SecurityLayout />
              </SecurityRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<SecurityDashboard />} />
            <Route path="users" element={<SecurityUsers />} />
            <Route path="roles" element={<SecurityRoles />} />
            <Route path="permissions" element={<SecurityPermissions />} />
            <Route path="sessions" element={<SecuritySessions />} />
            <Route path="audit-logs" element={<SecurityAuditLogs />} />
            <Route path="events" element={<SecurityEvents />} />
            <Route path="settings" element={<SecuritySettings />} />
          </Route>

          {/* Reporting Routes */}
          <Route
            path="/reports"
            element={
              <ReportsRoute>
                <ReportsLayout />
              </ReportsRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<ReportsDashboard />} />
            <Route path="catalog" element={<ReportCatalog />} />
            <Route path="view/:key" element={<ReportView />} />
            <Route path="comparison" element={<PropertyComparison />} />
            <Route path="custom" element={<CustomReport />} />
            <Route path="saved" element={<SavedReports />} />
            <Route path="schedules" element={<Schedules />} />
          </Route>

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        <DepartmentSettingsShortcut />
      </BrowserRouter>
    </AuthProvider>
  );
}
