import { httpGet, httpPost, buildQuery } from "./http";

export const stayService = {
  checkIn: (data) => httpPost("/reception/check-in", data),

  checkOut: (data) => httpPost("/reception/checkout", data),

  getActiveStays: (params = {}) =>
    httpGet(`/reception/stays/active${buildQuery(params)}`),

  getStays: (params = {}) => httpGet(`/reception/stays${buildQuery(params)}`),

  getStay: (id) => httpGet(`/reception/stays/${id}`),

  getCurrentGuests: () => httpGet("/reception/current-guests"),

  getTodaysArrivals: () => httpGet("/reception/arrivals/today"),

  getTodaysDepartures: () => httpGet("/reception/departures/today"),

  getArrivals: (params = {}) => httpGet(`/reception/arrivals${buildQuery(params)}`),

  getDepartures: (params = {}) =>
    httpGet(`/reception/departures${buildQuery(params)}`),

  getOverdueDepartures: () => httpGet("/reception/departures/overdue"),

  transferRoom: (stayId, data) =>
    httpPost(`/reception/stays/${stayId}/transfer-room`, data),

  extendStay: (stayId, data) =>
    httpPost(`/reception/stays/${stayId}/extend`, data),

  getCheckoutPreview: (stayId, params = {}) =>
    httpGet(`/reception/stays/${stayId}/checkout-preview${buildQuery(params)}`),

  syncCheckoutCharges: (stayId, data = {}) =>
    httpPost(`/reception/stays/${stayId}/checkout-charges`, data),

  getFolio: (stayId) => httpGet(`/reception/folios/${stayId}`),

  getFolioItems: (stayId) => httpGet(`/reception/folios/${stayId}/items`),

  addFolioItem: (stayId, data) =>
    httpPost(`/reception/folios/${stayId}/items`, data),

  voidFolioItem: (stayId, itemId, reason) =>
    httpPost(`/reception/folios/${stayId}/items/${itemId}/void`, { reason }),
};
