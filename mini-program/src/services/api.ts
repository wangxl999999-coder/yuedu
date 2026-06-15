import Taro from '@tarojs/taro';

const BASE_URL = 'http://localhost:3000';

interface RequestOptions {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: any;
  header?: Record<string, string>;
}

function getToken(): string {
  return Taro.getStorageSync('token') || '';
}

async function request<T = any>(options: RequestOptions): Promise<T> {
  const token = getToken();
  const header: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.header,
  };

  if (token) {
    header['Authorization'] = `Bearer ${token}`;
  }

  try {
    const res = await Taro.request({
      url: `${BASE_URL}${options.url}`,
      method: options.method || 'GET',
      data: options.data,
      header,
    });

    if (res.data.code === 0) {
      return res.data.data;
    }

    if (res.data.code === 401) {
      Taro.removeStorageSync('token');
      Taro.removeStorageSync('userInfo');
      Taro.redirectTo({ url: '/pages/login/index' });
      throw new Error('登录已过期');
    }

    throw new Error(res.data.message || '请求失败');
  } catch (err) {
    console.error('[API]', options.url, err);
    throw err;
  }
}

export const api = {
  login: (code: string) => request({ url: '/api/auth/login', method: 'POST', data: { code } }),
  updateProfile: (data: any) => request({ url: '/api/auth/profile', method: 'POST', data }),
  getUserInfo: () => request({ url: '/api/auth/userinfo' }),

  createCheckin: (data: any) => request({ url: '/api/checkin', method: 'POST', data }),
  getCheckinCalendar: (year: number, month: number) =>
    request({ url: `/api/checkin/calendar?year=${year}&month=${month}` }),
  getCheckinStats: () => request({ url: '/api/checkin/stats' }),
  makeupCheckin: (data: any) => request({ url: '/api/checkin/makeup', method: 'POST', data }),

  getBooks: (status?: string) => request({ url: `/api/books${status ? `?status=${status}` : ''}` }),
  createBook: (data: any) => request({ url: '/api/books', method: 'POST', data }),
  getCurrentBook: () => request({ url: '/api/books/current' }),

  uploadFile: (filePath: string) => {
    const token = getToken();
    return new Promise<string>((resolve, reject) => {
      Taro.uploadFile({
        url: `${BASE_URL}/api/upload`,
        filePath,
        name: 'file',
        header: token ? { Authorization: `Bearer ${token}` } : {},
        success: (res) => {
          const data = JSON.parse(res.data);
          if (data.code === 0) {
            resolve(data.data.url);
          } else {
            reject(new Error(data.message));
          }
        },
        fail: (err) => {
          console.error('[Upload]', err);
          reject(err);
        },
      });
    });
  },
};
