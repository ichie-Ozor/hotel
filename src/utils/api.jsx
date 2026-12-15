// import axios from "axios";

// // Switch this URL depending on whether you are testing locally or using production
// const URL = "http://localhost:8000";

// // Helper to get headers with JWT token
// const getHeaders = () => {
//   const user = JSON.parse(localStorage.getItem("hotel_user"));
//   const headers = { "Content-Type": "application/json" };
//   if (user?.token) {
//     headers.Authorization = `Bearer ${user.token}`;
//   }
//   return headers;
// };

// // Helper to handle 401 Unauthorized globally and log errors
// const handleError = (err, errorCallback) => {
//   if (err.response?.status === 401) {
//     console.log("api helper");
//     localStorage.removeItem("hotel_user");
//     window.location.href = "/login";
//   }
//   console.log(err, "error from helper");
//   if (errorCallback) errorCallback(err);
// };

// const postApi = (
//   Url,
//   data = {},
//   success = (f) => f,
//   error = (f) => f,
//   empty = (f) => f,
// ) => {
//   const baseUrl = URL + Url;
//   axios({
//     method: "post",
//     url: baseUrl,
//     data: data,
//     headers: getHeaders(),
//   })
//     .then((response) => {
//       if (response.data) {
//         success(response);
//       } else {
//         console.log("Empty response");
//         empty();
//       }
//     })
//     .catch((err) => handleError(err, error));
// };

// const getApi = (
//   Url,
//   success = (f) => f,
//   error = (f) => f,
//   empty = (f) => f,
// ) => {
//   const baseUrl = URL + Url;
//   axios
//     .get(baseUrl, { headers: getHeaders() })
//     .then((response) => {
//       if (response.data) {
//         success(response);
//       } else {
//         console.log("Get successful but empty");
//         empty();
//       }
//     })
//     .catch((err) => handleError(err, error));
// };

// const deleteItemAPI = (
//   Url,
//   data = {},
//   success = (f) => f,
//   error = (f) => f,
// ) => {
//   const baseUrl = URL + Url;
//   axios
//     .delete(baseUrl, {
//       data: data,
//       headers: getHeaders(),
//     })
//     .then((response) => {
//       if (response.data) {
//         success(response);
//       }
//     })
//     .catch((err) => handleError(err, error));
// };

// const updateItemAPI = (url, data, onSuccess = (f) => f, onError = (f) => f) => {
//   const baseUrl = URL + url;
//   // Using axios instead of fetch for consistency, better error handling, and automatic JSON parsing
//   axios({
//     method: "PATCH",
//     url: baseUrl,
//     data: data,
//     headers: getHeaders(),
//   })
//     .then((response) => {
//       if (response.data) {
//         onSuccess(response);
//       }
//     })
//     .catch((err) => handleError(err, onError));
// };

// const putApi = (
//   Url,
//   data = {},
//   success = (f) => f,
//   error = (f) => f,
//   empty = (f) => f,
// ) => {
//   const baseUrl = URL + Url;
//   axios({
//     method: "put",
//     url: baseUrl,
//     data: data,
//     headers: getHeaders(),
//   })
//     .then((response) => {
//       if (response.data) {
//         success(response);
//       } else {
//         console.log("Empty response");
//         empty();
//       }
//     })
//     .catch((err) => handleError(err, error));
// };

// const randNum = () => {
//   const timestampPart = Date.now().toString().slice(-6);
//   const randomPart = Math.floor(10000 + Math.random() * 90000);
//   return Number(timestampPart + randomPart);
// };

// export { postApi, getApi, deleteItemAPI, updateItemAPI, putApi, randNum };
////////////////////////////////////////////////////////////////
import axios from "axios";

// ✅ FIX 1: Change this to match your actual backend port (5000)
const URL = "http://localhost:8000";

// Helper to get headers with JWT token
const getHeaders = () => {
  const headers = { "Content-Type": "application/json" };

  // ✅ FIX 2: Check both 'hotel_user' object AND direct 'token' string
  const hotelUserStr = localStorage.getItem("hotel_user");
  const directToken = localStorage.getItem("token");

  let token = null;

  if (hotelUserStr) {
    try {
      const user = JSON.parse(hotelUserStr);
      token = user?.token;
    } catch (e) {
      console.error("Failed to parse hotel_user from localStorage");
    }
  }

  // Fallback to direct token if hotel_user doesn't have it
  if (!token && directToken) {
    token = directToken;
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

// Endpoints where a 401 means "wrong email or password" (or a bad reset token),
// not "your session expired". They must show the server message to the user
// instead of reloading the page and hiding it.
const PUBLIC_AUTH_PATHS = ["/auth/login", "/auth/forgot-password", "/auth/reset-password"];

const isPublicAuthCall = (config) =>
  PUBLIC_AUTH_PATHS.some((path) => String(config?.url || "").endsWith(path));

// Helper to handle 401 Unauthorized globally and log errors
const handleError = (err, errorCallback) => {
  if (err.response?.status === 401 && !isPublicAuthCall(err.config)) {
    console.warn("401 Unauthorized: Clearing session and redirecting to login");
    localStorage.removeItem("hotel_user");
    localStorage.removeItem("token");
    if (!window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
    return;
  }

  // Log the actual error so you can see what's wrong in the console
  console.error("API ERROR:", err.response?.data || err.message);

  if (errorCallback) errorCallback(err);
};

const postApi = (
  Url,
  data = {},
  success = (f) => f,
  error = (f) => f,
  empty = (f) => f,
) => {
  const baseUrl = URL + Url;
  axios({ method: "post", url: baseUrl, data: data, headers: getHeaders() })
    .then((response) => {
      if (response.data) success(response);
      else empty();
    })
    .catch((err) => handleError(err, error));
};

const getApi = (
  Url,
  success = (f) => f,
  error = (f) => f,
  empty = (f) => f,
) => {
  const baseUrl = URL + Url;
  axios
    .get(baseUrl, { headers: getHeaders() })
    .then((response) => {
      if (response.data) success(response);
      else empty();
    })
    .catch((err) => handleError(err, error));
};

const deleteItemAPI = (
  Url,
  data = {},
  success = (f) => f,
  error = (f) => f,
) => {
  const baseUrl = URL + Url;
  axios
    .delete(baseUrl, { data: data, headers: getHeaders() })
    .then((response) => {
      if (response.data) success(response);
    })
    .catch((err) => handleError(err, error));
};

const updateItemAPI = (url, data, onSuccess = (f) => f, onError = (f) => f) => {
  const baseUrl = URL + url;
  axios({ method: "PATCH", url: baseUrl, data: data, headers: getHeaders() })
    .then((response) => {
      if (response.data) onSuccess(response);
    })
    .catch((err) => handleError(err, onError));
};

const putApi = (
  Url,
  data = {},
  success = (f) => f,
  error = (f) => f,
  empty = (f) => f,
) => {
  const baseUrl = URL + Url;
  axios({ method: "put", url: baseUrl, data: data, headers: getHeaders() })
    .then((response) => {
      if (response.data) success(response);
      else empty();
    })
    .catch((err) => handleError(err, error));
};

const randNum = () => {
  const timestampPart = Date.now().toString().slice(-6);
  const randomPart = Math.floor(10000 + Math.random() * 90000);
  return Number(timestampPart + randomPart);
};

export { postApi, getApi, deleteItemAPI, updateItemAPI, putApi, randNum };
