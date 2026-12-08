import { Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Books from './pages/Books'
import Authors from './pages/Authors'
import MyLoans from './pages/MyLoans'
import AdminLoans from './pages/AdminLoans'
import Dashboard from './pages/Dashboard'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Navbar />
            <Books />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <AdminRoute>
            <Navbar />
            <Dashboard />
          </AdminRoute>
        }
      />
      <Route
        path="/authors"
        element={
          <AdminRoute>
            <Navbar />
            <Authors />
          </AdminRoute>
        }
      />
      <Route
        path="/loans"
        element={
          <AdminRoute>
            <Navbar />
            <AdminLoans />
          </AdminRoute>
        }
      />
      <Route
        path="/my-loans"
        element={
          <ProtectedRoute>
            <Navbar />
            <MyLoans />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App