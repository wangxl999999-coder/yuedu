import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Goals from './pages/Goals';
import Badges from './pages/Badges';
import Homework from './pages/Homework';
import Users from './pages/Users';

const App: React.FC = () => {
  const token = localStorage.getItem('admin_token');
  const isLoggedIn = !!token;

  return (
    <Routes>
      <Route path="/login" element={isLoggedIn ? <Navigate to="/" /> : <Login />} />
      <Route path="/" element={isLoggedIn ? <MainLayout /> : <Navigate to="/login" />}>
        <Route index element={<Dashboard />} />
        <Route path="goals" element={<Goals />} />
        <Route path="badges" element={<Badges />} />
        <Route path="homework" element={<Homework />} />
        <Route path="users" element={<Users />} />
      </Route>
    </Routes>
  );
};

export default App;
