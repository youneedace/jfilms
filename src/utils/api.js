// In dev, points to local backend. In production, relative (same origin).
const API_BASE = import.meta.env.VITE_API_URL || '';
export default API_BASE;
