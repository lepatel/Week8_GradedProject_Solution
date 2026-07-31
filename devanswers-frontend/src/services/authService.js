import axiosInstance from "../api/axiosInstance.js";
import { AUTH_API } from "../config/config.js";

export const login = async ({ email, password }) => {
  const res = await axiosInstance.post(AUTH_API.LOGIN, { email, password });
  return res.data.data;
};

export const register = async ({ name, email, password, isAdmin }) => {
  const res = await axiosInstance.post(AUTH_API.REGISTER, { name, email, password, isAdmin });
  return res.data.data;
};