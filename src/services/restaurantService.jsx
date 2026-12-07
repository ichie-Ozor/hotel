import {
  getApi,
  postApi,
  putApi,
  deleteItemAPI,
  updateItemAPI,
} from "../utils/api";

// Backend wraps every payload as { success, message, data }
const unwrap = (response) => response?.data?.data ?? response?.data;

const promiseGet = (url) => {
  return new Promise((resolve, reject) => {
    getApi(
      url,
      (response) => resolve(unwrap(response)),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });
};

const promisePost = (url, data) => {
  return new Promise((resolve, reject) => {
    postApi(
      url,
      data,
      (response) => resolve(unwrap(response)),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });
};

const promisePut = (url, data) => {
  return new Promise((resolve, reject) => {
    putApi(
      url,
      data,
      (response) => resolve(unwrap(response)),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });
};

const promisePatch = (url, data) => {
  return new Promise((resolve, reject) => {
    // The status endpoints are PATCH-only, so use the PATCH helper.
    updateItemAPI(
      url,
      data,
      (response) => resolve(unwrap(response)),
      (error) => reject(error),
    );
  });
};

const promiseDelete = (url, data = {}) => {
  return new Promise((resolve, reject) => {
    deleteItemAPI(
      url,
      data,
      (response) => resolve(unwrap(response)),
      (error) => reject(error),
    );
  });
};

// ==========================================================
// RESTAURANT SERVICES
// ==========================================================

export const dashboardService = {
  getDashboard: (filter = "today") =>
    promiseGet(`/restaurant/dashboard?filter=${filter}`),
};

export const tableService = {
  getTables: () => promiseGet("/restaurant/tables"),
  getTable: (id) => promiseGet(`/restaurant/tables/${id}`),
  createTable: (data) => promisePost("/restaurant/tables", data),
  updateTable: (id, data) => promisePut(`/restaurant/tables/${id}`, data),
  updateStatus: (id, status) =>
    promisePatch(`/restaurant/tables/${id}/status`, { status }),
  deleteTable: (id) => promiseDelete(`/restaurant/tables/${id}`),
};

export const sectionService = {
  getSections: () => promiseGet("/restaurant/sections"),
  getSection: (id) => promiseGet(`/restaurant/sections/${id}`),
  createSection: (data) => promisePost("/restaurant/sections", data),
  updateSection: (id, data) => promisePut(`/restaurant/sections/${id}`, data),
  deleteSection: (id) => promiseDelete(`/restaurant/sections/${id}`),
};

export const menuService = {
  // Categories
  getCategories: () => promiseGet("/restaurant/menu/categories"),
  getCategory: (id) => promiseGet(`/restaurant/menu/categories/${id}`),
  createCategory: (data) => promisePost("/restaurant/menu/categories", data),
  updateCategory: (id, data) =>
    promisePut(`/restaurant/menu/categories/${id}`, data),
  deleteCategory: (id) => promiseDelete(`/restaurant/menu/categories/${id}`),

  // Menu Items
  getMenuItems: () => promiseGet("/restaurant/menu/items"),
  getMenuItem: (id) => promiseGet(`/restaurant/menu/items/${id}`),
  createMenuItem: (data) => promisePost("/restaurant/menu/items", data),
  updateMenuItem: (id, data) =>
    promisePut(`/restaurant/menu/items/${id}`, data),
  deleteMenuItem: (id) => promiseDelete(`/restaurant/menu/items/${id}`),

  // Modifiers
  getModifiers: () => promiseGet("/restaurant/menu/modifiers"),
  getModifier: (id) => promiseGet(`/restaurant/menu/modifiers/${id}`),
  createModifier: (data) => promisePost("/restaurant/menu/modifiers", data),
  updateModifier: (id, data) =>
    promisePut(`/restaurant/menu/modifiers/${id}`, data),
  deleteModifier: (id) => promiseDelete(`/restaurant/menu/modifiers/${id}`),
};

export const orderService = {
  getOrders: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return promiseGet(`/restaurant/orders${query ? `?${query}` : ""}`);
  },
  getOrder: (id) => promiseGet(`/restaurant/orders/${id}`),
  createOrder: (payload) => promisePost("/restaurant/orders", payload),
  updateOrder: (id, data) => promisePut(`/restaurant/orders/${id}`, data),
  addItems: (id, items) =>
    promisePost(`/restaurant/orders/${id}/items`, { items }),
  updateItemStatus: (id, itemId, status, reason) =>
    promisePatch(`/restaurant/orders/${id}/items/${itemId}/status`, {
      status,
      reason,
    }),

  // Order Actions
  sendToKitchen: (id) =>
    promisePost(`/restaurant/orders/${id}/send-to-kitchen`, {}),
  requestBill: (id) => promisePost(`/restaurant/orders/${id}/request-bill`, {}),
  cancelOrder: (id, data) =>
    promisePost(`/restaurant/orders/${id}/cancel`, data),
  closeOrder: (id) => promisePost(`/restaurant/orders/${id}/close`, {}),
  transferTable: (id, data) =>
    promisePost(`/restaurant/orders/${id}/transfer-table`, data),
  mergeOrders: (id, data) =>
    promisePost(`/restaurant/orders/${id}/merge`, data),
  splitBill: (id, data) => promisePost(`/restaurant/orders/${id}/split`, data),
  applyDiscount: (id, data) =>
    promisePost(`/restaurant/orders/${id}/discount`, data),

  // Payments
  getPayments: (orderId) =>
    promiseGet(`/restaurant/orders/${orderId}/payments`),
  payOrder: (id, payload) =>
    promisePost(`/restaurant/orders/${id}/pay`, payload),
  reversePayment: (paymentId, data) =>
    promisePost(`/restaurant/payments/${paymentId}/reverse`, data),
};

export const paymentService = {
  getPayments: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return promiseGet(`/restaurant/payments${query ? `?${query}` : ""}`);
  },
  reversePayment: (paymentId, data) =>
    promisePost(`/restaurant/payments/${paymentId}/reverse`, data),
};

export const settingsService = {
  getSettings: () => promiseGet("/restaurant/settings"),
  updateSettings: (data) => promisePut("/restaurant/settings", data),
};

export const reservationService = {
  getReservations: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return promiseGet(`/restaurant/reservations${query ? `?${query}` : ""}`);
  },
  getReservation: (id) => promiseGet(`/restaurant/reservations/${id}`),
  createReservation: (data) => promisePost("/restaurant/reservations", data),
  updateReservation: (id, data) =>
    promisePut(`/restaurant/reservations/${id}`, data),
  deleteReservation: (id) => promiseDelete(`/restaurant/reservations/${id}`),
};

export const reportService = {
  getSalesReport: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return promiseGet(`/restaurant/reports/sales${query ? `?${query}` : ""}`);
  },
  getItemsReport: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return promiseGet(`/restaurant/reports/items${query ? `?${query}` : ""}`);
  },
  getWaitersReport: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return promiseGet(`/restaurant/reports/waiters${query ? `?${query}` : ""}`);
  },
  getTablesReport: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return promiseGet(`/restaurant/reports/tables${query ? `?${query}` : ""}`);
  },
  getPaymentsReport: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return promiseGet(
      `/restaurant/reports/payments${query ? `?${query}` : ""}`,
    );
  },
  getCancellationsReport: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return promiseGet(
      `/restaurant/reports/cancellations${query ? `?${query}` : ""}`,
    );
  },
};
