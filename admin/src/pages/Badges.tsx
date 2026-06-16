import React, { useEffect, useState } from 'react';
import { Card, Table, Button, Modal, Form, Input, InputNumber, Select, Space, Tag, message } from 'antd';
import { PlusOutlined, EditOutlined } from '@ant-design/icons';
import { api } from '../services/api';

const Badges: React.FC = () => {
  const [badges, setBadges] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState<any>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getBadges();
      setBadges(data as any[]);
    } catch (err) {
      console.error('加载勋章失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingBadge(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingBadge(record);
    form.setFieldsValue({
      name: record.name,
      icon: record.icon,
      description: record.description,
      category: record.category,
      conditionType: record.condition_type,
      conditionValue: record.condition_value,
      pointsReward: record.points_reward,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingBadge) {
        await api.updateBadge(editingBadge.id, values);
        message.success('更新成功');
      } else {
        await api.createBadge(values);
        message.success('创建成功');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      message.error('操作失败');
    }
  };

  const categoryMap: Record<string, { label: string; color: string }> = {
    achievement: { label: '成就', color: '#FF6B35' },
    weekly: { label: '周度', color: '#2EC4B6' },
    monthly: { label: '月度', color: '#FBBF24' },
    special: { label: '特殊', color: '#8B5CF6' },
  };

  const columns = [
    { title: '名称', dataIndex: 'name', key: 'name' },
    { title: '图标', dataIndex: 'icon', key: 'icon', width: 80 },
    { title: '描述', dataIndex: 'description', key: 'description' },
    {
      title: '类别',
      dataIndex: 'category',
      key: 'category',
      render: (cat: string) => {
        const info = categoryMap[cat] || { label: cat, color: '#999' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    { title: '条件值', dataIndex: 'condition_value', key: 'condition_value' },
    { title: '积分奖励', dataIndex: 'points_reward', key: 'points_reward' },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card
        title="勋章管理"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} style={{ background: '#FF6B35' }}>
            新建勋章
          </Button>
        }
      >
        <Table columns={columns} dataSource={badges} rowKey="id" loading={loading} pagination={false} />
      </Card>

      <Modal
        title={editingBadge ? '编辑勋章' : '新建勋章'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        okText="确定"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="勋章名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="icon" label="图标标识" rules={[{ required: true }]}>
            <Input placeholder="如: star, medal, trophy" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="category" label="类别" rules={[{ required: true }]}>
            <Select options={[
              { label: '成就', value: 'achievement' },
              { label: '周度', value: 'weekly' },
              { label: '月度', value: 'monthly' },
              { label: '特殊', value: 'special' },
            ]} />
          </Form.Item>
          <Form.Item name="conditionType" label="条件类型" rules={[{ required: true }]}>
            <Select options={[
              { label: '累计打卡天数', value: 'total_checkins' },
              { label: '连续打卡天数', value: 'streak_days' },
              { label: '完成书籍数', value: 'books_finished' },
              { label: '周排名', value: 'weekly_rank' },
              { label: '月排名', value: 'monthly_rank' },
            ]} />
          </Form.Item>
          <Form.Item name="conditionValue" label="条件值" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="pointsReward" label="积分奖励">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Badges;
