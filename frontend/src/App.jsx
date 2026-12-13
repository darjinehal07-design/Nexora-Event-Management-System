import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { Toaster } from 'react-hot-toast'
import AnimatedBackground from './components/AnimatedBackground'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import PageTransition from './components/PageTransition'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './routes/ProtectedRoute'
import About from './pages/About'
import AdminDashboard from './pages/AdminDashboard'
import Contact from './pages/Contact'
import EventDetails from './pages/EventDetails'
import Events from './pages/Events'
import Home from './pages/Home'
import Login from './pages/Login'
import MyBookings from './pages/MyBookings'
import NotFound from './pages/NotFound'
import Register from './pages/Register'

function AppRoutes() {
  const location = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [location.pathname])

  return (
    <AnimatePresence mode="wait">
      <PageTransition key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/my-bookings" element={<ProtectedRoute><MyBookings /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </PageTransition>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AnimatedBackground />
      <div className="app-shell">
        <Navbar />
        <main className="flex-1"><AppRoutes /></main>
        <Footer />
      </div>
      {/* Toast pop-ups. Booking confirmations override this with duration 6000 (6 seconds). */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { background: 'rgba(8,15,27,0.92)', color: '#E8ECF5', border: '1px solid rgba(50,157,210,0.45)', backdropFilter: 'blur(12px)', maxWidth: 420 },
          success: { iconTheme: { primary: '#329DD2', secondary: '#050505' } },
          error: { iconTheme: { primary: '#FF4C2B', secondary: '#050505' } },
        }}
      />
    </AuthProvider>
  )
}
