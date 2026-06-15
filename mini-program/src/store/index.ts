import { create } from 'zustand';
import type { UserInfo, CheckinStats, Book } from '../types';
import Taro from '@tarojs/taro';
import { api } from '../services/api';

interface AppState {
  token: string;
  userInfo: UserInfo | null;
  checkinStats: CheckinStats | null;
  currentBook: Book | null;
  isLoggedIn: boolean;

  setToken: (token: string) => void;
  setUserInfo: (info: UserInfo) => void;
  setCheckinStats: (stats: CheckinStats) => void;
  setCurrentBook: (book: Book | null) => void;
  login: (code: string) => Promise<void>;
  fetchUserInfo: () => Promise<void>;
  fetchCheckinStats: () => Promise<void>;
  logout: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  token: Taro.getStorageSync('token') || '',
  userInfo: null,
  checkinStats: null,
  currentBook: null,
  isLoggedIn: !!Taro.getStorageSync('token'),

  setToken: (token) => {
    Taro.setStorageSync('token', token);
    set({ token, isLoggedIn: true });
  },

  setUserInfo: (userInfo) => set({ userInfo }),

  setCheckinStats: (checkinStats) => {
    if (checkinStats.currentBook) {
      set({ checkinStats, currentBook: checkinStats.currentBook });
    } else {
      set({ checkinStats });
    }
  },

  setCurrentBook: (currentBook) => set({ currentBook }),

  login: async (code) => {
    try {
      const result = await api.login(code);
      const { token, userInfo } = result as any;
      Taro.setStorageSync('token', token);
      Taro.setStorageSync('userInfo', JSON.stringify(userInfo));
      set({ token, isLoggedIn: true });
    } catch (err) {
      console.error('[Login]', err);
      throw err;
    }
  },

  fetchUserInfo: async () => {
    try {
      const data = await api.getUserInfo();
      set({ userInfo: data as UserInfo });
      Taro.setStorageSync('userInfo', JSON.stringify(data));
    } catch (err) {
      console.error('[FetchUserInfo]', err);
    }
  },

  fetchCheckinStats: async () => {
    try {
      const data = await api.getCheckinStats();
      set({
        checkinStats: data as CheckinStats,
        currentBook: (data as CheckinStats).currentBook || null,
      });
    } catch (err) {
      console.error('[FetchCheckinStats]', err);
    }
  },

  logout: () => {
    Taro.removeStorageSync('token');
    Taro.removeStorageSync('userInfo');
    set({ token: '', userInfo: null, checkinStats: null, currentBook: null, isLoggedIn: false });
  },
}));
