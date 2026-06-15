import React from 'react';
import { View, Text, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useAppStore } from '@/store';
import styles from './index.module.scss';

const LoginPage = () => {
  const { login } = useAppStore();

  const handleWxLogin = async () => {
    try {
      const loginRes = await Taro.login();
      if (loginRes.code) {
        await login(loginRes.code);
        Taro.switchTab({ url: '/pages/home/index' });
      } else {
        Taro.showToast({ title: '登录失败', icon: 'none' });
      }
    } catch (err) {
      console.error('[Login] 微信登录失败', err);
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' });
    }
  };

  const handleMockLogin = async () => {
    try {
      await login('mock_test_code');
      Taro.switchTab({ url: '/pages/home/index' });
    } catch (err) {
      console.error('[Login] Mock登录失败', err);
    }
  };

  return (
    <View className={styles.loginPage}>
      <View className={styles.logoSection}>
        <View className={styles.logoIcon}>
          <Text className={styles.logoEmoji}>📖</Text>
        </View>
        <Text className={styles.appName}>阅读打卡</Text>
        <Text className={styles.appDesc}>每天阅读，养成好习惯{'\n'}让阅读成为生活的一部分</Text>
      </View>

      <View className={styles.featuresSection}>
        <View className={styles.featureItem}>
          <View className={`${styles.featureIcon} ${styles.featureIconOrange}`}>
            <Text>📝</Text>
          </View>
          <View className={styles.featureInfo}>
            <Text className={styles.featureTitle}>每日打卡</Text>
            <Text className={styles.featureDesc}>记录阅读页数和时长，养成阅读习惯</Text>
          </View>
        </View>
        <View className={styles.featureItem}>
          <View className={`${styles.featureIcon} ${styles.featureIconGreen}`}>
            <Text>📅</Text>
          </View>
          <View className={styles.featureInfo}>
            <Text className={styles.featureTitle}>打卡日历</Text>
            <Text className={styles.featureDesc}>可视化展示每月打卡记录</Text>
          </View>
        </View>
        <View className={styles.featureItem}>
          <View className={`${styles.featureIcon} ${styles.featureIconYellow}`}>
            <Text>🏆</Text>
          </View>
          <View className={styles.featureInfo}>
            <Text className={styles.featureTitle}>勋章奖励</Text>
            <Text className={styles.featureDesc}>完成阅读任务，赢取勋章和积分</Text>
          </View>
        </View>
      </View>

      <View className={styles.loginSection}>
        <Button className={styles.wxLoginBtn} onClick={handleWxLogin}>
          微信一键登录
        </Button>
        <Button className={styles.wxLoginBtn} onClick={handleMockLogin} style={{ background: '#4A5568', boxShadow: 'none' }}>
          体验登录（无需微信）
        </Button>
        <View className={styles.agreement}>
          <Text>登录即表示同意</Text>
          <Text className={styles.agreementLink}>《用户协议》</Text>
          <Text>和</Text>
          <Text className={styles.agreementLink}>《隐私政策》</Text>
        </View>
      </View>
    </View>
  );
};

export default LoginPage;
