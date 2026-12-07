import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const getToken = () => {
  try {
    const stored = localStorage.getItem("hotel_user");
    if (stored) {
      const user = JSON.parse(stored);
      if (user?.token) return user.token;
    }
  } catch (error) {
    // ignore malformed storage
  }
  return localStorage.getItem("token");
};

const client = axios.create({ baseURL: `${BASE_URL}/finance` });

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const unwrap = (response) => response?.data?.data;
const get = async (url, params) => unwrap(await client.get(url, { params }));
const post = async (url, data) => unwrap(await client.post(url, data || {}));
const put = async (url, data) => unwrap(await client.put(url, data || {}));
const patch = async (url, data) => unwrap(await client.patch(url, data || {}));
const del = async (url) => unwrap(await client.delete(url));

export const financeService = {
  getDashboard: (params) => get("/dashboard", params),
  getDashboardRevenue: (params) => get("/dashboard/revenue", params),
  getDashboardExpenses: (params) => get("/dashboard/expenses", params),
  getCashPosition: (params) => get("/dashboard/cash-position", params),
  getProfitability: (params) => get("/dashboard/profitability", params),
  getKpis: (params) => get("/dashboard/kpis", params),

  getAccounts: (params) => get("/accounts", params),
  getAccount: (id) => get(`/accounts/${id}`),
  createAccount: (data) => post("/accounts", data),
  updateAccount: (id, data) => put(`/accounts/${id}`, data),
  deactivateAccount: (id) => del(`/accounts/${id}`),
  getAccountLedger: (id, params) => get(`/accounts/${id}/ledger`, params),

  getJournals: (params) => get("/journals", params),
  getJournal: (id) => get(`/journals/${id}`),
  createJournal: (data) => post("/journals", data),
  postJournal: (id, data) => patch(`/journals/${id}/post`, data),
  reverseJournal: (id, data) => post(`/journals/${id}/reverse`, data),
  getLedger: (params) => get("/ledger", params),
  getTrialBalance: (params) => get("/trial-balance", params),

  getPeriods: (params) => get("/periods", params),
  getCurrentPeriod: () => get("/periods/current"),
  closePeriod: (id, data) => post(`/periods/${id}/close`, data),
  reopenPeriod: (id, data) => post(`/periods/${id}/reopen`, data),
  closeYear: (data) => post("/periods/year-end", data),
  getAuditLogs: (params) => get("/audit-logs", params),

  getPayments: (params) => get("/payments", params),
  getPayment: (id) => get(`/payments/${id}`),
  createPayment: (data) => post("/payments", data),
  createSplitPayment: (data) => post("/payments/split", data),
  refundPayment: (data) => post("/refunds", data),
  voidPayment: (id, data) => post(`/payments/${id}/void`, data),

  getInvoices: (params) => get("/invoices", params),
  getInvoice: (id) => get(`/invoices/${id}`),
  createInvoice: (data) => post("/invoices", data),
  approveInvoice: (id) => post(`/invoices/${id}/approve`),
  voidInvoice: (id, data) => post(`/invoices/${id}/void`, data),
  matchInvoice: (id) => post(`/invoices/${id}/match`),
  getFolios: (params) => get("/guest-folios", params),
  getFolio: (id) => get(`/guest-folios/${id}`),

  getCashAccounts: (params) => get("/cashier/accounts", params),
  createCashAccount: (data) => post("/cashier/accounts", data),
  getCashMovements: (params) => get("/cashier/movements", params),
  createCashMovement: (data) => post("/cashier/movements", data),
  getShifts: (params) => get("/cashier/shifts", params),
  getShift: (id) => get(`/cashier/shifts/${id}`),
  openShift: (data) => post("/cashier/open", data),
  closeShift: (id, data) => post(`/cashier/shifts/${id}/close`, data),
  closeCurrentShift: (data) => post("/cashier/close", data),
  approveShift: (id, data) => post(`/cashier/shifts/${id}/approve`, data),
  getCashierReconciliation: (params) => get("/cashier/reconciliation", params),

  getPettyCash: () => get("/petty-cash"),
  createPettyCash: (data) => post("/petty-cash", data),
  fundPettyCash: (data) => post("/petty-cash/fund", data),
  spendPettyCash: (data) => post("/petty-cash/expense", data),
  getPettyReconciliation: (id, params) => get(`/petty-cash/${id}/reconciliation`, params),
  getPettyMovements: (id) => get(`/petty-cash/${id}/movements`),

  getBanks: (params) => get("/banks", params),
  getBank: (id) => get(`/banks/${id}`),
  createBank: (data) => post("/banks", data),
  getBankTransactions: (params) => get("/banks/transactions", params),
  createBankTransaction: (data) => post("/banks/transactions", data),
  transferBetweenBanks: (data) => post("/banks/transfers", data),
  confirmBankTransfer: (reference) => post(`/banks/transfers/${reference}/confirm`),
  getReconciliations: (params) => get("/banks/reconciliations", params),
  getReconciliation: (id) => get(`/banks/reconciliations/${id}`),
  createReconciliation: (data) => post("/banks/reconciliations", data),
  matchReconciliation: (id, data) => post(`/banks/reconciliations/${id}/match`, data),

  getExpenses: (params) => get("/expenses", params),
  getExpense: (id) => get(`/expenses/${id}`),
  createExpense: (data) => post("/expenses", data),
  submitExpense: (id) => post(`/expenses/${id}/submit`),
  approveExpense: (id, data) => patch(`/expenses/${id}/approve`, data),
  rejectExpense: (id, data) => post(`/expenses/${id}/reject`, data),
  payExpense: (id, data) => post(`/expenses/${id}/pay`, data),
  cancelExpense: (id, data) => post(`/expenses/${id}/cancel`, data),
  getExpenseCategories: () => get("/expense-categories"),
  createExpenseCategory: (data) => post("/expense-categories", data),

  getCustomers: (params) => get("/receivables", params),
  getCustomer: (id) => get(`/receivables/${id}`),
  createCustomer: (data) => post("/receivables", data),
  updateCustomer: (id, data) => put(`/receivables/${id}`, data),
  getCustomerStatement: (id, params) => get(`/receivables/${id}/statement`, params),
  logCollection: (id, data) => post(`/receivables/${id}/collections`, data),
  getReceivableAging: (params) => get("/receivables/aging", params),
  getReceivableInvoices: (params) => get("/receivables/invoices", params),

  getPayables: (params) => get("/payables", params),
  getPayableSuppliers: (params) => get("/payables/suppliers", params),
  getPayableAging: (params) => get("/payables/aging", params),
  createPayable: (data) => post("/payables", data),
  approvePayable: (id) => post(`/payables/${id}/approve`),
  matchPayable: (id) => post(`/payables/${id}/match`),
  payPayable: (id, data) => post(`/payables/${id}/payment`, data),

  getPayrolls: (params) => get("/payroll", params),
  getPayroll: (id) => get(`/payroll/${id}`),
  createPayroll: (data) => post("/payroll", data),
  previewPayroll: (params) => get("/payroll/preview", params),
  getCompensations: () => get("/payroll/compensations"),
  saveCompensation: (data) => post("/payroll/compensations", data),
  submitPayroll: (id) => post(`/payroll/${id}/submit`),
  approvePayroll: (id) => post(`/payroll/${id}/approve`),
  payPayroll: (id, data) => post(`/payroll/${id}/pay`, data),
  getStaffLoans: (params) => get("/staff-loans", params),
  requestStaffLoan: (data) => post("/staff-loans", data),
  approveStaffLoan: (id) => post(`/staff-loans/${id}/approve`),
  disburseStaffLoan: (id, data) => post(`/staff-loans/${id}/disburse`, data),
  repayStaffLoan: (id, data) => post(`/staff-loans/${id}/repay`, data),

  getBudgets: (params) => get("/budgets", params),
  createBudget: (data) => post("/budgets", data),
  updateBudget: (id, data) => put(`/budgets/${id}`, data),
  approveBudget: (id) => post(`/budgets/${id}/approve`),
  rejectBudget: (id, data) => post(`/budgets/${id}/reject`, data),
  getBudgetVariance: (params) => get("/budgets/variance", params),

  getAssets: (params) => get("/assets", params),
  createAsset: (data) => post("/assets", data),
  updateAsset: (id, data) => put(`/assets/${id}`, data),
  disposeAsset: (id, data) => post(`/assets/${id}/dispose`, data),
  runDepreciation: (data) => post("/assets/depreciation", data),
  getDepreciationReport: (params) => get("/assets/depreciation-report", params),

  getLoans: (params) => get("/loans", params),
  getLoan: (id) => get(`/loans/${id}`),
  createLoan: (data) => post("/loans", data),
  disburseLoan: (id, data) => post(`/loans/${id}/disburse`, data),
  repayLoan: (id, data) => post(`/loans/${id}/repay`, data),

  getTaxes: (params) => get("/taxes", params),
  createTax: (data) => post("/taxes", data),
  updateTax: (id, data) => put(`/taxes/${id}`, data),
  calculateTax: (data) => post("/taxes/calculate", data),

  getStatements: (params) => get("/reports/statements", params),
  getProfitLoss: (params) => get("/reports/profit-loss", params),
  getBalanceSheet: (params) => get("/reports/balance-sheet", params),
  getCashFlow: (params) => get("/reports/cash-flow", params),
  getRevenueReport: (params) => get("/reports/revenue", params),
  getExpenseReport: (params) => get("/reports/expenses", params),
  getReceivablesReport: (params) => get("/reports/receivables", params),
  getPayablesReport: (params) => get("/reports/payables", params),
  getTaxReport: (params) => get("/reports/tax", params),
  getPayrollReport: (params) => get("/reports/payroll", params),
  getDepartmentalProfitability: (params) =>
    get("/reports/departmental-profitability", params),
  getInventoryReport: () => get("/reports/inventory"),
  getReconciliationStatus: (params) => get("/reports/reconciliation", params),
  getReportKpis: (params) => get("/reports/kpis", params),

  getSettings: () => get("/settings"),
  updateSettings: (data) => put("/settings", data),
  getPermissions: () => get("/permissions"),
  seedAccounts: () => post("/settings/seed-accounts"),
  getCurrencies: () => get("/currencies"),
  createCurrency: (data) => post("/currencies", data),
  getExchangeRates: (params) => get("/exchange-rates", params),
  setExchangeRate: (data) => post("/exchange-rates", data),
  convertCurrency: (params) => get("/currencies/convert", params),
  getApprovals: () => get("/approvals"),
};

export { BASE_URL, unwrap, client };
export default financeService;
