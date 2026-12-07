const ROLE_HOME = {
  SUPER_ADMIN: "/hotel-admin",
  ADMIN: "/hotel-admin",
  MANAGER: "/hotel-admin",
  HR_MANAGER: "/hotel-admin",
  RECEPTION_MANAGER: "/reception/dashboard",
  RECEPTIONIST: "/reception/dashboard",
  HOUSEKEEPING_MANAGER: "/reception/dashboard",
  HOUSEKEEPING_STAFF: "/reception/dashboard",
  RESTAURANT_MANAGER: "/restaurant/dashboard",
  WAITER: "/restaurant/dashboard",
  BAR_MANAGER: "/bar/dashboard",
  BARTENDER: "/bar/dashboard",
  KITCHEN_MANAGER: "/kitchen/dashboard",
  CHEF: "/kitchen/dashboard",
  FINANCE_MANAGER: "/finance/dashboard",
  ACCOUNTANT: "/finance/dashboard",
  STORE_MANAGER: "/inventory/dashboard",
  STOREKEEPER: "/inventory/dashboard",
  AUDITOR: "/reports/dashboard",
};

const PERMISSION_HOME = [
  ["hotel.", "/hotel-admin"],
  ["reception.", "/reception/dashboard"],
  ["restaurant.", "/restaurant/dashboard"],
  ["kitchen.", "/kitchen/dashboard"],
  ["bar.", "/bar/dashboard"],
  ["finance.", "/finance/dashboard"],
  ["inventory.", "/inventory/dashboard"],
  ["reports.", "/reports/dashboard"],
  ["security.", "/security/dashboard"],
  ["hr.", "/hotel-admin"],
];

const FALLBACK = "/reception/dashboard";

/**
 * The server sends `homePath` at sign-in; this mirrors it for older sessions
 * stored before that field existed. Keeping the map in one place means the
 * login redirect, the root route and the stored user agree.
 */
export const homeRouteFor = (user) => {
  if (!user) return "/login";
  if (user.homePath) return user.homePath;

  const role = String(user.role || "").toUpperCase();
  const granted = user.effectivePermissions || user.permissions || [];
  if (granted.includes("*") || role === "ADMIN" || role === "SUPER_ADMIN") {
    return "/hotel-admin";
  }
  if (ROLE_HOME[role]) {
    if (ROLE_HOME[role] === "/hotel-admin") {
      const mayEnter = granted.some(
        (permission) =>
          String(permission).startsWith("hotel.") ||
          ["finance.expenses.approve", "finance.payroll.approve"].includes(
            permission,
          ),
      );
      return mayEnter ? "/hotel-admin" : FALLBACK;
    }
    return ROLE_HOME[role];
  }
  if (String(user.kitchenRole || "").trim()) return "/kitchen/dashboard";
  const match = PERMISSION_HOME.find(([prefix]) =>
    granted.some((permission) => String(permission).startsWith(prefix)),
  );
  return match ? match[1] : FALLBACK;
};
