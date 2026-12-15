import { httpGet } from "./http";

export const dashboardService = {
  getStats: () => httpGet("/reception/dashboard"),

  getRoomsByFloor: () => httpGet("/reception/dashboard/rooms-by-floor"),

  getTodaysArrivals: () => httpGet("/reception/arrivals/today"),

  getTodaysDepartures: () => httpGet("/reception/departures/today"),
};

export const searchService = {
  globalSearch: (q) =>
    httpGet(`/reception/guests/search?q=${encodeURIComponent(q)}`),
};
