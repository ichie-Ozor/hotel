import { getApi, postApi } from "./api";

// Helper to convert your callback-based getApi into a Promise.
// This allows your existing async/await components to keep working!
const promiseGet = (url) => {
  return new Promise((resolve, reject) => {
    getApi(
      url,
      (response) => resolve(response), // Success callback
      (error) => reject(error), // Error callback (triggers global 401 logout too)
      () => reject(new Error("Empty response")), // Empty callback
    );
  });
};

export const dashboardService = {
  getStats: () => promiseGet("/reception/dashboard"),

  getRoomsByFloor: () => promiseGet("/reception/dashboard/rooms-by-floor"),

  getTodaysArrivals: () => promiseGet("/reception/arrivals/today"),

  getTodaysDepartures: () => promiseGet("/reception/departures/today"),
};

export const searchService = {
  // Since the new getApi doesn't take a { params } object, we append it to the URL string
  globalSearch: (q) =>
    promiseGet(`/reception/guests/search?q=${encodeURIComponent(q)}`),
};
