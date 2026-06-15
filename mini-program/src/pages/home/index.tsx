import React, { useState, useEffect } from 'react';
import { View, Text, Button } from '@tarojs/components';
import Taro, { usePullDownRefresh } from '@tarojs/taro';
import { useAppStore } from '@/store';
import { getGreeting, getLevelInfo } from '@/utils';
import { mockCheckinStats, mockUserInfo } from '@/data/mock';
import classnames from 'classnames';
import styles from './index.module.scss';

const HomePage = () => {
  const { userInfo, checkinStats, isLoggedIn, fetchUserInfo, fetchCheckinStats } = useAppStore();
  const [stats, setStats] = useState(mockCheckinStats);
  const [user, setUser] = useState(mockUserInfo);

  useEffect(() => {
    if (!isLoggedIn) {
      Taro.redirectTo({ url: '/pages/login/index' });
      return;
    }
    loadData();
  }, [isLoggedIn]);

  usePullDownRefresh(() => {
    loadData().finally(() => {
      Taro.stopPullDownRefresh();
    });
  });

  const loadData = async () => {
    try {
      await Promise.all([fetchUserInfo(), fetchCheckinStats()]);
    } catch (err) {
      console.error('[Home] 加载数据失败', err);
    }
    const currentState = useAppStore.getState();
    if (currentState.checkinStats) setStats(currentState.checkinStats);
    if (currentState.userInfo) setUser(currentState.userInfo);
  };

  const handleCheckin = () => {
    Taro.switchTab({ url: '/pages/checkin/index' });
  };

  const greeting = getGreeting();
  const levelInfo = getLevelInfo(user.level);

  const weeklyProgress = stats.weekCheckins / (stats.goals?.[0]?.target_count || 5);
  const monthlyProgress = stats.monthCheckins / (stats.goals?.[1]?.target_count || 20);

  return (
    <View className={styles.homePage}>
      <View className={styles.headerSection}>
        <Text className={styles.greeting}>{greeting} 👋</Text>
        <Text className={styles.userName}>{user.nickname}</Text>
        <View className={styles.statsRow}>
          <View className={styles.statCard}>
            <Text className={styles.statValue}>{stats.streakDays}</Text>
            <Text className={styles.statLabel}>连续打卡(天)</Text>
          </View>
          <View className={styles.statCard}>
            <Text className={styles.statValue}>{stats.totalCheckins}</Text>
            <Text className={styles.statLabel}>累计打卡(天)</Text>
          </View>
          <View className={styles.statCard}>
            <Text className={styles.statValue}>{stats.booksFinished}</Text>
            <Text className={styles.statLabel}>已完成(本)</Text>
          </View>
        </View>
      </View>

      <View className={styles.contentSection}>
        {stats.currentBook && (
          <View className={styles.progressCard}>
            <View className={styles.progressHeader}>
              <Text className={styles.progressTitle}>当前阅读</Text>
              <Text className={styles.progressBadge}>{levelInfo.name}</Text>
            </View>
            <View className={styles.bookInfo}>
              <View className={styles.bookEmoji}>📖</View>
              <View className={styles.bookDetail}>
                <Text className={styles.bookTitle}>{stats.currentBook.title}</Text>
                <Text className={styles.bookPages}>
                  已读 {stats.currentBook.current_page} / {stats.currentBook.total_pages} 页
                </Text>
              </View>
              <Text className={styles.progressPercent}>{stats.currentBook.progress}%</Text>
            </View>
            <View className={styles.progressBar}>
              <View className={styles.progressFill} style={{ width: `${stats.currentBook.progress}%` }} />
            </View>
          </View>
        )}

        <View className={styles.checkinCard}>
          <View className={styles.checkinHeader}>
            <Text className={styles.checkinTitle}>今日打卡</Text>
            <Text className={classnames(styles.todayStatus, stats.todayChecked ? styles.todayDone : styles.todayPending)}>
              {stats.todayChecked ? '✓ 已打卡' : '待打卡'}
            </Text>
          </View>
          <View className={styles.goalSection}>
            {stats.goals?.map((goal, idx) => {
              const current = idx === 0 ? stats.weekCheckins : stats.monthCheckins;
              const percent = Math.min((current / goal.target_count) * 100, 100);
              return (
                <View className={styles.goalItem} key={goal.id}>
                  <View className={styles.goalLeft}>
                    <Text className={styles.goalName}>{goal.type === 'weekly' ? '本周目标' : '本月目标'}</Text>
                    <Text className={styles.goalProgress}>
                      {current}/{goal.target_count}次 · 完成奖励{goal.points_reward}积分
                    </Text>
                  </View>
                  <View className={styles.goalBar}>
                    <View
                      className={classnames(styles.goalFill, idx === 0 ? styles.goalFillWeekly : styles.goalFillMonthly)}
                      style={{ width: `${percent}%` }}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        <View className={styles.quickActions}>
          <Text className={styles.quickActionsTitle}>快捷操作</Text>
          <View className={styles.actionGrid}>
            <View className={styles.actionItem} onClick={() => Taro.switchTab({ url: '/pages/checkin/index' })}>
              <View className={`${styles.actionIcon} ${styles.actionIcon1}`}>📝</View>
              <Text className={styles.actionText}>去打卡</Text>
            </View>
            <View className={styles.actionItem} onClick={() => Taro.switchTab({ url: '/pages/calendar/index' })}>
              <View className={`${styles.actionIcon} ${styles.actionIcon2}`}>📅</View>
              <Text className={styles.actionText}>打卡日历</Text>
            </View>
            <View className={styles.actionItem} onClick={() => Taro.switchTab({ url: '/pages/profile/index' })}>
              <View className={`${styles.actionIcon} ${styles.actionIcon3}`}>🏆</View>
              <Text className={styles.actionText}>勋章墙</Text>
            </View>
            <View className={styles.actionItem} onClick={() => Taro.switchTab({ url: '/pages/profile/index' })}>
              <View className={`${styles.actionIcon} ${styles.actionIcon4}`}>📊</View>
              <Text className={styles.actionText}>阅读统计</Text>
            </View>
          </View>
        </View>
      </View>

      <View className={styles.checkinBtnWrap}>
        <Button
          className={classnames(styles.checkinBtn, stats.todayChecked && styles.checkinBtnDisabled)}
          onClick={handleCheckin}
          disabled={stats.todayChecked}
        >
          {stats.todayChecked ? '✓ 今日已打卡' : '📝 立即打卡'}
        </Button>
      </View>
    </View>
  );
};

export default HomePage;
