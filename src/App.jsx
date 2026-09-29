import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { FullPageSpinner } from './components/Spinner.jsx'
import Toast from './components/Toast.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import PublicLayout from './layouts/PublicLayout.jsx'
import DashboardLayout from './layouts/DashboardLayout.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'

const Home = lazy(() => import('./pages/Home.jsx'))
const Jobs = lazy(() => import('./pages/Jobs.jsx'))
const JobDetails = lazy(() => import('./pages/JobDetails.jsx'))
const Employers = lazy(() => import('./pages/Employers.jsx'))
const EmployerJobs = lazy(() => import('./pages/EmployerJobs.jsx'))
const Workers = lazy(() => import('./pages/Workers.jsx'))
const WorkerProfile = lazy(() => import('./pages/WorkerProfile.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const Help = lazy(() => import('./pages/Help.jsx'))
const Privacy = lazy(() => import('./pages/Privacy.jsx'))
const Terms = lazy(() => import('./pages/Terms.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

const Login = lazy(() => import('./pages/Login.jsx'))
const Register = lazy(() => import('./pages/Register.jsx'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'))
const ResetPassword = lazy(() => import('./pages/ResetPassword.jsx'))

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))
const Coins = lazy(() => import('./pages/Coins.jsx'))
const Settings = lazy(() => import('./pages/Settings.jsx'))
const MyJobs = lazy(() => import('./pages/MyJobs.jsx'))
const MyApplications = lazy(() => import('./pages/MyApplications.jsx'))
const MyBookings = lazy(() => import('./pages/MyBookings.jsx'))
const Notifications = lazy(() => import('./pages/Notifications.jsx'))
const Messages = lazy(() => import('./pages/Messages.jsx'))
const JobForm = lazy(() => import('./pages/JobForm.jsx'))

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers.jsx'))
const AdminJobs = lazy(() => import('./pages/admin/AdminJobs.jsx'))
const AdminApplications = lazy(() => import('./pages/admin/AdminApplications.jsx'))
const AdminBookings = lazy(() => import('./pages/admin/AdminBookings.jsx'))
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments.jsx'))
const AdminRevenue = lazy(() => import('./pages/admin/AdminRevenue.jsx'))
const AdminRozCoins = lazy(() => import('./pages/admin/AdminRozCoins.jsx'))
const AdminCoinRequests = lazy(() => import('./pages/admin/AdminCoinRequests.jsx'))
const AdminReports = lazy(() => import('./pages/admin/AdminReports.jsx'))
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories.jsx'))
const AdminNotifications = lazy(() => import('./pages/admin/AdminNotifications.jsx'))
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings.jsx'))
const AdminLocations = lazy(() => import('./pages/admin/AdminLocations.jsx'))

const withSuspense = (el) => <Suspense fallback={<FullPageSpinner />}>{el}</Suspense>

export default function App() {
  return (
    <>
      <Toast />

      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={withSuspense(<Home />)} />
          <Route path="jobs" element={withSuspense(<Jobs />)} />
          <Route path="jobs/:id" element={withSuspense(<JobDetails />)} />
          <Route path="workers" element={withSuspense(<Workers />)} />
          <Route path="employers" element={withSuspense(<Employers />)} />
          <Route path="employers/:id" element={withSuspense(<EmployerJobs />)} />
          <Route path="workers/:id" element={withSuspense(<WorkerProfile />)} />
          <Route path="about" element={withSuspense(<About />)} />
          <Route path="contact" element={withSuspense(<Contact />)} />
          <Route path="help" element={withSuspense(<Help />)} />
          <Route path="privacy" element={withSuspense(<Privacy />)} />
          <Route path="terms" element={withSuspense(<Terms />)} />
        </Route>

        <Route path="login" element={withSuspense(<Login />)} />
        <Route path="register" element={withSuspense(<Register />)} />
        <Route path="forgot-password" element={withSuspense(<ForgotPassword />)} />
        <Route path="reset-password" element={withSuspense(<ResetPassword />)} />

        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={withSuspense(<Dashboard />)} />
          <Route path="profile" element={withSuspense(<Profile />)} />
          <Route path="coins" element={withSuspense(<Coins />)} />
          <Route path="settings" element={withSuspense(<Settings />)} />
          <Route path="my-jobs" element={withSuspense(<MyJobs />)} />
          <Route path="my-applications" element={withSuspense(<MyApplications />)} />
          <Route path="my-bookings" element={withSuspense(<MyBookings />)} />
          <Route path="notifications" element={withSuspense(<Notifications />)} />
          <Route path="messages" element={withSuspense(<Messages />)} />
          <Route path="messages/:userId" element={withSuspense(<Messages />)} />
          <Route path="jobs/new" element={withSuspense(<JobForm />)} />
          <Route path="jobs/edit/:id" element={withSuspense(<JobForm />)} />
        </Route>

        <Route
          element={
            <ProtectedRoute role="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="admin" element={withSuspense(<AdminDashboard />)} />
          <Route path="admin/users" element={withSuspense(<AdminUsers />)} />
          <Route path="admin/jobs" element={withSuspense(<AdminJobs />)} />
          <Route path="admin/applications" element={withSuspense(<AdminApplications />)} />
          <Route path="admin/bookings" element={withSuspense(<AdminBookings />)} />
          <Route path="admin/payments" element={withSuspense(<AdminPayments />)} />
          <Route path="admin/revenue" element={withSuspense(<AdminRevenue />)} />
          <Route path="admin/rozcoins" element={withSuspense(<AdminRozCoins />)} />
          <Route path="admin/coin-requests" element={withSuspense(<AdminCoinRequests />)} />
          <Route path="admin/reports" element={withSuspense(<AdminReports />)} />
          <Route path="admin/categories" element={withSuspense(<AdminCategories />)} />
          <Route path="admin/notifications" element={withSuspense(<AdminNotifications />)} />
          <Route path="admin/locations" element={withSuspense(<AdminLocations />)} />
          <Route path="admin/settings" element={withSuspense(<AdminSettings />)} />
        </Route>

        <Route path="*" element={withSuspense(<NotFound />)} />
      </Routes>
    </>
  )
}