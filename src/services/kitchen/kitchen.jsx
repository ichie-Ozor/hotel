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

const client = axios.create({ baseURL: `${BASE_URL}/kitchen` });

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
const del = async (url) => unwrap(await client.delete(url));

const action = (id, verb, payload) =>
  post(`/orders/${id}/${verb}`, payload || {});

export const kitchenService = {
  // Orders & KDS
  getDashboard: (params) => get("/dashboard", params),
  getOrders: (params) => get("/orders", params),
  getOrder: (id) => get(`/orders/${id}`),
  getActiveOrders: (params) => get("/orders/active", params),
  getKdsOrders: (params) => get("/orders/kds", params),
  getEvents: (params) => get("/events", params),
  createOrder: (data) => post("/orders", data),
  createOrderFromSource: (data) => post("/orders/from-source", data),
  updateOrderStatus: (id, status, payload = {}) =>
    patch(`/orders/${id}/status`, { status, ...payload }),
  setPriority: (id, priority) => patch(`/orders/${id}/priority`, { priority }),
  acceptOrder: (id) => action(id, "accept"),
  startOrder: (id) => action(id, "start"),
  pauseOrder: (id, reason) => action(id, "pause", { reason }),
  resumeOrder: (id) => action(id, "resume"),
  readyOrder: (id) => action(id, "ready"),
  completeOrder: (id) => action(id, "complete"),
  cancelOrder: (id, reason) => action(id, "cancel", { reason }),
  rejectOrder: (id, reason) => action(id, "reject", { reason }),
  updateItemStatus: (orderId, itemId, status) =>
    patch(`/orders/${orderId}/items/${itemId}/status`, { status }),
  reassignItemStation: (orderId, itemId, stationId) =>
    patch(`/orders/${orderId}/items/${itemId}/station`, { stationId }),
  recordQualityCheck: (orderId, itemId, data) =>
    post(`/orders/${orderId}/items/${itemId}/quality`, data),

  // Stations
  getStations: (params) => get("/stations", params),
  createStation: (data) => post("/stations", data),
  updateStation: (id, data) => put(`/stations/${id}`, data),
  deleteStation: (id) => del(`/stations/${id}`),
  assignStaffToStation: (stationId, staffIds) =>
    post(`/stations/${stationId}/assign-staff`, { staffIds }),

  // Menu
  getMenu: (params) => get("/menu", params),
  getMenuCategories: () => get("/menu/categories"),
  createMenuItem: (data) => post("/menu", data),
  updateMenuItem: (id, data) => put(`/menu/${id}`, data),
  setMenuAvailability: (id, isAvailable) =>
    patch(`/menu/${id}/availability`, { isAvailable }),
  deleteMenuItem: (id) => del(`/menu/${id}`),

  // Recipes
  getRecipes: (params) => get("/recipes", params),
  getRecipe: (id) => get(`/recipes/${id}`),
  createRecipe: (data) => post("/recipes", data),
  updateRecipe: (id, data) => put(`/recipes/${id}`, data),
  approveRecipe: (id) => post(`/recipes/${id}/approve`),
  deleteRecipe: (id) => del(`/recipes/${id}`),
  scaleRecipe: (id, factor) => get(`/recipes/${id}/scale`, { factor }),

  // Ingredients & stock
  getIngredients: (params) => get("/ingredients", params),
  getIngredient: (id) => get(`/ingredients/${id}`),
  createIngredient: (data) => post("/ingredients", data),
  updateIngredient: (id, data) => put(`/ingredients/${id}`, data),
  deleteIngredient: (id) => del(`/ingredients/${id}`),
  getIngredientAlerts: () => get("/ingredients/alerts"),
  getIngredientCategories: () => get("/ingredients/categories"),
  getStockMovements: (params) => get("/stock/movements", params),

  // Stock requests
  getStockRequests: (params) => get("/stock-requests", params),
  getStockRequest: (id) => get(`/stock-requests/${id}`),
  createStockRequest: (data) => post("/stock-requests", data),
  approveStockRequest: (id, items) =>
    post(`/stock-requests/${id}/approve`, { items }),
  rejectStockRequest: (id, reason) =>
    post(`/stock-requests/${id}/reject`, { reason }),
  dispatchStockRequest: (id) => post(`/stock-requests/${id}/dispatch`),
  receiveStockRequest: (id) => post(`/stock-requests/${id}/receive`),
  cancelStockRequest: (id) => post(`/stock-requests/${id}/cancel`),

  // Wastage
  getWastage: (params) => get("/wastage", params),
  getWastageSummary: (params) => get("/wastage/summary", params),
  createWastage: (data) => post("/wastage", data),
  approveWastage: (id, notes) =>
    post(`/wastage/${id}/approve`, { notes }),
  rejectWastage: (id, notes) =>
    post(`/wastage/${id}/reject`, { notes }),

  // Production
  getProduction: (params) => get("/production", params),
  getProductionBatch: (id) => get(`/production/${id}`),
  createProduction: (data) => post("/production", data),
  updateProduction: (id, data) => patch(`/production/${id}`, data),

  // Staff & settings
  getStaff: () => get("/staff"),
  getStaffPerformance: (params) => get("/staff/performance", params),
  getSettings: () => get("/settings"),
  updateSettings: (data) => put("/settings", data),

  // Reports
  getOrdersReport: (params) => get("/reports/orders", params),
  getStationReport: (params) => get("/reports/stations", params),
  getStaffReport: (params) => get("/reports/staff", params),
  getProductionReport: (params) => get("/reports/production", params),
  getWastageReport: (params) => get("/reports/wastage", params),
  getIngredientReport: (params) => get("/reports/ingredients", params),
};

export { BASE_URL, unwrap };
export default kitchenService;
