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

const client = axios.create({ baseURL: `${BASE_URL}/inventory` });

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const unwrap = (response) => response?.data?.data;

const get = async (url, params) => unwrap(await client.get(url, { params }));
const post = async (url, data) => unwrap(await client.post(url, data || {}));
const patch = async (url, data) => unwrap(await client.patch(url, data || {}));
const put = async (url, data) => unwrap(await client.put(url, data || {}));

export const inventoryService = {
  // Dashboard, settings and audit
  getDashboard: (params) => get("/dashboard", params),
  getAlerts: (params) => get("/alerts", params),
  getSettings: () => get("/settings"),
  updateSettings: (data) => put("/settings", data),
  getAuditLogs: (params) => get("/audit-logs", params),

  // Items
  getItems: (params) => get("/items", params),
  getItem: (id) => get(`/items/${id}`),
  createItem: (data) => post("/items", data),
  updateItem: (id, data) => put(`/items/${id}`, data),
  setItemStatus: (id, isActive) => patch(`/items/${id}/status`, { isActive }),

  // Categories
  getCategories: (params) => get("/categories", params),
  createCategory: (data) => post("/categories", data),
  updateCategory: (id, data) => put(`/categories/${id}`, data),

  // Stores and stock
  getStores: (params) => get("/stores", params),
  getStore: (id) => get(`/stores/${id}`),
  createStore: (data) => post("/stores", data),
  updateStore: (id, data) => put(`/stores/${id}`, data),
  getStoreStock: (id, params) => get(`/stores/${id}/stock`, params),
  getStock: (params) => get("/stock", params),
  getItemStock: (itemId) => get(`/stock/${itemId}`),
  getMovements: (params) => get("/movements", params),
  getDepartmentInventory: (department) => get(`/departments/${department}/inventory`),
  getDepartmentLedger: (department, params) =>
    get(`/departments/${department}/ledger`, params),
  recordDepartmentIntake: (department, data) =>
    post(`/departments/${department}/intake`, data),
  recordDepartmentUsage: (department, data) =>
    post(`/departments/${department}/usage`, data),
  getDepartmentConsumption: (department, params) =>
    get(`/departments/${department}/consumption`, params),

  // Batches
  getBatches: (params) => get("/batches", params),
  getBatchAlerts: (params) => get("/batches/alerts", params),
  quarantineBatch: (id, status) => patch(`/batches/${id}`, { status }),

  // Suppliers
  getSuppliers: (params) => get("/suppliers", params),
  getSupplier: (id) => get(`/suppliers/${id}`),
  createSupplier: (data) => post("/suppliers", data),
  updateSupplier: (id, data) => put(`/suppliers/${id}`, data),

  // Requisitions
  getRequisitions: (params) => get("/requisitions", params),
  getRequisition: (id) => get(`/requisitions/${id}`),
  createRequisition: (data) => post("/requisitions", data),
  approveRequisition: (id, items) => patch(`/requisitions/${id}/approve`, { items }),
  rejectRequisition: (id, reason) => post(`/requisitions/${id}/reject`, { reason }),
  cancelRequisition: (id) => post(`/requisitions/${id}/cancel`),

  // Purchase orders
  getPurchaseOrders: (params) => get("/purchase-orders", params),
  getPurchaseOrder: (id) => get(`/purchase-orders/${id}`),
  createPurchaseOrder: (data) => post("/purchase-orders", data),
  approvePurchaseOrder: (id) => patch(`/purchase-orders/${id}/approve`),
  submitPurchaseOrder: (id) => post(`/purchase-orders/${id}/submit`),
  cancelPurchaseOrder: (id, reason) => post(`/purchase-orders/${id}/cancel`, { reason }),

  // GRN
  getGrns: (params) => get("/grn", params),
  getGrn: (id) => get(`/grn/${id}`),
  createGrn: (data) => post("/grn", data),
  confirmGrn: (id) => patch(`/grn/${id}/confirm`),
  cancelGrn: (id, reason) => post(`/grn/${id}/cancel`, { reason }),

  // Requests
  getRequests: (params) => get("/requests", params),
  getRequest: (id) => get(`/requests/${id}`),
  createRequest: (data) => post("/requests", data),
  approveRequest: (id, items) => patch(`/requests/${id}/approve`, { items }),
  rejectRequest: (id, reason) => post(`/requests/${id}/reject`, { reason }),
  cancelRequest: (id) => post(`/requests/${id}/cancel`),
  issueRequest: (id, data) => post(`/requests/${id}/issue`, data),

  // Transfers
  getTransfers: (params) => get("/transfers", params),
  getTransfer: (id) => get(`/transfers/${id}`),
  createTransfer: (data) => post("/transfers", data),
  approveTransfer: (id) => patch(`/transfers/${id}/approve`),
  dispatchTransfer: (id) => patch(`/transfers/${id}/dispatch`),
  receiveTransfer: (id, data) => patch(`/transfers/${id}/receive`, data),
  cancelTransfer: (id) => post(`/transfers/${id}/cancel`),

  // Returns
  getReturns: (params) => get("/returns", params),
  createReturn: (data) => post("/returns", data),
  approveReturn: (id) => patch(`/returns/${id}/approve`),
  rejectReturn: (id, reason) => post(`/returns/${id}/reject`, { reason }),
  receiveReturn: (id) => post(`/returns/${id}/receive`),

  // Adjustments
  getAdjustments: (params) => get("/adjustments", params),
  createAdjustment: (data) => post("/adjustments", data),
  approveAdjustment: (id) => patch(`/adjustments/${id}/approve`),
  rejectAdjustment: (id, reason) => post(`/adjustments/${id}/reject`, { reason }),

  // Stocktakes
  getStocktakes: (params) => get("/stocktakes", params),
  getStocktake: (id) => get(`/stocktakes/${id}`),
  startStocktake: (data) => post("/stocktakes", data),
  recordCounts: (id, lines) => patch(`/stocktakes/${id}/counts`, { lines }),
  submitStocktake: (id) => post(`/stocktakes/${id}/submit`),
  approveStocktake: (id) => patch(`/stocktakes/${id}/approve`),
  cancelStocktake: (id) => post(`/stocktakes/${id}/cancel`),

  // Wastage
  getWastage: (params) => get("/wastage", params),
  createWastage: (data) => post("/wastage", data),
  approveWastage: (id) => patch(`/wastage/${id}/approve`),
  rejectWastage: (id, reason) => post(`/wastage/${id}/reject`, { reason }),
  getWastageSummary: (params) => get("/wastage/summary", params),

  // Consumption
  consume: (data) => post("/consumption", data),

  // Reports
  getReportTypes: () => get("/reports"),
  getReport: (type, params) => get(`/reports/${type}`, params),
};

export { BASE_URL, unwrap };
export default inventoryService;
