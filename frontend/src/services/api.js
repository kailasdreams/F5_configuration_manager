import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Device Management
export const getDevices = () => api.get('/devices');
export const addDevice = (deviceData) => api.post('/devices', deviceData);
export const removeDevice = (deviceId) => api.delete(`/devices/${deviceId}`);

// VIP Management
export const createVIP = (vipData) => api.post('/vip', vipData);
export const getVIPs = (deviceId) => api.get(`/vip/${deviceId}`);
export const getVIP = (deviceId, vipName) => api.get(`/vip/${deviceId}/${vipName}`);
export const deleteVIP = (deviceId, vipName) => api.delete(`/vip/${deviceId}/${vipName}`);

// Pool Management
export const createPool = (poolData) => api.post('/pool', poolData);
export const getPools = (deviceId) => api.get(`/pool/${deviceId}`);
export const getPool = (deviceId, poolName) => api.get(`/pool/${deviceId}/${poolName}`);
export const deletePool = (deviceId, poolName) => api.delete(`/pool/${deviceId}/${poolName}`);

// SSL Profile Management
export const createSSLProfile = (sslData) => api.post('/ssl', sslData);
export const getSSLProfiles = (deviceId) => api.get(`/ssl/${deviceId}`);

// iRule Management
export const createiRule = (iruleData) => api.post('/irule', iruleData);
export const getiRules = (deviceId) => api.get(`/irule/${deviceId}`);
export const getiRule = (deviceId, iruleName) => api.get(`/irule/${deviceId}/${iruleName}`);
export const deleteiRule = (deviceId, iruleName) => api.delete(`/irule/${deviceId}/${iruleName}`);

// Monitor Management
export const getMonitors = (deviceId) => api.get(`/monitor/${deviceId}`);

// Node Management
export const getNodes = (deviceId) => api.get(`/node/${deviceId}`);

export default {
  getDevices,
  addDevice,
  removeDevice,
  createVIP,
  getVIPs,
  getVIP,
  deleteVIP,
  createPool,
  getPools,
  getPool,
  deletePool,
  createSSLProfile,
  getSSLProfiles,
  createiRule,
  getiRules,
  getiRule,
  deleteiRule,
  getMonitors,
  getNodes,
};

