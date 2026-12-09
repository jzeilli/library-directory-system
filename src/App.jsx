import { Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ResetPassword from './pages/ResetPassword'
import Books from './pages/Books'
import Authors from './pages/Authors'
import MyLoans from './pages/MyLoans'
import SavedBooks from './pages/SavedBooks'
import AdminLoans from './pages/AdminLoans'
import Dashboard from './pages/Dashboard'
import LoginActivity from './pages/LoginActivity'
import Profile from './pages/Profile'
import AccountSettings from './pages/AccountSettings'
import ChangePassword from './pages/ChangePassword'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout>
              <Books />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <AdminRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </AdminRoute>
        }
      />
      <Route
        path="/authors"
        element={
          <AdminRoute>
            <Layout>
              <Authors />
            </Layout>
          </AdminRoute>
        }
      />
      <Route
        path="/loans"
        element={
          <AdminRoute>
            <Layout>
              <AdminLoans />
            </Layout>
          </AdminRoute>
        }
      />
      <Route
        path="/users"
        element={
          <AdminRoute>
            <Layout>
              <LoginActivity />
            </Layout>
          </AdminRoute>
        }
      />
      <Route
        path="/my-loans"
        element={
          <ProtectedRoute>
            <Layout>
              <MyLoans />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/saved-books"
        element={
          <ProtectedRoute>
            <Layout>
              <SavedBooks />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Layout>
              <Profile />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/account-settings"
        element={
          <ProtectedRoute>
            <Layout>
              <AccountSettings />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/change-password"
        element={
          <ProtectedRoute>
            <Layout>
              <ChangePassword />
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App