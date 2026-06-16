import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Input, Select, Space } from 'antd';
import { api } from '../services/api';

const { Search } = Input;

const Users: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [roleFilter, setRoleFilter] = useState<string | undefined>();
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    loadUsers();
  }, [pagination.current, roleFilter]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data: any = await api.getUsers({
        page: pagination.current,
        pageSize: pagination.pageSize,
        role: roleFilter,
        keyword,
      });
      setUsers(data?.list || []);
      setPagination(prev => ({ ...prev, total: data?.total || 0 }));
    } catch (err) {
      console.error('加载用户失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    setKeyword(value);
    setPagination(prev => ({ ...prev, current: 1 }));
    setTimeout(loadUsers, 100);
  };

  const roleMap: Record<string, { label: string; color: string }> = {
    student: { label: '学生', color: '#2EC4B6' },
    parent: { label: '家长', color: '#FF6B35' },
    teacher: { label: '老师', color: '#60A5FA' },
    admin: { label: '管理员', color: '#8B5CF6' },
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '昵称', dataIndex: 'nickname', key: 'nickname' },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => {
        const info = roleMap[role] || { label: role, color: '#999' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    { title: '等级', dataIndex: 'level', key: 'level', width: 80 },
    { title: '积分', dataIndex: 'points', key: 'points', width: 80 },
    { title: '经验', dataIndex: 'experience', key: 'experience', width: 80 },
    { title: '注册时间', dataIndex: 'created_at', key: 'created_at' },
  ];

  return (
    <div>
      <Card title="用户管理">
        <Space style={{ marginBottom: 16 }}>
          <Select
            placeholder="角色筛选"
            allowClear
            style={{ width: 120 }}
            value={roleFilter}
            onChange={(v) => { setRoleFilter(v); setPagination(prev => ({ ...prev, current: 1 })); }}
            options={[
              { label: '学生', value: 'student' },
              { label: '家长', value: 'parent' },
              { label: '老师', value: 'teacher' },
              { label: '管理员', value: 'admin' },
            ]}
          />
          <Search
            placeholder="搜索昵称/手机号"
            allowClear
            onSearch={handleSearch}
            style={{ width: 240 }}
          />
        </Space>
        <Table
          columns={columns}
          dataSource={users}
          rowKey="id"
          loading={loading}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            onChange: (page) => setPagination(prev => ({ ...prev, current: page })),
          }}
        />
      </Card>
    </div>
  );
};

export default Users;
