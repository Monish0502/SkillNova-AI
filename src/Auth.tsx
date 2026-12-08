import { useState } from 'react'
import './Auth.css'
import { DEMO_SKILLS } from './data/mockData'
import type { SessionUser, UserAccount, UserRole } from './types'
import {
  getProfile,
  getSkills,
  getUsers,
  saveProfile,
  saveSession,
  saveSkills,
  saveUsers,
} from './utils/storage'

type AuthProps = {
  mode: 'login' | 'register'
  onModeChange: (mode: 'login' | 'register') => void
  onBack: () => void
  onSuccess: (user: SessionUser) => void
}

function Auth({ mode, onModeChange, onBack, onSuccess }: AuthProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<UserRole>('Student')
  const [error, setError] = useState('')

  const resetFormErrors = () => setError('')

  const handleModeSwitch = (nextMode: 'login' | 'register') => {
    setError('')
    onModeChange(nextMode)
  }

  const handleDemoLogin = (demoRole: UserRole) => {
    const demoUser: SessionUser = {
      id: demoRole === 'Student' ? 'demo-student' : 'demo-recruiter',
      name: demoRole === 'Student' ? 'Aarav Sharma' : 'Priya Nair',
      email: demoRole === 'Student' ? 'aarav.student@skillnova.ai' : 'priya.recruiter@skillnova.ai',
      role: demoRole,
    }

    saveSession(demoUser)

    const currentProfile = getProfile()
    if (!currentProfile.name.trim()) {
      saveProfile({
        ...currentProfile,
        name: demoUser.name,
        email: demoUser.email,
        location: currentProfile.location || 'Chennai',
        college: currentProfile.college || 'SRM Institute of Technology',
        jobRole: currentProfile.jobRole || 'Frontend Developer',
        objective:
          currentProfile.objective ||
          'Passionate computer science student building responsive web applications and learning AI-driven workflows.',
      })
    }

    if (demoRole === 'Student' && getSkills().length === 0) {
      saveSkills(DEMO_SKILLS)
    }

    onSuccess(demoUser)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const trimmedEmail = email.trim().toLowerCase()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    const users = getUsers()

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).')
        return
      }

      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }

      const existing = users.find(u => u.email.toLowerCase() === trimmedEmail)
      if (existing) {
        setError('An account with this email already exists. Please login instead.')
        return
      }

      const newUser: UserAccount = {
        id: `user-${Date.now()}`,
        name: name.trim(),
        email: trimmedEmail,
        password,
        role,
        createdAt: new Date().toISOString(),
      }

      saveUsers([...users, newUser])

      const session: SessionUser = {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      }
      saveSession(session)

      const existingProfile = getProfile()
      saveProfile({
        ...existingProfile,
        name: newUser.name,
        email: newUser.email,
      })

      onSuccess(session)
      return
    }

    // Login flow
    const matched = users.find(u => u.email.toLowerCase() === trimmedEmail)
    if (!matched) {
      setError('No account found with that email. Sign up or try the Demo Account below.')
      return
    }

    if (matched.password !== password) {
      setError('Incorrect password. Please try again.')
      return
    }

    const session: SessionUser = {
      id: matched.id,
      name: matched.name,
      email: matched.email,
      role: matched.role,
    }
    saveSession(session)
    onSuccess(session)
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
          <span>YOUR FUTURE STARTS HERE</span>

          <h1>
            Unlock Your <br />
            <span>Potential.</span>
          </h1>

          <p>
            Build your skills, discover opportunities,
            and take the next step towards your dream career.
          </p>

          <div className="auth-benefits">
            <p>✦ AI-powered career guidance &amp; interactive roadmaps</p>
            <p>✦ Instant PDF resume scoring &amp; ATS keyword check</p>
            <p>✦ Personalized job &amp; internship matching</p>
          </div>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <h2>{mode === 'login' ? 'Welcome Back!' : 'Create Account'}</h2>

          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Login to continue your journey.'
              : 'Join SkillNova AI and build your future.'}
          </p>

          {error && <div className="auth-error">{error}</div>}

          {mode === 'register' && (
            <>
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={e => {
                  resetFormErrors()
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
            </>
          )}

          <label htmlFor="auth-email">Email Address</label>
          <input
            id="auth-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={e => {
              resetFormErrors()
              setEmail(e.target.value)
            }}
          />

          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            placeholder="Minimum 6 characters"
            value={password}
            onChange={e => {
              resetFormErrors()
              setPassword(e.target.value)
            }}
          />

          {mode === 'register' && (
            <>
              <label htmlFor="auth-confirm">Confirm Password</label>
              <input
                id="auth-confirm"
                type="password"
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={e => {
                  resetFormErrors()
                  setConfirmPassword(e.target.value)
                }}
              />
            </>
          )}

          <button type="submit" className="auth-submit">
            {mode === 'login' ? 'Login' : 'Create Account'}
          </button>

          <div className="auth-demo-divider">
            <span>or explore instantly</span>
          </div>

          <div className="auth-demo-actions">
            <button
              type="button"
              className="auth-demo-btn"
              onClick={() => handleDemoLogin('Student')}
            >
              Demo Student
            </button>
            <button
              type="button"
              className="auth-demo-btn secondary"
              onClick={() => handleDemoLogin('Recruiter')}
            >
              Demo Recruiter
            </button>
          </div>

          <p className="auth-switch">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}

            <button
              type="button"
              onClick={() => handleModeSwitch(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Sign Up' : 'Login'}
            </button>
          </p>
        </form>
      </div>

      <footer className="auth-footer">© 2026 SkillNova AI. All rights reserved.</footer>
    </div>
  )
}

export default Auth
