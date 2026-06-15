import React, { useState, useEffect } from 'react';
import { View, Text, Input, Textarea, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useAppStore } from '@/store';
import { api } from '@/services/api';
import { mockBooks, mockCheckinStats } from '@/data/mock';
import classnames from 'classnames';
import styles from './index.module.scss';

const CheckinPage = () => {
  const { checkinStats, fetchCheckinStats, isLoggedIn } = useAppStore();
  const [currentBook, setCurrentBook] = useState(mockBooks[0]);
  const [isNewBook, setIsNewBook] = useState(false);
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookPages, setNewBookPages] = useState('');
  const [startPage, setStartPage] = useState('');
  const [endPage, setEndPage] = useState('');
  const [note, setNote] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [checkinResult, setCheckinResult] = useState<any>(null);

  useEffect(() => {
    if (!isLoggedIn) {
      Taro.redirectTo({ url: '/pages/login/index' });
      return;
    }
    if (checkinStats?.currentBook) {
      setCurrentBook(checkinStats.currentBook);
      setStartPage(String(checkinStats.currentBook.current_page + 1));
    }
  }, [isLoggedIn, checkinStats]);

  useEffect(() => {
    if (checkinStats?.todayChecked) {
      Taro.showToast({ title: '今日已打卡', icon: 'none' });
    }
  }, []);

  const handleSwitchBook = () => {
    Taro.showActionSheet({
      itemList: [...mockBooks.map(b => b.title), '➕ 添加新书'],
    }).then((res) => {
      if (res.tapIndex < mockBooks.length) {
        const book = mockBooks[res.tapIndex];
        setCurrentBook(book);
        setIsNewBook(false);
        setStartPage(String(book.current_page + 1));
      } else {
        setIsNewBook(true);
        setCurrentBook(null);
      }
    }).catch(() => {});
  };

  const handleRecord = () => {
    if (isRecording) {
      Taro.stopRecord();
      setIsRecording(false);
    } else {
      setIsRecording(true);
      Taro.startRecord({
        success: (res) => {
          console.info('[Checkin] 录音成功', res.tempFilePath);
          setAudioUrl(res.tempFilePath);
          setIsRecording(false);
        },
        fail: (err) => {
          console.error('[Checkin] 录音失败', err);
          setIsRecording(false);
          Taro.showToast({ title: '录音失败', icon: 'none' });
        },
      });
    }
  };

  const handleUploadAudio = () => {
    Taro.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['mp3', 'wav', 'aac', 'm4a'],
    }).then(async (res) => {
      try {
        const url = await api.uploadFile(res.tempFiles[0].path);
        setAudioUrl(url);
        Taro.showToast({ title: '上传成功', icon: 'success' });
      } catch (err) {
        console.error('[Checkin] 上传音频失败', err);
        Taro.showToast({ title: '上传失败', icon: 'none' });
      }
    }).catch(() => {});
  };

  const handleSubmit = async () => {
    if (isNewBook && (!newBookTitle || !newBookPages)) {
      Taro.showToast({ title: '请填写书名和总页数', icon: 'none' });
      return;
    }
    if (!startPage || !endPage) {
      Taro.showToast({ title: '请填写阅读页数', icon: 'none' });
      return;
    }

    const sp = parseInt(startPage);
    const ep = parseInt(endPage);
    if (ep <= sp) {
      Taro.showToast({ title: '结束页需大于起始页', icon: 'none' });
      return;
    }

    setSubmitting(true);
    try {
      let bookId = currentBook?.id;
      if (isNewBook) {
        const bookRes = await api.createBook({ title: newBookTitle, totalPages: parseInt(newBookPages) });
        bookId = (bookRes as any).id;
      }

      const result = await api.createCheckin({
        bookId,
        startPage: sp,
        endPage: ep,
        duration: 0,
        audioUrl,
        note,
      });

      setCheckinResult(result);
      setShowSuccess(true);
      fetchCheckinStats();
    } catch (err) {
      console.error('[Checkin] 打卡失败', err);
      Taro.showToast({ title: '打卡失败，请重试', icon: 'none' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseSuccess = () => {
    setShowSuccess(false);
    Taro.switchTab({ url: '/pages/home/index' });
  };

  return (
    <View className={styles.checkinPage}>
      <View className={styles.section}>
        <Text className={styles.sectionTitle}>📚 阅读书籍</Text>
        {currentBook && !isNewBook ? (
          <View className={styles.bookSelector}>
            <View className={styles.currentBookInfo}>
              <Text className={styles.currentBookTitle}>{currentBook.title}</Text>
              <Text className={styles.currentBookPages}>
                已读 {currentBook.current_page}/{currentBook.total_pages}页 · {currentBook.progress}%
              </Text>
            </View>
            <Button className={styles.switchBookBtn} onClick={handleSwitchBook}>切换</Button>
          </View>
        ) : null}

        {isNewBook && (
          <View className={styles.newBookForm}>
            <View className={styles.formItem}>
              <Text className={styles.formLabel}>书名</Text>
              <Input
                className={styles.formInput}
                placeholder="请输入书名"
                value={newBookTitle}
                onInput={(e) => setNewBookTitle(e.detail.value)}
              />
            </View>
            <View className={styles.formItem}>
              <Text className={styles.formLabel}>总页数</Text>
              <Input
                className={styles.formInput}
                type="number"
                placeholder="请输入总页数"
                value={newBookPages}
                onInput={(e) => setNewBookPages(e.detail.value)}
              />
            </View>
          </View>
        )}
      </View>

      <View className={styles.section}>
        <Text className={styles.sectionTitle}>📄 阅读页数</Text>
        <View className={styles.pageInputs}>
          <View className={styles.pageInputWrap}>
            <Text className={styles.pageInputLabel}>起始页</Text>
            <Input
              className={styles.formInput}
              type="number"
              placeholder="起始页"
              value={startPage}
              onInput={(e) => setStartPage(e.detail.value)}
            />
          </View>
          <Text className={styles.pageDivider}>→</Text>
          <View className={styles.pageInputWrap}>
            <Text className={styles.pageInputLabel}>结束页</Text>
            <Input
              className={styles.formInput}
              type="number"
              placeholder="结束页"
              value={endPage}
              onInput={(e) => setEndPage(e.detail.value)}
            />
          </View>
        </View>
      </View>

      <View className={styles.section}>
        <Text className={styles.sectionTitle}>🎙️ 阅读录音（可选）</Text>
        <View className={styles.audioSection}>
          <Button
            className={classnames(styles.audioBtn, isRecording ? styles.recordBtnActive : styles.recordBtn)}
            onClick={handleRecord}
          >
            {isRecording ? '⏹ 停止录音' : '🎙️ 在线录音'}
          </Button>
          <Button className={classnames(styles.audioBtn, styles.uploadBtn)} onClick={handleUploadAudio}>
            📤 上传音频
          </Button>
        </View>
        {audioUrl && (
          <View className={styles.durationDisplay}>
            <Text className={styles.durationText}>✓</Text>
            <Text className={styles.durationUnit}>已录制/上传音频</Text>
          </View>
        )}
      </View>

      <View className={styles.section}>
        <Text className={styles.sectionTitle}>📝 阅读笔记（可选）</Text>
        <Textarea
          className={styles.noteInput}
          placeholder="记录今天的阅读感想..."
          value={note}
          onInput={(e) => setNote(e.detail.value)}
          maxlength={500}
        />
      </View>

      <Button
        className={styles.submitBtn}
        onClick={handleSubmit}
        disabled={submitting}
      >
        {submitting ? '提交中...' : '✅ 提交打卡'}
      </Button>

      {showSuccess && checkinResult && (
        <View className={styles.successOverlay} onClick={handleCloseSuccess}>
          <View className={styles.successCard}>
            <Text className={styles.successEmoji}>🎉</Text>
            <Text className={styles.successTitle}>打卡成功！</Text>
            <Text className={styles.successInfo}>
              连续打卡 {checkinResult.streakDays} 天{'\n'}
              累计打卡 {checkinResult.totalCheckins} 天{'\n'}
              获得 {checkinResult.pointsEarned} 积分
            </Text>
            <Button className={styles.successBtn} onClick={handleCloseSuccess}>返回首页</Button>
          </View>
        </View>
      )}
    </View>
  );
};

export default CheckinPage;
