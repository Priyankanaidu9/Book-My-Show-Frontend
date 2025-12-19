import axios from 'axios';

// Get the API base URL from environment variable
// In production, this will be the Railway deployment URL
// In development, it will use the Vite proxy (empty string means relative URLs)
const API_BASE_URL = import.meta.env.VITE_API_URL || '';

// Ensure the URL has https:// protocol for production
const getApiBaseUrl = () => {
  if (!API_BASE_URL) return '';
  // If URL doesn't start with http:// or https://, add https://
  if (API_BASE_URL && !API_BASE_URL.startsWith('http://') && !API_BASE_URL.startsWith('https://')) {
    return `https://${API_BASE_URL}`;
  }
  return API_BASE_URL;
};

// Create axios instance with base URL
const api = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;

