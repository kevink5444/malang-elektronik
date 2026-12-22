
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const initializeCsrf = async () => {
  return axios.get(
    `${API_ORIGIN}/sanctum/csrf-cookie`,
    {
      withCredentials: true,
      headers: {
        Accept: 'application/json',
      },
    },
  );
};

export default api;
