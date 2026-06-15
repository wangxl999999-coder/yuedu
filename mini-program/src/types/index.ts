export interface UserInfo {
  id: number;
  nickname: string;
  avatarUrl: string;
  role: 'student' | 'parent' | 'teacher';
  points: number;
  level: number;
  levelName: string;
  experience: number;
  nextLevelExp: number;
  totalCheckins: number;
  streakDays: number;
  booksFinished: number;
  badges: UserBadge[];
}

export interface UserBadge {
  id: number;
  name: string;
  icon: string;
  description: string;
  category: string;
  earned_at: string;
}

export interface Book {
  id: number;
  user_id: number;
  title: string;
  total_pages: number;
  current_page: number;
  status: 'reading' | 'finished' | 'abandoned';
  progress: number;
}

export interface CheckinRecord {
  id: number;
  user_id: number;
  book_id: number;
  start_page: number;
  end_page: number;
  duration: number;
  audio_url: string;
  note: string;
  checkin_date: string;
  is_makeup: number;
}

export interface CheckinStats {
  streakDays: number;
  totalCheckins: number;
  booksFinished: number;
  todayChecked: boolean;
  weekCheckins: number;
  monthCheckins: number;
  currentBook: Book | null;
  goals: ReadingGoal[];
}

export interface CalendarData {
  year: number;
  month: number;
  calendar: Record<number, CalendarDay>;
  streakDays: number;
  totalCheckins: number;
}

export interface CalendarDay {
  checkinId: number;
  startPage: number;
  endPage: number;
  duration: number;
  hasAudio: boolean;
  isMakeup: boolean;
  bookId: number;
}

export interface ReadingGoal {
  id: number;
  type: 'weekly' | 'monthly';
  target_count: number;
  target_duration: number;
  points_reward: number;
  badge_id: number;
  badge_name: string;
}

export interface Badge {
  id: number;
  name: string;
  icon: string;
  description: string;
  category: 'achievement' | 'weekly' | 'monthly' | 'special';
  condition_type: string;
  condition_value: number;
  points_reward: number;
}

export interface LoginResult {
  token: string;
  userInfo: {
    id: number;
    nickname: string;
    avatarUrl: string;
    role: string;
    points: number;
    level: number;
    experience: number;
  };
}

export interface LevelConfig {
  level: number;
  name: string;
  minExp: number;
  nextExp: number;
}
