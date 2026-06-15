import dayjs from 'dayjs';

export function formatStreakDays(days: number): string {
  if (days >= 30) return `${days}天`;
  return `${days}天`;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 12) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function getFirstDayOfWeek(year: number, month: number): number {
  return new Date(year, month - 1, 1).getDay();
}

export function formatDate(date: Date): string {
  return dayjs(date).format('YYYY-MM-DD');
}

export function isToday(dateStr: string): boolean {
  return dateStr === formatDate(new Date());
}

export function getLevelInfo(level: number): { name: string; color: string } {
  const levels: Record<number, { name: string; color: string }> = {
    1: { name: '阅读萌新', color: '#94A3B8' },
    2: { name: '阅读学徒', color: '#60A5FA' },
    3: { name: '阅读行者', color: '#2EC4B6' },
    4: { name: '阅读达人', color: '#FBBF24' },
    5: { name: '阅读专家', color: '#FF6B35' },
    6: { name: '阅读大师', color: '#F59E0B' },
    7: { name: '阅读宗师', color: '#EF4444' },
    8: { name: '阅读传奇', color: '#8B5CF6' },
    9: { name: '阅读圣者', color: '#EC4899' },
    10: { name: '阅读之神', color: '#FF6B35' },
  };
  return levels[level] || levels[1];
}

export function getBadgeIcon(icon: string): string {
  const icons: Record<string, string> = {
    star: '⭐',
    medal: '🏅',
    rocket: '🚀',
    crown: '👑',
    trophy: '🏆',
    diamond: '💎',
    fire: '🔥',
    gem: '💎',
    book: '📖',
    library: '📚',
  };
  return icons[icon] || '🎖️';
}
