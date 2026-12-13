import { useState } from 'react'
import './Auth.css'
import ThemeToggle from './ThemeToggle'
import type { SessionUser, UserAccount, UserRole } from './types'
import {
  DEFAULT_PROFILE,
  getProfile,
  getUsers,
  saveProfile,
  saveSession,
  saveUsers,
} from './utils/storage'

type AuthProps = {
  mode: 'login' | 'register'
  onModeChange: (mode: 'login' | 'register') => void
  onBack: () => void
  onSuccess: (user: SessionUser) => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

function normalizePhone(raw: string): string {
  return raw.replace(/[^\d]/g, '')
}

function Auth({ mode, onModeChange, onBack, onSuccess, theme, onToggleTheme }: AuthProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<UserRole>('Student')
  const [error, setError] = useState('')

  const completeLogin = (account: UserAccount) => {
    const session: SessionUser = {
      id: account.id,
      name: account.name,
      email: account.email,
      phone: account.phone || '',
      role: account.role,
    }
    saveSession(session)
    const currentProfile = getProfile()
    saveProfile({
      ...currentProfile,
      name: currentProfile.name || account.name,
      email: currentProfile.email || account.email,
      phone: currentProfile.phone || account.phone || '',
    })
    onSuccess(session)
  }

  const handleRegister = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const trimmedName = name.trim()
    const trimmedEmail = email.trim().toLowerCase()
    const trimmedPhone = phone.trim()
    const phoneDigits = normalizePhone(trimmedPhone)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (trimmedName.length < 2) return setError('Please enter your full name (at least 2 characters).')
    if (!emailRegex.test(trimmedEmail)) return setError('Please enter a valid email address.')
    if (phoneDigits.length < 10 || phoneDigits.length > 15) return setError('Please enter a valid phone number (10–15 digits).')
    if (password.length < 6) return setError('Password must be at least 6 characters long.')
    if (password !== confirmPassword) return setError('Passwords do not match.')

    const users = getUsers()
    if (users.some(user => user.email.toLowerCase() === trimmedEmail)) {
      return setError('An account with this email already exists. Please log in instead.')
    }
    if (users.some(user => normalizePhone(user.phone || '') === phoneDigits)) {
      return setError('An account with this phone number already exists. Please log in instead.')
    }

    const account: UserAccount = {
      id: `user-${Date.now()}`,
      name: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
      password,
      role,
      createdAt: new Date().toISOString(),
    }
    saveUsers([...users, account])
    saveProfile({ ...DEFAULT_PROFILE, name: account.name, email: account.email, phone: account.phone })
    completeLogin(account)
  }

  const handlePasswordLogin = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    const trimmedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) return setError('Please enter a valid email address.')
    if (!password) return setError('Please enter your password.')

    const account = getUsers().find(user => user.email.toLowerCase() === trimmedEmail)
    if (!account) return setError('No account found with that email. Please sign up first.')
    if (account.password !== password) return setError('Incorrect email or password.')
    completeLogin(account)
  }

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <h2 onClick={onBack}>SkillNova <span>AI</span></h2>
        <div className="auth-brand-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button type="button" onClick={onBack}>← Back to Home</button>
        </div>
      </div>

      <div className="auth-container">
        <div className="auth-info">
          <span>YOUR CAREER, BUILT WITH INTENTION</span>
          <h1>Unlock Your <br /><span>Potential.</span></h1>
          <p>Build a clear professional profile, highlight your best work, and create a polished resume for your next opportunity.</p>
          <div className="auth-benefits">
            <p>✦ Password-based account access</p>
            <p>✦ Your skills, projects, and education in one place</p>
            <p>✦ Resume templates with live preview and export</p>
          </div>
        </div>

        <div className="auth-form">
          <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="auth-subtitle">{mode === 'login' ? 'Log in with your email and password.' : 'Create an account to start building your career profile.'}</p>
          {error && <div className="auth-error" role="alert">{error}</div>}

          {mode === 'register' ? (
            <form onSubmit={handleRegister} noValidate>
              <label htmlFor="auth-name">Full Name</label>
              <input id="auth-name" type="text" autoComplete="name" placeholder="e.g. Aarav Sharma" value={name} onChange={event => setName(event.target.value)} />

              <label htmlFor="auth-role">I am a</label>
              <select id="auth-role" value={role} onChange={event => setRole(event.target.value as UserRole)}>
                <option value="Student">Student</option>
                <option value="Recruiter">Recruiter</option>
              </select>

              <label htmlFor="auth-email">Email Address</label>
              <input id="auth-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} />

              <label htmlFor="auth-phone">Phone Number</label>
              <input id="auth-phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={phone} onChange={event => setPhone(event.target.value)} />

              <label htmlFor="auth-password">Password</label>
              <input id="auth-password" type="password" autoComplete="new-password" placeholder="At least 6 characters" value={password} onChange={event => setPassword(event.target.value)} />

              <label htmlFor="auth-confirm">Confirm Password</label>
              <input id="auth-confirm" type="password" autoComplete="new-password" placeholder="Re-enter your password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} />

              <button type="submit" className="auth-submit">Create Account →</button>
            </form>
          ) : (
            <form onSubmit={handlePasswordLogin} noValidate>
              <label htmlFor="login-email">Email Address</label>
              <input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} />

              <label htmlFor="login-password">Password</label>
              <input id="login-password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} />

              <button type="submit" className="auth-submit">Log In →</button>
            </form>
          )}

          <p className="auth-switch">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            <button type="button" onClick={() => { setError(''); onModeChange(mode === 'login' ? 'register' : 'login') }}>
              {mode === 'login' ? 'Sign Up' : 'Log In'}
            </button>
          </p>
        </div>
      </div>
      <footer className="auth-footer">© 2026 SkillNova AI. All rights reserved.</footer>
    </div>
  )
}

export default Auth

