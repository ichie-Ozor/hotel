import React, { useMemo, useState } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  HiOutlineCash,
  HiOutlineChartBar,
  HiOutlineChartPie,
  HiOutlineCheckCircle,
  HiOutlineChevronDoubleLeft,
  HiOutlineChevronDoubleRight,
  HiOutlineClipboardList,
  HiOutlineCog,
  HiOutlineCreditCard,
  HiOutlineCurrencyDollar,
  HiOutlineDocumentReport,
  HiOutlineLibrary,
  HiOutlineLogout,
  HiOutlineMenuAlt2,
  HiOutlineArrowLeft,
  HiOutlineOfficeBuilding,
  HiOutlineReceiptRefund,
  HiOutlineScale,
  HiOutlineShoppingCart,
  HiOutlineSupport,
  HiOutlineUserGroup,
  HiOutlineCreditCard as HiOutlineWalletIcon,
} from "react-icons/hi";
import { useAuth } from "../../context/AuthContext";
import { useFinanceSocket } from "../../utils/useFinanceSocket";

const GROUPS = [
  {
    label: "Overview",
    items: [
      {
        name: "Dashboard",
        path: "/finance/dashboard",
        icon: HiOutlineChartPie,
        permission: "finance.dashboard.view",
      },
      {
        name: "Approvals",
        path: "/finance/approvals",
        icon: HiOutlineCheckCircle,
        permission: "finance.expenses.approve",
      },
    ],
  },
  {
    label: "Accounting",
    items: [
      {
        name: "Chart of Accounts",
        path: "/finance/accounts",
        icon: HiOutlineLibrary,
        permission: "finance.accounts.view",
      },
      {
        name: "Journals",
        path: "/finance/journals",
        icon: HiOutlineClipboardList,
        permission: "finance.journal.view",
      },
      {
        name: "Trial Balance",
        path: "/finance/trial-balance",
        icon: HiOutlineScale,
        permission: "finance.reports.view",
      },
      {
        name: "Periods",
        path: "/finance/periods",
        icon: HiOutlineSupport,
        permission: "finance.journal.view",
      },
    ],
  },
  {
    label: "Revenue & Receipts",
    items: [
      {
        name: "Revenue",
        path: "/finance/revenue",
        icon: HiOutlineChartBar,
        permission: "finance.revenue.view",
      },
      {
        name: "Payments",
        path: "/finance/payments",
        icon: HiOutlineCash,
        permission: "finance.payments.view",
      },
      {
        name: "Guest Folios",
        path: "/finance/folios",
        icon: HiOutlineUserGroup,
        permission: "finance.revenue.view",
      },
      {
        name: "Invoices",
        path: "/finance/invoices",
        icon: HiOutlineDocumentReport,
        permission: "finance.receivables.view",
      },
    ],
  },
  {
    label: "Cash & Banking",
    items: [
      {
        name: "Cashier & Cash",
        path: "/finance/cashier",
        icon: HiOutlineWalletIcon,
        permission: "finance.payments.view",
      },
      {
        name: "Banking",
        path: "/finance/banks",
        icon: HiOutlineOfficeBuilding,
        permission: "finance.bank.view",
      },
    ],
  },
  {
    label: "Spend & Credit",
    items: [
      {
        name: "Expenses",
        path: "/finance/expenses",
        icon: HiOutlineReceiptRefund,
        permission: "finance.expenses.create",
      },
      {
        name: "Payables",
        path: "/finance/payables",
        icon: HiOutlineShoppingCart,
        permission: "finance.payables.view",
      },
      {
        name: "Receivables",
        path: "/finance/receivables",
        icon: HiOutlineCreditCard,
        permission: "finance.receivables.view",
      },
    ],
  },
  {
    label: "Planning",
    items: [
      {
        name: "Payroll",
        path: "/finance/payroll",
        icon: HiOutlineUserGroup,
        permission: "finance.payroll.view",
      },
      {
        name: "Budgets",
        path: "/finance/budgets",
        icon: HiOutlineChartBar,
        permission: "finance.budget.view",
      },
      {
        name: "Assets",
        path: "/finance/assets",
        icon: HiOutlineOfficeBuilding,
        permission: "finance.assets.manage",
      },
      {
        name: "Loans",
        path: "/finance/loans",
        icon: HiOutlineCurrencyDollar,
        permission: "finance.assets.manage",
      },
      {
        name: "Taxes",
        path: "/finance/taxes",
        icon: HiOutlineScale,
        permission: "finance.tax.view",
      },
    ],
  },
  {
    label: "Control",
    items: [
      {
        name: "Reports",
        path: "/finance/reports",
        icon: HiOutlineDocumentReport,
        permission: "finance.reports.view",
      },
      {
        name: "Settings",
        path: "/finance/settings",
        icon: HiOutlineCog,
        permission: "finance.settings.manage",
      },
    ],
  },
];

export default function FinanceLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [alert, setAlert] = useState(null);
  const { user, logout, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { connected } = useFinanceSocket((event, payload) => {
    if (event !== "socket:connected") {
      setAlert({
        event: event.replace("finance:", ""),
        payload,
        at: new Date(),
      });
    }
  });

  const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(user?.role);
  const displayName =
    user?.name ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    "Finance User";

  const groups = useMemo(
    () =>
      GROUPS.map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            isAdmin || !item.permission || hasPermission(item.permission),
        ),
      })).filter((group) => group.items.length),
    [isAdmin, hasPermission],
  );

  const current = groups
    .flatMap((group) => group.items)
    .find((item) => location.pathname.startsWith(item.path));
  //#f5e6d3 #c08552 #a47e6a #6baf4f
  const sidebar = (
    <div className="flex h-full flex-col bg-[#a47e6a] text-[#6baf4f]">
      <div className="flex items-center gap-3 px-4 h-16 border-b border-white/10 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-lg font-black text-slate-900 shadow-lg shadow-emerald-900/30">
          ₦
        </div>
        {sidebarOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-sm font-bold text-white leading-tight">
              Hotel Finance
            </p>
            <p className="text-[11px] text-slate-400">Accounting & control</p>
          </motion.div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {groups.map((group) => (
          <div key={group.label}>
            {sidebarOpen && (
              <p className="px-3 mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  location.pathname === item.path ||
                  (item.path !== "/finance/dashboard" &&
                    location.pathname.startsWith(`${item.path}/`));
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={`relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                      active
                        ? "text-[#6baf4f]"
                        : "text-[#fff8f0] hover:text-white hover:bg-white/5"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="finance-nav-active"
                        className="absolute inset-0 rounded-lg bg-gradient-to-r from-emerald-600/90 to-teal-600/80 shadow-lg shadow-emerald-900/30"
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 32,
                        }}
                      />
                    )}
                    <Icon className="relative w-4 h-4 shrink-0" />
                    {sidebarOpen && (
                      <span className="relative whitespace-nowrap">
                        {item.name}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-2">
        <div className="flex items-center gap-2 px-2 text-[11px]">
          <span
            className={`w-2 h-2 rounded-full ${
              connected ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
            }`}
          />
          <span className="text-slate-400">
            {connected ? "Live finance feed" : "Reconnecting…"}
          </span>
        </div>
        {sidebarOpen && (
          <div className="px-2">
            <p className="text-xs font-semibold text-white truncate">
              {displayName}
            </p>
            <p className="text-[11px] text-slate-400 capitalize">
              {(user?.role || "").replace(/_/g, " ").toLowerCase()}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/login");
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-lg text-sm border border-rose-500/20"
        >
          <HiOutlineLogout className="w-4 h-4" />
          {sidebarOpen && "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-100">
      <aside
        className={`hidden md:block shrink-0 transition-all duration-300 ${
          sidebarOpen ? "w-64" : "w-[70px]"
        }`}
      >
        {sidebar}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 md:hidden bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 340, damping: 32 }}
              className="w-72 h-full"
              onClick={(event) => event.stopPropagation()}
            >
              {sidebar}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="md:hidden p-2 rounded-lg hover:bg-slate-100"
              onClick={() => setMobileOpen(true)}
            >
              <HiOutlineMenuAlt2 className="w-5 h-5 text-slate-600" />
            </button>
            <button
              type="button"
              className="hidden md:inline-flex p-2 rounded-lg hover:bg-slate-100 text-slate-500"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? (
                <HiOutlineChevronDoubleLeft className="w-4 h-4" />
              ) : (
                <HiOutlineChevronDoubleRight className="w-4 h-4" />
              )}
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {current?.name || "Hotel Finance"}
              </h2>
              <p className="text-[11px] text-slate-500">
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <NavLink
                to="/admin/users"
                className="flex items-center sm:gap-3 sm:px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors sm:mx-4"
              >
                <HiOutlineArrowLeft className="w-5 h-5 font-bold" />
                <span className="font-bold hidden sm:flex">Back to Admin</span>
              </NavLink>
            )}
            <span
              className={`hidden sm:flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full border ${
                connected
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  connected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                }`}
              />
              {connected ? "Live" : "Offline"}
            </span>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center font-bold">
              {displayName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>

        <AnimatePresence>
          {alert && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 text-white rounded-xl shadow-2xl px-4 py-3 border border-white/10"
            >
              <div className="flex items-start gap-3">
                <span className="mt-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold capitalize">
                    {alert.event.replace(/-/g, " ")}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {alert.payload?.paymentNumber ||
                      alert.payload?.journalNumber ||
                      alert.payload?.expenseNumber ||
                      alert.payload?.shiftNumber ||
                      "Finance activity recorded"}
                    {alert.payload?.amount
                      ? ` · ₦${Number(alert.payload.amount).toLocaleString()}`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAlert(null)}
                  className="ml-auto text-slate-500 hover:text-white"
                >
                  ×
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
