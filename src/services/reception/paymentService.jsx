import { httpGet, httpPost, buildQuery } from "./http";

export const paymentService = {
  createPayment: (data) => httpPost("/reception/payments", data),

  getPayments: (params = {}) =>
    httpGet(`/reception/payments${buildQuery(params)}`),

  getPayment: (id) => httpGet(`/reception/payments/${id}`),

  getReceipt: (id) => httpGet(`/reception/payments/${id}/receipt`),

  reprintReceipt: (id) =>
    httpPost(`/reception/payments/${id}/receipt/reprint`, {}),

  payFolio: (folioId, data) =>
    httpPost(`/reception/folios/${folioId}/payments`, data),

  voidPayment: (id, reason) =>
    httpPost(`/reception/payments/${id}/void`, { reason }),
};
