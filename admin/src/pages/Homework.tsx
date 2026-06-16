import React, { useEffect, useState } from 'react';
import { Card, Table, Button, Modal, Form, Input, InputNumber, Tag, Space, message } from 'antd';
import { CheckOutlined, EyeOutlined } from '@ant-design/icons';
import { api } from '../services/api';

const Homework: React.FC = () => {
  const [homework, setHomework] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [currentHomework, setCurrentHomework] = useState<any>(null);
  const [reviewForm] = Form.useForm();
  const [reviewingId, setReviewingId] = useState<number | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getHomework();
      setHomework(data?.list || (data as any[]) || []);
    } catch (err) {
      console.error('加载作业失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewSubmissions = async (record: any) => {
    setCurrentHomework(record);
    try {
      const data = await api.getSubmissions(record.id);
      setSubmissions(data as any[]);
      setReviewModalOpen(true);
    } catch (err) {
      console.error('加载提交列表失败', err);
    }
  };

  const handleReview = (submissionId: number) => {
    setReviewingId(submissionId);
    reviewForm.resetFields();
  };

  const submitReview = async () => {
    if (!reviewingId) return;
    try {
      const values = await reviewForm.validateFields();
      await api.reviewSubmission(reviewingId, {
        teacherComment: values.teacherComment,
        pointsReward: values.pointsReward || 0,
      });
      message.success('批改成功');
      setReviewingId(null);
      reviewForm.resetFields();
      if (currentHomework) {
        const data = await api.getSubmissions(currentHomework.id);
        setSubmissions(data as any[]);
      }
    } catch (err) {
      message.error('批改失败');
    }
  };

  const homeworkColumns = [
    { title: '标题', dataIndex: 'title', key: 'title' },
    { title: '班级', dataIndex: 'class_name', key: 'class_name' },
    { title: '老师', dataIndex: 'teacher_name', key: 'teacher_name' },
    { title: '提交数', dataIndex: 'submit_count', key: 'submit_count' },
    {
      title: '已批改',
      dataIndex: 'reviewed_count',
      key: 'reviewed_count',
      render: (v: number, r: any) => `${v}/${r.submit_count}`,
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Button type="link" icon={<EyeOutlined />} onClick={() => handleViewSubmissions(record)}>
          查看提交
        </Button>
      ),
    },
  ];

  const submissionColumns = [
    { title: '学生', dataIndex: 'student_name', key: 'student_name' },
    {
      title: '内容',
      dataIndex: 'content',
      key: 'content',
      ellipsis: true,
    },
    { title: '提交时间', dataIndex: 'submitted_at', key: 'submitted_at' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'reviewed' ? 'green' : 'orange'}>
          {status === 'reviewed' ? '已批改' : '待批改'}
        </Tag>
      ),
    },
    {
      title: '教师评语',
      dataIndex: 'teacher_comment',
      key: 'teacher_comment',
      render: (v: string) => v || '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        record.status !== 'reviewed' ? (
          <Button type="link" icon={<CheckOutlined />} onClick={() => handleReview(record.id)}>
            批改
          </Button>
        ) : (
          <Tag color="green">已完成</Tag>
        )
      ),
    },
  ];

  return (
    <div>
      <Card title="作业批改">
        <Table columns={homeworkColumns} dataSource={homework} rowKey="id" loading={loading} />
      </Card>

      <Modal
        title={`提交列表 - ${currentHomework?.title || ''}`}
        open={reviewModalOpen}
        onCancel={() => { setReviewModalOpen(false); setReviewingId(null); }}
        footer={null}
        width={800}
      >
        <Table
          columns={submissionColumns}
          dataSource={submissions}
          rowKey="id"
          pagination={false}
          size="small"
        />

        {reviewingId && (
          <Card
            title="批改作业"
            style={{ marginTop: 16 }}
            extra={
              <Space>
                <Button onClick={() => { setReviewingId(null); reviewForm.resetFields(); }}>取消</Button>
                <Button type="primary" onClick={submitReview} style={{ background: '#FF6B35' }}>提交批改</Button>
              </Space>
            }
          >
            <Form form={reviewForm} layout="vertical">
              <Form.Item name="teacherComment" label="教师评语" rules={[{ required: true, message: '请输入评语' }]}>
                <Input.TextArea rows={3} placeholder="请输入评语..." />
              </Form.Item>
              <Form.Item name="pointsReward" label="积分奖励">
                <InputNumber min={0} placeholder="可选，奖励积分" style={{ width: '100%' }} />
              </Form.Item>
            </Form>
          </Card>
        )}
      </Modal>
    </div>
  );
};

export default Homework;
