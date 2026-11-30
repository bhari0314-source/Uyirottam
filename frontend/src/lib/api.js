import axios from "axios";

// Empty = same origin ("/api"), which the dev server proxies to the backend (src/setupProxy.js).
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";
export const API = `${BACKEND_URL}/api`;

const client = axios.create({ baseURL: API });

export const getAIStatus = () => client.get("/ai/status").then((r) => r.data);
export const aiProcess = (payload) => client.post("/ai/process", payload).then((r) => r.data);
export const aiDoctor = (payload) => client.post("/ai/doctor", payload).then((r) => r.data);
export const createConsult = (title) => client.post("/consultations", { title }).then((r) => r.data);
export const listConsults = () => client.get("/consultations").then((r) => r.data);
export const getConsult = (id) => client.get(`/consultations/${id}`).then((r) => r.data);
export const saveConsult = (id, data) => client.put(`/consultations/${id}`, data).then((r) => r.data);
export const deleteConsult = (id) => client.delete(`/consultations/${id}`).then((r) => r.data);
