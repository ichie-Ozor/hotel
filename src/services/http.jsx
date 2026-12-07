import {
  getApi,
  postApi,
  putApi,
  updateItemAPI,
  deleteItemAPI,
} from "../utils/api";

export const buildQuery = (params = {}) => {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== "",
  );
  const queryString = new URLSearchParams(entries).toString();
  return queryString ? `?${queryString}` : "";
};

export const httpGet = (url) =>
  new Promise((resolve, reject) => {
    getApi(
      url,
      (response) => resolve(response),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });

export const httpPost = (url, data = {}) =>
  new Promise((resolve, reject) => {
    postApi(
      url,
      data,
      (response) => resolve(response),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });

export const httpPut = (url, data = {}) =>
  new Promise((resolve, reject) => {
    putApi(
      url,
      data,
      (response) => resolve(response),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });

export const httpPatch = (url, data = {}) =>
  new Promise((resolve, reject) => {
    updateItemAPI(
      url,
      data,
      (response) => resolve(response),
      (error) => reject(error),
    );
  });

export const httpDelete = (url, data = {}) =>
  new Promise((resolve, reject) => {
    deleteItemAPI(
      url,
      data,
      (response) => resolve(response),
      (error) => reject(error),
    );
  });

export const downloadFile = async (url, filename) => {
  const token =
    JSON.parse(localStorage.getItem("hotel_user") || "{}")?.token ||
    localStorage.getItem("token");
  const response = await fetch(
    `${import.meta.env?.VITE_API_URL || "http://localhost:8000"}${url}`,
    { headers: token ? { Authorization: `Bearer ${token}` } : {} },
  );
  if (!response.ok) throw new Error("Export failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
};

export const errorMessage = (error, fallback = "Something went wrong") =>
  error?.response?.data?.message || error?.message || fallback;
