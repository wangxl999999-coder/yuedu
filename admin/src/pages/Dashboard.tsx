import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Tag } from 'antd';
import {
  UserOutlined,
  BookOutlined,
  CheckCircleOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { api } from '../services/api';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await api.getStats();
      setStats(data);
    } catch (err) {
      console.error('加载统计数据失败', err);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { title: '用户', dataIndex: 'nickname', key: 'nickname' },
    { title: '书籍', dataIndex: 'book_title', key: 'book_title', render: (t: string) => t || '-' },
    {
      title: '页数',
      key: 'pages',
      render: (_: any, r: any) => `${r.start_page}→${r.end_page}`,
    },
    { title: '日期', dataIndex: 'checkin_date', key: 'checkin_date' },
    {
      title: '状态',
      dataIndex: 'is_makeup',
      key: 'is_makeup',
      render: (v: number) => v ? <Tag color="orange">补打卡</Tag> : <Tag color="green">正常</Tag>,
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="总用户数"
              value={stats?.totalUsers || 0}
              prefix={<UserOutlined style={{ color: '#FF6B35' }} />}
              valueStyle={{ color: '#FF6B35' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="总打卡数"
              value={stats?.totalCheckins || 0}
              prefix={<CheckCircleOutlined style={{ color: '#2EC4B6' }} />}
              valueStyle={{ color: '#2EC4B6' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="今日打卡"
              value={stats?.todayCheckins || 0}
              prefix={<BookOutlined style={{ color: '#FBBF24' }} />}
              valueStyle={{ color: '#D97706' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="总班级数"
              value={stats?.totalClasses || 0}
              prefix={<TeamOutlined style={{ color: '#60A5FA' }} />}
              valueStyle={{ color: '#3B82F6' }}
            />
          </Card>
        </Col>
      </Row>

      <Card title="最近打卡记录" style={{ marginTop: 16 }}>
        <Table
          columns={columns}
          dataSource={stats?.recentCheckins || []}
          rowKey="id"
          loading={loading}
          pagination={false}
          size="middle"
        />
      </Card>
    </div>
  );
};

export default Dashboard;
