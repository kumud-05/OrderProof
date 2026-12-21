import { createBrowserRouter } from 'react-router-dom'
import ProtectedRoute from '../components/common/ProtectedRoute'
import AdminLayout from '../layouts/AdminLayout'
import CustomerLayout from '../layouts/CustomerLayout'
import PublicLayout from '../layouts/PublicLayout'
import StaffLayout from '../layouts/StaffLayout'
import HomePage from '../pages/HomePage'
import LoginPage from '../pages/auth/LoginPage'
import RegisterPage from '../pages/auth/RegisterPage'
import AdminAuditLogsPage from '../pages/admin/AuditLogsPage'
import AdminDashboardPage from '../pages/admin/DashboardPage'
import AdminOrdersPage from '../pages/admin/OrdersPage'
import AdminUsersPage from '../pages/admin/UsersPage'
import CustomerApprovalsPage from '../pages/customer/ApprovalsPage'
import CustomerDashboardPage from '../pages/customer/DashboardPage'
import CustomerOrdersPage from '../pages/customer/OrdersPage'
import NotFoundPage from '../pages/errors/NotFoundPage'
import StaffCreateOrderPage from '../pages/staff/CreateOrderPage'
import StaffDashboardPage from '../pages/staff/DashboardPage'
import StaffOrdersPage from '../pages/staff/OrdersPage'
import OrderDetail from '../pages/orders/OrderDetail'
import OrderForm from '../pages/orders/OrderForm'

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute allowedRoles={['Admin']} />,
    children: [
      {
        path: '/admin',
        element: <AdminLayout />,
        children: [
          { path: 'dashboard', element: <AdminDashboardPage /> },
          { path: 'users', element: <AdminUsersPage /> },
          { path: 'orders', element: <AdminOrdersPage /> },
          { path: 'orders/:orderId', element: <OrderDetail basePath="/admin/orders" canManage canArchive canDelete /> },
          { path: 'orders/:orderId/edit', element: <OrderForm basePath="/admin/orders" editing /> },
          { path: 'orders/create', element: <OrderForm basePath="/admin/orders" /> },
          { path: 'audit-logs', element: <AdminAuditLogsPage /> },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute allowedRoles={['Staff']} />,
    children: [
      {
        path: '/staff',
        element: <StaffLayout />,
        children: [
          { path: 'dashboard', element: <StaffDashboardPage /> },
          { path: 'orders', element: <StaffOrdersPage /> },
          { path: 'orders/create', element: <StaffCreateOrderPage /> },
          { path: 'orders/:orderId', element: <OrderDetail basePath="/staff/orders" canManage canDelete /> },
          { path: 'orders/:orderId/edit', element: <OrderForm basePath="/staff/orders" editing /> },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute allowedRoles={['Customer']} />,
    children: [
      {
        path: '/customer',
        element: <CustomerLayout />,
        children: [
          { path: 'dashboard', element: <CustomerDashboardPage /> },
          { path: 'orders', element: <CustomerOrdersPage /> },
          { path: 'orders/:orderId', element: <OrderDetail basePath="/customer/orders" /> },
          { path: 'approvals', element: <CustomerApprovalsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
