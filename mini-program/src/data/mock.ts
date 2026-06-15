import type { CheckinStats, Book, Badge, UserInfo } from '../types';

export const mockCurrentBook: Book = {
  id: 1,
  user_id: 1,
  title: '小王子',
  total_pages: 156,
  current_page: 89,
  status: 'reading',
  progress: 57,
};

export const mockCheckinStats: CheckinStats = {
  streakDays: 7,
  totalCheckins: 23,
  booksFinished: 2,
  todayChecked: false,
  weekCheckins: 5,
  monthCheckins: 18,
  currentBook: mockCurrentBook,
  goals: [
    { id: 1, type: 'weekly', target_count: 5, target_duration: 60, points_reward: 30, badge_id: 2, badge_name: '阅读小达人' },
    { id: 2, type: 'monthly', target_count: 20, target_duration: 240, points_reward: 100, badge_id: 3, badge_name: '阅读先锋' },
  ],
};

export const mockUserInfo: UserInfo = {
  id: 1,
  nickname: '小明同学',
  avatarUrl: 'https://picsum.photos/id/64/200/200',
  role: 'student',
  points: 168,
  level: 3,
  levelName: '阅读行者',
  experience: 380,
  nextLevelExp: 600,
  totalCheckins: 23,
  streakDays: 7,
  booksFinished: 2,
  badges: [
    { id: 1, name: '阅读新星', icon: 'star', description: '完成首次打卡', category: 'achievement', earned_at: '2026-01-15' },
    { id: 2, name: '坚持不懈', icon: 'fire', description: '连续打卡7天', category: 'achievement', earned_at: '2026-02-20' },
  ],
};

export const mockBooks: Book[] = [
  { id: 1, user_id: 1, title: '小王子', total_pages: 156, current_page: 89, status: 'reading', progress: 57 },
  { id: 2, user_id: 1, title: '夏洛的网', total_pages: 210, current_page: 210, status: 'finished', progress: 100 },
  { id: 3, user_id: 1, title: '草房子', total_pages: 280, current_page: 280, status: 'finished', progress: 100 },
];

export const mockBadges: Badge[] = [
  { id: 1, name: '阅读新星', icon: 'star', description: '完成首次打卡', category: 'achievement', condition_type: 'total_checkins', condition_value: 1, points_reward: 10 },
  { id: 2, name: '阅读小达人', icon: 'medal', description: '累计打卡7天', category: 'achievement', condition_type: 'total_checkins', condition_value: 7, points_reward: 30 },
  { id: 3, name: '阅读先锋', icon: 'rocket', description: '累计打卡30天', category: 'achievement', condition_type: 'total_checkins', condition_value: 30, points_reward: 100 },
  { id: 4, name: '坚持不懈', icon: 'fire', description: '连续打卡7天', category: 'achievement', condition_type: 'streak_days', condition_value: 7, points_reward: 50 },
  { id: 5, name: '习惯养成', icon: 'gem', description: '连续打卡30天', category: 'achievement', condition_type: 'streak_days', condition_value: 30, points_reward: 200 },
  { id: 6, name: '书虫', icon: 'book', description: '完成阅读3本书', category: 'achievement', condition_type: 'books_finished', condition_value: 3, points_reward: 60 },
  { id: 7, name: '周冠军', icon: 'trophy', description: '本周打卡排行榜第一', category: 'weekly', condition_type: 'weekly_rank', condition_value: 1, points_reward: 50 },
  { id: 8, name: '月度之星', icon: 'diamond', description: '本月打卡排行榜第一', category: 'monthly', condition_type: 'monthly_rank', condition_value: 1, points_reward: 100 },
  { id: 9, name: '博览群书', icon: 'library', description: '完成阅读10本书', category: 'achievement', condition_type: 'books_finished', condition_value: 10, points_reward: 200 },
  { id: 10, name: '阅读大师', icon: 'crown', description: '累计打卡100天', category: 'achievement', condition_type: 'total_checkins', condition_value: 100, points_reward: 300 },
];

export const mockCalendarData: Record<number, { checkinId: number; startPage: number; endPage: number; duration: number; hasAudio: boolean; isMakeup: boolean }> = {};
const checkedDays = [1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 14, 15, 17, 18, 19, 20, 21, 22, 24, 25];
checkedDays.forEach((day, idx) => {
  mockCalendarData[day] = {
    checkinId: idx + 1,
    startPage: idx * 10 + 1,
    endPage: (idx + 1) * 10,
    duration: 30 + Math.floor(Math.random() * 30),
    hasAudio: Math.random() > 0.5,
    isMakeup: day === 5,
  };
});
