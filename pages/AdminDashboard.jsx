import React from 'react';
import AdminGuard from '../components/common/AdminGuard';
import AdminDashboardContent from '../components/admin/AdminDashboardContent';

export default function AdminDashboard() {
  return (
    <AdminGuard>
      <AdminDashboardContent />
    </AdminGuard>
  );
}