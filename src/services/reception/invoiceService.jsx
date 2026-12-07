import { getApi, postApi } from "../../utils/api";

// --- Promise Wrappers ---
const promiseGet = (url) => {
  return new Promise((resolve, reject) => {
    getApi(
      url,
      (response) => resolve(response), // Success
      (error) => reject(error), // Error (triggers global 401 logout)
      () => reject(new Error("Empty response")), // Empty
    );
  });
};

const promisePost = (url, data) => {
  return new Promise((resolve, reject) => {
    postApi(
      url,
      data,
      (response) => resolve(response),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });
};

// --- Invoice Service ---
export const invoiceService = {
  // Build query string manually instead of using { params }
  getInvoices: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString
      ? `/reception/invoices?${queryString}`
      : "/reception/invoices";
    return promiseGet(url);
  },

  getInvoice: (id) => promiseGet(`/reception/invoices/${id}`),

  generateInvoice: (stayId) =>
    promisePost(`/reception/invoices/${stayId}/generate`),
};
