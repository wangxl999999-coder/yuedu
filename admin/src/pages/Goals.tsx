import React, { useEffect, useState } from 'react';
import { Card, Table, Button, Modal, Form, Input, InputNumber, Select, Space, Tag, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { api } from '../services/api';

const Goals: React.FC = () => {
  const [goals, setGoals] = useState<any[]>([]);
  const [badges, setBadges] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<any>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [goalData, badgeData] = await Promise.all([api.getGoals(), api.getBadges()]);
      setGoals(goalData as any[]);
      setBadges(badgeData as any[]);
    } catch (err) {
      console.error('加载数据失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingGoal(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingGoal(record);
    form.setFieldsValue({
      type: record.type,
      target_count: record.target_count,
      target_duration: record.target_duration,
      points_reward: record.points_reward,
      badge_id: record.badge_id,
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteGoal(id);
      message.success('删除成功');
      loadData();
    } catch (err) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingGoal) {
        await api.updateGoal(editingGoal.id, values);
        message.success('更新成功');
      } else {
        await api.createGoal(values);
        message.success('创建成功');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      message.error('操作失败');
    }
  };

  const columns = [
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => (
        <Tag color={type === 'weekly' ? '#FF6B35' : '#2EC4B6'}>
          {type === 'weekly' ? '每周' : '每月'}
        </Tag>
      ),
    },
    { title: '打卡次数', dataIndex: 'target_count', key: 'target_count' },
    {
      title: '时长目标(分钟)',
      dataIndex: 'target_duration',
      key: 'target_duration',
      render: (v: number) => v || '-',
    },
    { title: '积分奖励', dataIndex: 'points_reward', key: 'points_reward' },
    {
      title: '勋章奖励',
      dataIndex: 'badge_name',
      key: 'badge_name',
      render: (v: string) => v || '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card
        title="阅读目标管理"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} style={{ background: '#FF6B35' }}>
            新建目标
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={goals}
          rowKey="id"
          loading={loading}
          pagination={false}
        />
      </Card>

      <Modal
        title={editingGoal ? '编辑目标' : '新建目标'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        okText="确定"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="type" label="目标类型" rules={[{ required: true, message: '请选择类型' }]}>
            <Select options={[
              { label: '每周', value: 'weekly' },
              { label: '每月', value: 'monthly' },
            ]} />
          </Form.Item>
          <Form.Item name="target_count" label="打卡次数目标" rules={[{ required: true, message: '请输入次数' }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="target_duration" label="时长目标(分钟)">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="points_reward" label="积分奖励">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="badge_id" label="勋章奖励">
            <Select
              allowClear
              placeholder="选择勋章"
              options={badges.map((b: any) => ({ label: b.name, value: b.id }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Goals;
