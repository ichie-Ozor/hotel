/**
 * Default role for a department, mirrored from the backend.
 *
 * A new account takes its role from its department. Departments without their
 * own workspace return an empty key, and the administrator picks the role.
 */
export const DEPARTMENT_ROLE_MAP = {
  FRONT_OFFICE: {
    staffRole: "RECEPTIONIST",
    managerRole: "RECEPTION_MANAGER",
  },
  HOUSEKEEPING: {
    staffRole: "HOUSEKEEPING_STAFF",
    managerRole: "HOUSEKEEPING_MANAGER",
  },
  FOOD_BEVERAGE: { staffRole: "WAITER", managerRole: "RESTAURANT_MANAGER" },
  KITCHEN: { staffRole: "CHEF", managerRole: "KITCHEN_MANAGER" },
  BAR: { staffRole: "BARTENDER", managerRole: "BAR_MANAGER" },
  FINANCE: { staffRole: "ACCOUNTANT", managerRole: "FINANCE_MANAGER" },
  HUMAN_RESOURCES: { staffRole: "HR_MANAGER", managerRole: "HR_MANAGER" },
  PROCUREMENT: { staffRole: "STOREKEEPER", managerRole: "STORE_MANAGER" },
};

/**
 * Every department type the app knows, with the name it shows.
 *
 * The list mirrors the backend department types, so a dropdown can offer all
 * departments of the app even before each one has its own record.
 */
export const APP_DEPARTMENTS = [
  { type: "FRONT_OFFICE", name: "Front Office" },
  { type: "HOUSEKEEPING", name: "Housekeeping" },
  { type: "FOOD_BEVERAGE", name: "Food & Beverage" },
  { type: "KITCHEN", name: "Kitchen" },
  { type: "BAR", name: "Bar" },
  { type: "FINANCE", name: "Finance" },
  { type: "HUMAN_RESOURCES", name: "Human Resources" },
  { type: "MAINTENANCE", name: "Maintenance" },
  { type: "SECURITY", name: "Security" },
  { type: "SALES_MARKETING", name: "Sales & Marketing" },
  { type: "PROCUREMENT", name: "Procurement" },
  { type: "ADMINISTRATION", name: "Administration" },
  { type: "OTHER", name: "Other" },
];

export const departmentTypeLabel = (type) =>
  APP_DEPARTMENTS.find((department) => department.type === type)?.name || type;

export const rolesForDepartment = (department) => {
  const type = String(department?.type || "").trim().toUpperCase();
  return DEPARTMENT_ROLE_MAP[type] || { staffRole: "", managerRole: "" };
};

export const staffRoleForDepartment = (department) =>
  rolesForDepartment(department).staffRole || "";
