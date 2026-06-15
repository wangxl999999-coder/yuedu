import React, { useEffect, useState } from 'react';
import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useAppStore } from '@/store';
import { getLevelInfo, getBadgeIcon } from '@/utils';
import { mockUserInfo, mockBadges } from '@/data/mock';
import classnames from 'classnames';
import styles from './index.module.scss';

const ProfilePage = () => {
  const { isLoggedIn, userInfo, fetchUserInfo, logout } = useAppStore();
  const [user, setUser] = useState(mockUserInfo);
  const [badges, setBadges] = useState(mockBadges);
  const earnedBadgeIds = new Set(user.badges.map(b => b.id));

  useEffect(() => {
    if (!isLoggedIn) {
      Taro.redirectTo({ url: '/pages/login/index' });
      return;
    }
    loadData();
  }, [isLoggedIn]);

  const loadData = async () => {
    try {
      await fetchUserInfo();
      const currentState = useAppStore.getState();
      if (currentState.userInfo) setUser(currentState.userInfo);
    } catch (err) {
      console.error('[Profile] 加载用户信息失败', err);
    }
  };

  const levelInfo = getLevelInfo(user.level);
  const expPercent = user.nextLevelExp > 0
    ? Math.round((user.experience / user.nextLevelExp) * 100)
    : 100;

  const handleLogout = () => {
    Taro.showModal({
      title: '提示',
      content: '确定退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          logout();
          Taro.redirectTo({ url: '/pages/login/index' });
        }
      },
    });
  };

  const handleMenuClick = (type: string) => {
    Taro.showToast({ title: '功能开发中...', icon: 'none' });
  };

  return (
    <View className={styles.profilePage}>
      <View className={styles.profileHeader}>
        <View className={styles.avatar}>👤</View>
        <View className={styles.userInfo}>
          <Text className={styles.nickName}>{user.nickname}</Text>
          <View className={styles.levelTag}>
            <Text>{levelInfo.name} Lv.{user.level}</Text>
          </View>
        </View>
      </View>

      <View className={styles.levelSection}>
        <View className={styles.levelHeader}>
          <Text className={styles.levelName}>{levelInfo.name}</Text>
          <Text className={styles.levelExp}>{user.experience}/{user.nextLevelExp} 经验</Text>
        </View>
        <View className={styles.levelBar}>
          <View className={styles.levelFill} style={{ width: `${expPercent}%` }} />
        </View>
        <View className={styles.pointsRow}>
          <View className={styles.pointsItem}>
            <Text className={styles.pointsValue}>{user.points}</Text>
            <Text className={styles.pointsLabel}>积分</Text>
          </View>
          <View className={styles.pointsItem}>
            <Text className={styles.pointsValue}>{user.totalCheckins}</Text>
            <Text className={styles.pointsLabel}>累计打卡</Text>
          </View>
          <View className={styles.pointsItem}>
            <Text className={styles.pointsValue}>{user.streakDays}</Text>
            <Text className={styles.pointsLabel}>连续打卡</Text>
          </View>
          <View className={styles.pointsItem}>
            <Text className={styles.pointsValue}>{user.booksFinished}</Text>
            <Text className={styles.pointsLabel}>完成书籍</Text>
          </View>
        </View>
      </View>

      <View className={styles.badgeSection}>
        <View className={styles.badgeHeader}>
          <Text className={styles.badgeTitle}>🏆 勋章墙</Text>
          <Text className={styles.badgeMore}>查看全部 ›</Text>
        </View>
        <View className={styles.badgeGrid}>
          {badges.slice(0, 8).map((badge) => {
            const isEarned = earnedBadgeIds.has(badge.id);
            return (
              <View className={styles.badgeItem} key={badge.id} onClick={() => handleMenuClick('badge')}>
                <View className={classnames(styles.badgeIcon, isEarned ? styles.badgeIconEarned : styles.badgeIconLocked)}>
                  <Text>{getBadgeIcon(badge.icon)}</Text>
                </View>
                <Text className={classnames(styles.badgeName, !isEarned && styles.badgeNameLocked)}>
                  {badge.name}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <View className={styles.menuSection}>
        <View className={styles.menuItem} onClick={() => handleMenuClick('points')}>
          <View className={styles.menuLeft}>
            <Text className={styles.menuIcon}>💰</Text>
            <Text className={styles.menuText}>积分明细</Text>
          </View>
          <Text className={styles.menuArrow}>›</Text>
        </View>
        <View className={styles.menuItem} onClick={() => handleMenuClick('books')}>
          <View className={styles.menuLeft}>
            <Text className={styles.menuIcon}>📚</Text>
            <Text className={styles.menuText}>阅读书架</Text>
          </View>
          <Text className={styles.menuArrow}>›</Text>
        </View>
        <View className={styles.menuItem} onClick={() => handleMenuClick('class')}>
          <View className={styles.menuLeft}>
            <Text className={styles.menuIcon}>🏫</Text>
            <Text className={styles.menuText}>我的班级</Text>
          </View>
          <Text className={styles.menuArrow}>›</Text>
        </View>
        <View className={styles.menuItem} onClick={() => handleMenuClick('homework')}>
          <View className={styles.menuLeft}>
            <Text className={styles.menuIcon}>📋</Text>
            <Text className={styles.menuText}>我的作业</Text>
          </View>
          <Text className={styles.menuArrow}>›</Text>
        </View>
        <View className={styles.menuItem} onClick={() => handleMenuClick('reminder')}>
          <View className={styles.menuLeft}>
            <Text className={styles.menuIcon}>⏰</Text>
            <Text className={styles.menuText}>打卡提醒</Text>
          </View>
          <Text className={styles.menuArrow}>›</Text>
        </View>
        <View className={styles.menuItem} onClick={() => handleMenuClick('settings')}>
          <View className={styles.menuLeft}>
            <Text className={styles.menuIcon}>⚙️</Text>
            <Text className={styles.menuText}>设置</Text>
          </View>
          <Text className={styles.menuArrow}>›</Text>
        </View>
      </View>

      <View className={styles.logoutBtn} onClick={handleLogout}>
        <Text>退出登录</Text>
      </View>
    </View>
  );
};

export default ProfilePage;
