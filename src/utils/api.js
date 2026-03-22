import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

export const getHospitals = () => axios.get(`${API_URL}/hospitals`);
export const createHospital = (name) => axios.post(`${API_URL}/hospitals`, { name });
export const getDoctors = (hospitalId) => axios.get(`${API_URL}/doctors${hospitalId ? `?hospitalId=${hospitalId}` : ''}`);
export const registerDoctor = (data) => axios.post(`${API_URL}/doctors`, data);
