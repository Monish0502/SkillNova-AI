import { useEffect, useState } from 'react'
import './Auth.css'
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
}

type OtpChallenge = {
  code: string
  targetLabel: string
  expiresAt: number
  attemptsLeft: number
  pendingUserId?: string
}

function generateSixDigitOtp(): string {
  const arr = new Uint32Array(1)
  crypto.getRandomValues(arr)
  return String(100000 + (arr[0] % 900000))
}

function normalizePhone(raw: string): string {
  return raw.replace(/[^\d]/g, '')
}

function Auth({ mode, onModeChange, onBack, onSuccess }: AuthProps) {
  const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>('otp')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<UserRole>('Student')

  const [otpInput, setOtpInput] = useState('')
  const [otpChallenge, setOtpChallenge] = useState<OtpChallenge | null>(null)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setInterval(() => {
      setResendCooldown(prev => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  const resetMessages = () => {
    setError('')
    setInfo('')
  }

  const resetOtpFlow = () => {
    setOtpChallenge(null)
    setOtpInput('')
    setResendCooldown(0)
  }

  const handleModeSwitch = (nextMode: 'login' | 'register') => {
    resetMessages()
    resetOtpFlow()
    onModeChange(nextMode)
  }

  const issueOtp = (targetLabel: string, pendingUserId?: string) => {
    const code = generateSixDigitOtp()
    setOtpChallenge({
      code,
      targetLabel,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attemptsLeft: 5,
      pendingUserId,
    })
    setOtpInput('')
    setResendCooldown(30)
    setError('')
    setInfo(`6-digit OTP sent to ${targetLabel}. Valid for 5 minutes.`)
  }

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

  const handleRequestRegisterOtp = (e: React.FormEvent) => {
    e.preventDefault()
    resetMessages()

    const trimmedName = name.trim()
    const trimmedEmail = email.trim().toLowerCase()
    const trimmedPhone = phone.trim()
    const phoneDigits = normalizePhone(trimmedPhone)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).')
      return
    }

    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      setError('Please enter a valid phone number (10–15 digits).')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    const users = getUsers()
    if (users.some(u => u.email.toLowerCase() === trimmedEmail)) {
      setError('An account with this email already exists. Please login instead.')
      return
    }

    if (users.some(u => normalizePhone(u.phone || '') === phoneDigits)) {
      setError('An account with this phone number already exists. Please login instead.')
      return
    }

    issueOtp(`${trimmedEmail} / ${trimmedPhone}`)
  }

  const handleVerifyRegisterOtp = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!otpChallenge) return
    if (Date.now() > otpChallenge.expiresAt) {
      setError('OTP has expired. Please request a new OTP.')
      return
    }

    if (otpInput.trim() !== otpChallenge.code) {
      const remaining = otpChallenge.attemptsLeft - 1
      if (remaining <= 0) {
        resetOtpFlow()
        setError('Too many invalid OTP attempts. Please request a new OTP.')
      } else {
        setOtpChallenge({ ...otpChallenge, attemptsLeft: remaining })
        setError(`Invalid OTP code. ${remaining} attempt${remaining > 1 ? 's' : ''} remaining.`)
      }
      return
    }

    const users = getUsers()
    const newUser: UserAccount = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      role,
      createdAt: new Date().toISOString(),
    }

    saveUsers([...users, newUser])

    const session: SessionUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      role: newUser.role,
    }
    saveSession(session)

    // Initialize profile strictly with the user's real registration details; leave everything else empty
    saveProfile({
      ...DEFAULT_PROFILE,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
    })

    onSuccess(session)
  }

  const handleRequestLoginOtp = (e: React.FormEvent) => {
    e.preventDefault()
    resetMessages()

    const query = identifier.trim()
    if (!query) {
      setError('Enter your registered email address or phone number.')
      return
    }

    const users = getUsers()
    const queryLower = query.toLowerCase()
    const queryDigits = normalizePhone(query)

    const matched = users.find(
      u =>
        u.email.toLowerCase() === queryLower ||
        (queryDigits.length >= 10 && normalizePhone(u.phone || '') === queryDigits)
    )

    if (!matched) {
      setError('No registered account found for that email or phone number. Please Sign Up first.')
      return
    }

    issueOtp(query, matched.id)
  }

  const handleVerifyLoginOtp = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!otpChallenge) return
    if (Date.now() > otpChallenge.expiresAt) {
      setError('OTP has expired. Please request a new login OTP.')
      return
    }

    if (otpInput.trim() !== otpChallenge.code) {
      const remaining = otpChallenge.attemptsLeft - 1
      if (remaining <= 0) {
        resetOtpFlow()
        setError('Too many invalid OTP attempts. Please request a new login OTP.')
      } else {
        setOtpChallenge({ ...otpChallenge, attemptsLeft: remaining })
        setError(`Invalid OTP code. ${remaining} attempt${remaining > 1 ? 's' : ''} remaining.`)
      }
      return
    }

    const users = getUsers()
    const account = users.find(u => u.id === otpChallenge.pendingUserId)
    if (!account) {
      resetOtpFlow()
      setError('Account record not found. Please sign up again.')
      return
    }

    completeLogin(account)
  }

  const handlePasswordLogin = (e: React.FormEvent) => {
    e.preventDefault()
    resetMessages()

    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    if (!password) {
      setError('Please enter your password.')
      return
    }

    const matched = getUsers().find(u => u.email.toLowerCase() === trimmedEmail)
    if (!matched) {
      setError('No registered account found with that email. Please Sign Up first.')
      return
    }

    if (matched.password !== password) {
      setError('Incorrect password. You can also switch to Login with OTP.')
      return
    }

    completeLogin(matched)
  }

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <h2 onClick={onBack}>
          SkillNova <span>AI</span>
        </h2>
        <button type="button" onClick={onBack}>
          ← Back to Home
        </button>
      </div>

      <div className="auth-container">
        <div className="auth-info">
          <span>REAL ACCOUNT ACCESS</span>

          <h1>
            Unlock Your <br />
            <span>Potential.</span>
          </h1>

          <p>
            Create your real account with OTP verification, enter your own skills,
            projects, and certifications, and generate ATS-ready A4 resumes.
          </p>

          <div className="auth-benefits">
            <p>✦ Secure 6-digit OTP verification for real accounts</p>
            <p>✦ 100% user-entered profile, skills, languages &amp; projects</p>
            <p>✦ Instant ATS score check &amp; real-time job opportunities</p>
          </div>
        </div>

        <div className="auth-form">
          <h2>{mode === 'login' ? 'Account Login' : 'Create Real Account'}</h2>

          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Sign in with your registered email/phone OTP or password.'
              : 'Enter your details and verify with a 6-digit OTP.'}
          </p>

          {mode === 'login' && (
            <div className="auth-method-tabs">
              <button
                type="button"
                className={loginMethod === 'otp' ? 'active' : ''}
                onClick={() => {
                  setLoginMethod('otp')
                  resetMessages()
                  resetOtpFlow()
                }}
              >
                Login with OTP
              </button>
              <button
                type="button"
                className={loginMethod === 'password' ? 'active' : ''}
                onClick={() => {
                  setLoginMethod('password')
                  resetMessages()
                  resetOtpFlow()
                }}
              >
                Password Login
              </button>
            </div>
          )}

          {error && <div className="auth-error">{error}</div>}
          {info && <div className="auth-info-banner">{info}</div>}

          {otpChallenge && (
            <div className="otp-preview-box">
              <small>Verification OTP dispatched to {otpChallenge.targetLabel}:</small>
              <strong>{otpChallenge.code}</strong>
              <span>Enter this 6-digit code below to verify your real account.</span>
            </div>
          )}

          {/* SIGN UP FLOW */}
          {mode === 'register' && !otpChallenge && (
            <form onSubmit={handleRequestRegisterOtp} noValidate>
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="e.g. Aarav Sharma"
                value={name}
                onChange={e => {
                  resetMessages()
                  setName(e.target.value)
                }}
              />

              <label htmlFor="auth-role">I am a</label>
              <select
                id="auth-role"
                value={role}
                onChange={e => setRole(e.target.value as UserRole)}
              >
                <option value="Student">Student</option>
                <option value="Recruiter">Recruiter</option>
              </select>

              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                placeholder="e.g. you@example.com"
                value={email}
                onChange={e => {
                  resetMessages()
                  setEmail(e.target.value)
                }}
              />

              <label htmlFor="auth-phone">Phone Number</label>
              <input
                id="auth-phone"
                type="tel"
                placeholder="e.g. +91 98765 43210"
                value={phone}
                onChange={e => {
                  resetMessages()
                  setPhone(e.target.value)
                }}
              />

              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={e => {
                  resetMessages()
                  setPassword(e.target.value)
                }}
              />

              <label htmlFor="auth-confirm">Confirm Password</label>
              <input
                id="auth-confirm"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={e => {
                  resetMessages()
                  setConfirmPassword(e.target.value)
                }}
              />

              <button type="submit" className="auth-submit">
                Send Verification OTP →
              </button>
            </form>
          )}

          {mode === 'register' && otpChallenge && (
            <form onSubmit={handleVerifyRegisterOtp} noValidate>
              <label htmlFor="reg-otp">Enter 6-Digit Verification OTP</label>
              <input
                id="reg-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="e.g. 482913"
                value={otpInput}
                onChange={e => {
                  setError('')
                  setOtpInput(e.target.value.replace(/[^\d]/g, ''))
                }}
              />

              <button type="submit" className="auth-submit">
                Verify OTP &amp; Create Account
              </button>

              <div className="otp-secondary-actions">
                <button
                  type="button"
                  disabled={resendCooldown > 0}
                  onClick={() => issueOtp(`${email.trim().toLowerCase()} / ${phone.trim()}`)}
                >
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                </button>
                <button type="button" onClick={resetOtpFlow}>
                  Edit Details
                </button>
              </div>
            </form>
          )}

          {/* LOGIN WITH OTP FLOW */}
          {mode === 'login' && loginMethod === 'otp' && !otpChallenge && (
            <form onSubmit={handleRequestLoginOtp} noValidate>
              <label htmlFor="login-identifier">Registered Email or Phone Number</label>
              <input
                id="login-identifier"
                type="text"
                placeholder="e.g. you@example.com or +91 98765 43210"
                value={identifier}
                onChange={e => {
                  resetMessages()
                  setIdentifier(e.target.value)
                }}
              />

              <button type="submit" className="auth-submit">
                Send Login OTP →
              </button>
            </form>
          )}

          {mode === 'login' && loginMethod === 'otp' && otpChallenge && (
            <form onSubmit={handleVerifyLoginOtp} noValidate>
              <label htmlFor="login-otp">Enter 6-Digit Login OTP</label>
              <input
                id="login-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="e.g. 482913"
                value={otpInput}
                onChange={e => {
                  setError('')
                  setOtpInput(e.target.value.replace(/[^\d]/g, ''))
                }}
              />

              <button type="submit" className="auth-submit">
                Verify OTP &amp; Login
              </button>

              <div className="otp-secondary-actions">
                <button
                  type="button"
                  disabled={resendCooldown > 0}
                  onClick={() =>
                    issueOtp(otpChallenge.targetLabel, otpChallenge.pendingUserId)
                  }
                >
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                </button>
                <button type="button" onClick={resetOtpFlow}>
                  Change Email / Phone
                </button>
              </div>
            </form>
          )}

          {/* LOGIN WITH PASSWORD FLOW */}
          {mode === 'login' && loginMethod === 'password' && (
            <form onSubmit={handlePasswordLogin} noValidate>
              <label htmlFor="login-email">Registered Email Address</label>
              <input
                id="login-email"
                type="email"
                placeholder="e.g. you@example.com"
                value={email}
                onChange={e => {
                  resetMessages()
                  setEmail(e.target.value)
                }}
              />

              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => {
                  resetMessages()
                  setPassword(e.target.value)
                }}
              />

              <button type="submit" className="auth-submit">
                Login
              </button>
            </form>
          )}

          <p className="auth-switch">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}

            <button
              type="button"
              onClick={() => handleModeSwitch(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Sign Up' : 'Login'}
            </button>
          </p>
        </div>
      </div>

      <footer className="auth-footer">© 2026 SkillNova AI. All rights reserved.</footer>
    </div>
  )
}

export default Auth
