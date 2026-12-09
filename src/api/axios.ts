 import axios from "axios";

// const API_BASE_URL =
  // import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";
  const API_BASE_URL =  
  import.meta.env.VITE_API_BASE_URL || "/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // File uploads: the default "application/json" header makes axios turn
    // FormData into JSON, so the file never reaches the server ("Current request
    // is not a multipart request"). Mark FormData as multipart; the browser then
    // adds the correct boundary itself.
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      config.headers.set("Content-Type", "multipart/form-data");
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/*
 * The server stores times in UTC but sends them without a time zone
 * (e.g. "2026-12-08T09:03:00.123"). Browsers read such strings as LOCAL time,
 * so an Indian user saw 09:03 instead of 14:33. Mark them as UTC ("...Z") so
 * every page shows the viewer's own local time. Date-only values and values
 * that already carry a zone are left unchanged.
 */
const SERVER_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?$/;

const markServerTimesAsUtc = (value: unknown): unknown => {
  if (typeof value === "string") {
    return SERVER_DATE_TIME.test(value) ? `${value}Z` : value;
  }
  if (Array.isArray(value)) {
    return value.map(markServerTimesAsUtc);
  }
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      result[key] = markServerTimesAsUtc(item);
    }
    return result;
  }
  return value;
};

api.interceptors.response.use(
  (response) => {
    if (response.data && typeof response.data === "object" && !(response.data instanceof Blob)) {
      response.data = markServerTimesAsUtc(response.data);
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("accessToken");

      // Super admin stopped the service / disabled the user: log out with the reason
      if (error.response?.data?.code === "ACCOUNT_BLOCKED") {
        localStorage.removeItem("authUser");
        try {
          sessionStorage.setItem("authMessage", error.response.data.message ?? "Your access has been stopped.");
        } catch {
          // ignore
        }
        if (!window.location.pathname.startsWith("/login")) {
          window.location.href = "/login";
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;