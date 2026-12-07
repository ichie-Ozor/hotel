import { getApi, postApi, updateItemAPI } from "../../utils/api";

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
      (response) => {
        console.log(response, "responsessss");
        resolve(response);
      },
      (error) => {
        reject(error);
        console.log(error, "errorzz");
      },
      () => reject(new Error("Empty response")),
    );
  });
};

const promiseUpdate = (url, data) => {
  return new Promise((resolve, reject) => {
    updateItemAPI(
      url,
      data,
      (response) => resolve(response),
      (error) => reject(error),
    );
  });
};

export const guestService = {
  // No params needed, just fetch all
  getGuests: () => promiseGet("/reception/guests"),

  getGuest: (id) => promiseGet(`/reception/guests/${id}`),

  createGuest: (data) => promisePost("/reception/guests", data),

  updateGuest: (id, data) => promiseUpdate(`/reception/guests/${id}`, data),

  // Append query string directly to the URL instead of using { params: { q } }
  searchGuests: (q) =>
    promiseGet(`/reception/guests/search?q=${encodeURIComponent(q)}`),
};
