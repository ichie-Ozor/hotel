import { getApi, postApi, putApi } from "../../utils/api";

// --- Promise Wrappers ---
const promiseGet = (url) => {
  return new Promise((resolve, reject) => {
    getApi(
      url,
      (response) => resolve(response),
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
      (response) => resolve(response),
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
      (response) => {
        resolve(response);
        console.log(response, "sucess");
      },
      (error) => {
        reject(error);
        console.log(error, "error from service");
      },
      () => reject(new Error("Empty response")),
    );
  });
};

// --- Service Methods ---

export const reservationService = {
  // No params object - append query string to URL if needed
  getReservations: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString
      ? `/reception/reservations?${queryString}`
      : "/reception/reservations";
    return promiseGet(url);
  },

  getReservation: (id) => promiseGet(`/reception/reservations/${id}`),

  createReservation: (data) => promisePost("/reception/reservations", data),

  updateReservation: (id, data) =>
    promisePut(`/reception/reservations/${id}`, data),

  cancelReservation: (id, reason) =>
    promisePost(`/reception/reservations/${id}/cancel`, { reason }),

  confirmReservation: (id) =>
    promisePost(`/reception/reservations/${id}/confirm`, {}),

  checkInReservation: (id, data = {}) =>
    promisePost(`/reception/reservations/${id}/check-in`, data),

  checkOutReservation: (id, data = {}) =>
    promisePost(`/reception/reservations/${id}/check-out`, data),

  markNoShow: (id, reason) =>
    promisePost(`/reception/reservations/${id}/no-show`, { reason }),

  // Build query string manually instead of using { params }
  getAvailableRooms: (params) => {
    const queryString = new URLSearchParams(params).toString();
    return promiseGet(`/reception/rooms/available?${queryString}`);
  },
};
