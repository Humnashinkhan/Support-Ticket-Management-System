import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Before every request: attach the token if we have one
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// After every response: if the token is invalid or expired, log the user out
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginCall = error.config?.url?.startsWith("/auth/login");
    if (error.response?.status === 401 && localStorage.getItem("token") && !isLoginCall) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Helper to read the backend's error message anywhere in the app
export const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || "Something went wrong";

export default api;