import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

let getToken = () => null;
let onUnauthorized = () => {};

export const configureHttpClient = ({ tokenGetter, unauthorizedHandler }) => {
  getToken = tokenGetter;
  onUnauthorized = unauthorizedHandler;
};

export const httpClient = axios.create({
  baseURL,
  timeout: 10000
});

httpClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

