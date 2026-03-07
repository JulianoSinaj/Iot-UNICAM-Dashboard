import axios from 'axios'

const API_BASE = 'http://localhost:7070'
const basicAuth = 'Basic ' + btoa('a:a')

export const hierarchyApi = {
  fetchHierarchy: () => axios.get(`${API_BASE}/api/hierarchy`, {
    headers: { Authorization: basicAuth },
  }),
}

export const historyApi = {
  fetchHistory: (deviceId, range = '30m') =>
    axios.get(`${API_BASE}/api/history/${encodeURIComponent(deviceId)}?range=${encodeURIComponent(range)}`, {
      headers: { Authorization: basicAuth },
    }),
}

export const adminApi = {
  saveHierarchy: (json) =>
    axios.post(`${API_BASE}/api/admin/hierarchy`, json, {
      headers: { 'Content-Type': 'application/json', Authorization: basicAuth },
    }),
  resetSystem: () =>
    axios.post(`${API_BASE}/api/admin/reset`, null, {
      headers: { Authorization: basicAuth },
    }),
}
