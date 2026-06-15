import React, { useState, useEffect } from 'react';
import { View, Text, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useAppStore } from '@/store';
import { api } from '@/services/api';
import { getDaysInMonth, getFirstDayOfWeek, formatDate } from '@/utils';
import { mockCalendarData, mockCheckinStats } from '@/data/mock';
import classnames from 'classnames';
import styles from './index.module.scss';

const WEEK_DAYS = ['日', '一', '二', '三', '四', '五', '六'];

const CalendarPage = () => {
  const { isLoggedIn } = useAppStore();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [calendarData, setCalendarData] = useState(mockCalendarData);
  const [streakDays, setStreakDays] = useState(mockCheckinStats.streakDays);
  const [totalCheckins, setTotalCheckins] = useState(mockCheckinStats.totalCheckins);

  useEffect(() => {
    if (!isLoggedIn) {
      Taro.redirectTo({ url: '/pages/login/index' });
      return;
    }
    loadCalendar();
  }, [isLoggedIn, year, month]);

  const loadCalendar = async () => {
    try {
      const data = await api.getCheckinCalendar(year, month) as any;
      if (data) {
        setCalendarData(data.calendar || {});
        setStreakDays(data.streakDays || 0);
        setTotalCheckins(data.totalCheckins || 0);
      }
    } catch (err) {
      console.error('[Calendar] 加载日历失败', err);
    }
  };

  const prevMonth = () => {
    if (month === 1) {
      setYear(year - 1);
      setMonth(12);
    } else {
      setMonth(month - 1);
    }
  };

  const nextMonth = () => {
    if (month === 12) {
      setYear(year + 1);
      setMonth(1);
    } else {
      setMonth(month + 1);
    }
  };

  const handleMakeup = () => {
    Taro.showModal({
      title: '补打卡',
      content: '补打卡需要消耗20积分，是否继续？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.makeupCheckin({
              checkinDate: formatDate(new Date()),
              startPage: 0,
              endPage: 0,
            });
            Taro.showToast({ title: '补打卡成功', icon: 'success' });
            loadCalendar();
          } catch (err) {
            console.error('[Calendar] 补打卡失败', err);
            Taro.showToast({ title: '补打卡失败', icon: 'none' });
          }
        }
      },
    });
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);
  const today = new Date();
  const todayStr = formatDate(today);
  const monthCheckins = Object.keys(calendarData).length;

  const renderDays = () => {
    const cells = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push(
        <View className={styles.dayCell} key={`empty-${i}`}>
          <View className={styles.dayEmpty} />
        </View>
      );
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isToday = dateStr === todayStr;
      const isChecked = !!calendarData[day];
      const isMakeup = isChecked && calendarData[day].isMakeup;
      const isFuture = new Date(year, month - 1, day) > today;
      const isPast = new Date(year, month - 1, day) < today && !isChecked && !isToday;

      const dayClass = classnames(
        styles.dayInner,
        isChecked && styles.dayChecked,
        isMakeup && styles.dayMakeup,
        isToday && !isChecked && styles.dayToday,
        isPast && styles.dayMissed,
        isFuture && styles.dayFuture,
      );

      cells.push(
        <View className={styles.dayCell} key={day}>
          <View className={dayClass}>
            <Text className={styles.dayNumber}>{day}</Text>
            {isChecked && !isMakeup && <View className={styles.dayDot} />}
            {isMakeup && <View className={`${styles.dayDot} ${styles.dayDotMakeup}`} />}
          </View>
        </View>
      );
    }

    return cells;
  };

  return (
    <View className={styles.calendarPage}>
      <View className={styles.monthNav}>
        <Button className={styles.monthBtn} onClick={prevMonth}>‹</Button>
        <Text className={styles.monthTitle}>{year}年{month}月</Text>
        <Button className={styles.monthBtn} onClick={nextMonth}>›</Button>
      </View>

      <View className={styles.statsBar}>
        <View className={styles.statsItem}>
          <Text className={styles.statsValue}>{streakDays}</Text>
          <Text className={styles.statsLabel}>连续打卡</Text>
        </View>
        <View className={styles.statsItem}>
          <Text className={styles.statsValue}>{totalCheckins}</Text>
          <Text className={styles.statsLabel}>累计打卡</Text>
        </View>
        <View className={styles.statsItem}>
          <Text className={styles.statsValue}>{monthCheckins}</Text>
          <Text className={styles.statsLabel}>本月打卡</Text>
        </View>
      </View>

      <View className={styles.calendarCard}>
        <View className={styles.weekHeader}>
          {WEEK_DAYS.map((d) => (
            <Text className={styles.weekDay} key={d}>{d}</Text>
          ))}
        </View>
        <View className={styles.daysGrid}>
          {renderDays()}
        </View>
        <View className={styles.legend}>
          <View className={styles.legendItem}>
            <View className={`${styles.legendDot} ${styles.legendDotDone}`} />
            <Text className={styles.legendText}>已打卡</Text>
          </View>
          <View className={styles.legendItem}>
            <View className={`${styles.legendDot} ${styles.legendDotMissed}`} />
            <Text className={styles.legendText}>未打卡</Text>
          </View>
          <View className={styles.legendItem}>
            <View className={`${styles.legendDot} ${styles.legendDotMakeup}`} />
            <Text className={styles.legendText}>补打卡</Text>
          </View>
          <View className={styles.legendItem}>
            <View className={`${styles.legendDot} ${styles.legendDotToday}`} />
            <Text className={styles.legendText}>今天</Text>
          </View>
        </View>
      </View>

      <View className={styles.makeupSection}>
        <Text className={styles.makeupTitle}>🔄 补打卡</Text>
        <Text className={styles.makeupDesc}>
          家长可解锁补打卡功能，帮助学生弥补遗漏的打卡记录。补打卡需要消耗积分，请谨慎使用。
        </Text>
        <View className={styles.makeupCost}>
          <Text className={styles.makeupCostText}>消耗 20 积分/次</Text>
        </View>
        <Button className={styles.makeupBtn} onClick={handleMakeup}>申请补打卡</Button>
      </View>
    </View>
  );
};

export default CalendarPage;
