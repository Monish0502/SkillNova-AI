import { useState } from 'react'
import './Settings.css'
import type { AppSettings, SessionUser, UserRole } from './types'

type SettingsProps = {
  user: SessionUser
  settings: AppSettings
  onUpdateUser: (updated: SessionUser) => void
  onUpdateSettings: (settings: AppSettings) => void
  onLoadDemoData: () => void
  onExportData: () => void
  onResetAllData: () => void
}

function Settings({
  user,
  settings,
  onUpdateUser,
  onUpdateSettings,
  onLoadDemoData,
  onExportData,
  onResetAllData,
}: SettingsProps) {
  const [name, setName] = useState(user.name)
  const [role, setRole] = useState<UserRole>(user.role)
  const [statusMessage, setStatusMessage] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  const handleAccountSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    onUpdateUser({
      ...user,
      name: name.trim(),
      role,
    })
    setStatusMessage('Account settings updated.')
  }

  const toggleSetting = (key: keyof AppSettings) => {
    const next = { ...settings, [key]: !settings[key] }
    onUpdateSettings(next)
    setStatusMessage('Notification preferences saved.')
  }

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <h2>Settings</h2>
        <p>Manage your account preferences, notifications, and workspace data.</p>
      </div>

      {statusMessage && <div className="settings-banner">{statusMessage}</div>}

      <form className="settings-card" onSubmit={handleAccountSave}>
        <h3>Account Details</h3>
        <div className="settings-grid">
          <div>
            <label htmlFor="set-name">Display Name</label>
            <input
              id="set-name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="set-email">Email</label>
            <input id="set-email" type="email" value={user.email} disabled />
          </div>

          <div>
            <label htmlFor="set-role">Account Mode</label>
            <select
              id="set-role"
              value={role}
              onChange={e => setRole(e.target.value as UserRole)}
            >
              <option value="Student">Student</option>
              <option value="Recruiter">Recruiter</option>
            </select>
          </div>
        </div>

        <button type="submit" className="settings-primary-btn">
          Save Account Changes
        </button>
      </form>

      <div className="settings-card">
        <h3>Notification Preferences</h3>
        <div className="settings-toggles">
          <label className="toggle-row">
            <div>
              <strong>Skill &amp; Profile Reminders</strong>
              <small>Notify me when completing my profile unlocks better matches.</small>
            </div>
            <input
              type="checkbox"
              checked={settings.emailAlerts}
              onChange={() => toggleSetting('emailAlerts')}
            />
          </label>

          <label className="toggle-row">
            <div>
              <strong>Job Match Alerts</strong>
              <small>Highlight new internships and full-time jobs matching my skills.</small>
            </div>
            <input
              type="checkbox"
              checked={settings.jobMatchAlerts}
              onChange={() => toggleSetting('jobMatchAlerts')}
            />
          </label>

          <label className="toggle-row">
            <div>
              <strong>Weekly Career Digest</strong>
              <small>Summarize roadmap progress and resume recommendations.</small>
            </div>
            <input
              type="checkbox"
              checked={settings.weeklyDigest}
              onChange={() => toggleSetting('weeklyDigest')}
            />
          </label>
        </div>
      </div>

      <div className="settings-card">
        <h3>Workspace Data &amp; Demo</h3>
        <p className="settings-desc">
          Populate sample student data to preview AI matching, export a JSON backup, or reset your local workspace.
        </p>

        <div className="settings-data-actions">
          <button
            type="button"
            className="settings-secondary-btn"
            onClick={() => {
              onLoadDemoData()
              setStatusMessage('Sample student profile, skills, and resume analysis loaded!')
            }}
          >
            Load Sample Data
          </button>

          <button
            type="button"
            className="settings-secondary-btn"
            onClick={() => {
              onExportData()
              setStatusMessage('Workspace backup downloaded as JSON.')
            }}
          >
            Export My Data (JSON)
          </button>

          {!confirmReset ? (
            <button
              type="button"
              className="settings-danger-btn"
              onClick={() => setConfirmReset(true)}
            >
              Reset Local Data
            </button>
          ) : (
            <div className="reset-confirm-group">
              <button
                type="button"
                className="settings-danger-btn"
                onClick={() => {
                  onResetAllData()
                  setConfirmReset(false)
                }}
              >
                Confirm Reset
              </button>
              <button
                type="button"
                className="settings-secondary-btn"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Settings
