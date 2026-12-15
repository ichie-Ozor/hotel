import { getApi } from "../../utils/api";

// --- Promise Wrapper ---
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

// --- Service Methods ---

export const roomService = {
  getRoomsByFloor: () => promiseGet("/reception/dashboard/rooms-by-floor"),

  getRooms: () => promiseGet("/reception/rooms"),

  getRoom: (id) => promiseGet(`/reception/rooms/${id}`),
};
