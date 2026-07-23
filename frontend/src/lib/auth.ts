import Cookies from 'js-cookie';
import api from './axios';
import { Admin } from './types';

export const login = async (email: string, password: string): Promise<{ token: string; admin: Admin }> => {
  const { data } = await api.post('/auth/login', { email, password });
  Cookies.set('token', data.token, { expires: 7 });
  return data;
};

export const logout = () => {
  Cookies.remove('token');
};

export const getToken = () => Cookies.get('token');

export const isAuthenticated = () => !!Cookies.get('token');
