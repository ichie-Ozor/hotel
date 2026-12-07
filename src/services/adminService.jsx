import { getApi, postApi, putApi, deleteItemAPI } from "../utils/api";

// ==========================================================
// PROMISE WRAPPERS
// These convert your callback-based helpers into Promises.
// This allows your components to keep using clean async/await
// while strictly using your custom API functions under the hood.
// ==========================================================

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

const promisePut = (url, data) => {
  return new Promise((resolve, reject) => {
    putApi(
      url,
      data,
      (response) => resolve(response),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });
};

const promiseDelete = (url, data = {}) => {
  return new Promise((resolve, reject) => {
    deleteItemAPI(
      url,
      data,
      (response) => resolve(response),
      (error) => reject(error),
    );
  });
};

// ==========================================================
// ADMIN SERVICES
// ==========================================================

export const userService = {
  getUsers: () => promiseGet("/admin/users"),
  getUser: (id) => promiseGet(`/admin/users/${id}`),
  createUser: (data) => promisePost("/admin/users", data),
  updateUser: (id, data) => promisePut(`/admin/users/${id}`, data),
  deleteUser: (id) => promiseDelete(`/admin/users/${id}`),
};

export const roomTypeService = {
  getRoomTypes: () => promiseGet("/admin/room-types"),
  getRoomType: (id) => promiseGet(`/admin/room-types/${id}`),
  createRoomType: (data) => promisePost("/admin/room-types", data),
  updateRoomType: (id, data) => promisePut(`/admin/room-types/${id}`, data),
  deleteRoomType: (id) => promiseDelete(`/admin/room-types/${id}`),
};

export const roomService = {
  getRooms: () => promiseGet("/admin/rooms"),
  getRoom: (id) => promiseGet(`/admin/rooms/${id}`),
  createRoom: (data) => promisePost("/admin/rooms", data),
  updateRoom: (id, data) => promisePut(`/admin/rooms/${id}`, data),
  deleteRoom: (id) => promiseDelete(`/admin/rooms/${id}`),
};
