// src/lib/api.ts
import axios, { AxiosHeaders, InternalAxiosRequestConfig } from "axios";

// Prefer Vite env for API base URL; fallback to localhost for dev
const API_BASE = (import.meta as any).env?.VITE_API_URL ?? "http://localhost:8000";

export const api = axios.create({
  baseURL: API_BASE,
  // если потом будешь юзать refresh по httpOnly cookie:
  // withCredentials: true,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    // гарантируем корректный тип заголовков
    if (!config.headers) {
      config.headers = new AxiosHeaders();
    }
    // в Axios v1 у headers есть метод set
    (config.headers as AxiosHeaders).set("Authorization", `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem("access_token");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);
