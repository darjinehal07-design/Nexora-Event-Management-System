import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { renderWith } from '../test/helpers'
import ProtectedRoute from './ProtectedRoute'

const tree = (
  <Routes>
    <Route path="/login" element={<p>Login page</p>} />
    <Route path="/" element={<p>Home page</p>} />
    <Route path="/secret" element={<ProtectedRoute><p>Secret</p></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute adminOnly><p>Admin area</p></ProtectedRoute>} />
  </Routes>
)

describe('ProtectedRoute', () => {
  test('sends logged-out visitors to /login', () => {
    renderWith(tree, { route: '/secret' })
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })
  test('lets logged-in users in', () => {
    renderWith(tree, { route: '/secret', user: { username: 'a', is_staff: false } })
    expect(screen.getByText('Secret')).toBeInTheDocument()
  })
  test('blocks non-admins from admin pages', () => {
    renderWith(tree, { route: '/admin', user: { username: 'a', is_staff: false } })
    expect(screen.getByText('Home page')).toBeInTheDocument()
  })
  test('lets admins into admin pages', () => {
    renderWith(tree, { route: '/admin', user: { username: 'boss', is_staff: true } })
    expect(screen.getByText('Admin area')).toBeInTheDocument()
  })
})
