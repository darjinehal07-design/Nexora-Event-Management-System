import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWith } from '../test/helpers'
import Login from './Login'
import Register, { validateRegister } from './Register'
import { validateEvent } from '../components/EventFormModal'

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() }, Toaster: () => null }))

describe('Login page', () => {
  const otpStep = { otp_required: true, challenge: 'chal-1', channel: 'email', destination: 'a***@example.com', expires_in: 300, resend_in: 30 }

  test('shows validation errors when empty', async () => {
    const { auth } = renderWith(<Login />)
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(screen.getByText('Enter your email or username.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(auth.login).not.toHaveBeenCalled()
  })
  test('step 1 sends the password and the chosen channel, then asks for the code', async () => {
    const login = vi.fn().mockResolvedValue(otpStep)
    renderWith(<Login />, { authOverrides: { login } })
    await userEvent.type(screen.getByLabelText('Email or username'), 'alice')
    await userEvent.type(screen.getByLabelText('Password'), 'StrongPass123!')
    await userEvent.click(screen.getByLabelText(/Phone \(SMS\)/))
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(login).toHaveBeenCalledWith('alice', 'StrongPass123!', 'phone'))
    expect(await screen.findByText('Enter your code')).toBeInTheDocument()
    expect(screen.getByText('a***@example.com')).toBeInTheDocument()
  })
  test('step 2 verifies the 6-digit code', async () => {
    const login = vi.fn().mockResolvedValue(otpStep)
    const verifyOtp = vi.fn().mockResolvedValue({ username: 'alice', full_name: 'Alice', is_staff: false })
    renderWith(<Login />, { authOverrides: { login, verifyOtp } })
    await userEvent.type(screen.getByLabelText('Email or username'), 'alice')
    await userEvent.type(screen.getByLabelText('Password'), 'StrongPass123!')
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    await userEvent.type(await screen.findByLabelText('Verification code'), '12ab3456')   // letters are ignored
    await userEvent.click(screen.getByRole('button', { name: /verify and log in/i }))
    await waitFor(() => expect(verifyOtp).toHaveBeenCalledWith('chal-1', '123456'))
  })
  test('a short code is rejected before calling the server, a wrong code shows the server message', async () => {
    const login = vi.fn().mockResolvedValue(otpStep)
    const verifyOtp = vi.fn().mockRejectedValue({ response: { data: { code: ['Incorrect code. 4 attempts left.'] } } })
    renderWith(<Login />, { authOverrides: { login, verifyOtp } })
    await userEvent.type(screen.getByLabelText('Email or username'), 'alice')
    await userEvent.type(screen.getByLabelText('Password'), 'StrongPass123!')
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    const input = await screen.findByLabelText('Verification code')
    await userEvent.type(input, '123')
    await userEvent.click(screen.getByRole('button', { name: /verify and log in/i }))
    expect(screen.getByText('Enter the 6-digit code.')).toBeInTheDocument()
    expect(verifyOtp).not.toHaveBeenCalled()
    await userEvent.type(input, '456')
    await userEvent.click(screen.getByRole('button', { name: /verify and log in/i }))
    expect(await screen.findByText('Incorrect code. 4 attempts left.')).toBeInTheDocument()
  })
  test('shows a clear demo-mode notice when the code was only printed in the backend terminal', async () => {
    const login = vi.fn().mockResolvedValue({ ...otpStep, demo_mode: true })
    renderWith(<Login />, { authOverrides: { login } })
    await userEvent.type(screen.getByLabelText('Email or username'), 'alice')
    await userEvent.type(screen.getByLabelText('Password'), 'StrongPass123!')
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(await screen.findByRole('note')).toHaveTextContent(/not really emailed/i)
    expect(screen.getByRole('note')).toHaveTextContent(/backend/i)
  })
  test('no demo notice when the email was really sent', async () => {
    const login = vi.fn().mockResolvedValue({ ...otpStep, demo_mode: false })
    renderWith(<Login />, { authOverrides: { login } })
    await userEvent.type(screen.getByLabelText('Email or username'), 'alice')
    await userEvent.type(screen.getByLabelText('Password'), 'StrongPass123!')
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    await screen.findByText('Enter your code')
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })
  test('resend is locked during the countdown', async () => {
    const login = vi.fn().mockResolvedValue(otpStep)
    renderWith(<Login />, { authOverrides: { login } })
    await userEvent.type(screen.getByLabelText('Email or username'), 'alice')
    await userEvent.type(screen.getByLabelText('Password'), 'StrongPass123!')
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(await screen.findByRole('button', { name: /resend code in/i })).toBeDisabled()
  })
  test('goes straight in when the server has OTP switched off', async () => {
    const login = vi.fn().mockResolvedValue({ user: { username: 'alice', is_staff: false } })
    renderWith(<Login />, { authOverrides: { login } })
    await userEvent.type(screen.getByLabelText('Email or username'), 'alice')
    await userEvent.type(screen.getByLabelText('Password'), 'StrongPass123!')
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(login).toHaveBeenCalled())
    expect(screen.queryByText('Enter your code')).not.toBeInTheDocument()
  })
  test('password visibility toggle works', async () => {
    renderWith(<Login />)
    const input = screen.getByLabelText('Password')
    expect(input).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(input).toHaveAttribute('type', 'text')
  })
})

describe('Register validation', () => {
  const valid = { full_name: 'A B', username: 'ab', email: 'a@b.com', phone: '', password: 'StrongPass1!', confirm_password: 'StrongPass1!' }
  test('accepts valid data', () => expect(validateRegister(valid)).toEqual({}))
  test('rejects mismatch, short and numeric passwords and bad email', () => {
    expect(validateRegister({ ...valid, confirm_password: 'x' }).confirm_password).toBeDefined()
    expect(validateRegister({ ...valid, password: 'short', confirm_password: 'short' }).password).toBeDefined()
    expect(validateRegister({ ...valid, password: '12345678', confirm_password: '12345678' }).password).toBeDefined()
    expect(validateRegister({ ...valid, email: 'nope' }).email).toBeDefined()
    expect(validateRegister({ ...valid, phone: 'abc' }).phone).toBeDefined()
    expect(validateRegister({ ...valid, phone: '98765 43210' }).phone).toBeUndefined()
  })
  test('page blocks submit on invalid form', async () => {
    const { auth } = renderWith(<Register />)
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(screen.getByText('Enter your full name.')).toBeInTheDocument()
    expect(auth.register).not.toHaveBeenCalled()
  })
})

describe('Event form validation', () => {
  const valid = { event_code: 'X1', name: 'N', description: 'D', venue: 'V', category: 'music', date: '2030-01-01', time: '10:00', ticket_price: '10', total_seats: '5' }
  test('valid', () => expect(validateEvent(valid)).toEqual({}))
  test('invalid seats and price', () => {
    expect(validateEvent({ ...valid, total_seats: '0' }).total_seats).toBeDefined()
    expect(validateEvent({ ...valid, total_seats: '2.5' }).total_seats).toBeDefined()
    expect(validateEvent({ ...valid, ticket_price: '-1' }).ticket_price).toBeDefined()
    expect(validateEvent({ ...valid, event_code: ' ' }).event_code).toBeDefined()
  })
})
