import { useState } from 'react'
import './StudentProfile.css'
import type { StudentProfileData } from './types'
import { calculateProfileCompletion } from './utils/storage'

type StudentProfileProps = {
  profile: StudentProfileData
  onSaveProfile: (profile: StudentProfileData) => void
}

function StudentProfile({ profile: initialProfile, onSaveProfile }: StudentProfileProps) {
  const [profile, setProfile] = useState<StudentProfileData>(initialProfile)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const completion = calculateProfileCompletion(profile)

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setMessage('')
    setError('')
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    })
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (profile.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) {
      setError('Please enter a valid email address.')
      return
    }

    if (profile.graduation.trim() && !/^\d{4}$/.test(profile.graduation.trim())) {
      setError('Graduation year should be a 4-digit year (e.g. 2027).')
      return
    }

    onSaveProfile(profile)
    setMessage('Profile saved and synced to your dashboard & resume builder!')
  }

  return (
    <form className="profile-page" onSubmit={handleSave} noValidate>
      <div className="profile-heading">
        <h2>My Profile</h2>
        <p>Enter your real personal, academic, language, and career details. Placeholders show examples only.</p>
      </div>

      <div className="profile-completion-card">
        <div className="completion-top">
          <div>
            <strong>Profile Completion</strong>
            <p>
              {completion.percent === 100
                ? 'All profile fields are complete!'
                : `Missing: ${completion.missingFields.slice(0, 4).join(', ')}${
                    completion.missingFields.length > 4
                      ? ` +${completion.missingFields.length - 4} more`
                      : ''
                  }`}
            </p>
          </div>
          <span className="completion-score">{completion.percent}%</span>
        </div>
        <div className="completion-track">
          <div className="completion-fill" style={{ width: `${completion.percent}%` }} />
        </div>
      </div>

      <div className="profile-card">
        <h3>Personal Information</h3>

        <div className="profile-form-grid">
          <div>
            <label htmlFor="prof-name">Full Name</label>
            <input
              id="prof-name"
              name="name"
              value={profile.name}
              onChange={handleChange}
              placeholder="e.g. Aarav Sharma"
            />
          </div>

          <div>
            <label htmlFor="prof-email">Email Address</label>
            <input
              id="prof-email"
              name="email"
              type="email"
              value={profile.email}
              onChange={handleChange}
              placeholder="e.g. you@example.com"
            />
          </div>

          <div>
            <label htmlFor="prof-phone">Phone Number</label>
            <input
              id="prof-phone"
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              placeholder="e.g. +91 98765 43210"
            />
          </div>

          <div>
            <label htmlFor="prof-dob">Date of Birth</label>
            <input
              id="prof-dob"
              name="dob"
              type="date"
              value={profile.dob}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="prof-location">Location</label>
            <input
              id="prof-location"
              name="location"
              value={profile.location}
              onChange={handleChange}
              placeholder="e.g. Chennai, India"
            />
          </div>

          <div>
            <label htmlFor="prof-languages">Languages Known</label>
            <input
              id="prof-languages"
              name="languages"
              value={profile.languages}
              onChange={handleChange}
              placeholder="e.g. English, Tamil, Hindi"
            />
          </div>
        </div>
      </div>

      <div className="profile-card">
        <h3>Academic Information</h3>

        <div className="profile-form-grid">
          <div className="full-width">
            <label htmlFor="prof-college">College / University Name</label>
            <input
              id="prof-college"
              name="college"
              value={profile.college}
              onChange={handleChange}
              placeholder="e.g. Anna University / SRM Institute"
            />
          </div>

          <div>
            <label htmlFor="prof-degree">Degree</label>
            <select id="prof-degree" name="degree" value={profile.degree} onChange={handleChange}>
              <option value="">Select degree (e.g. BCA, B.Tech)</option>
              <option value="BCA">BCA</option>
              <option value="B.Sc">B.Sc</option>
              <option value="B.Com">B.Com</option>
              <option value="B.E">B.E</option>
              <option value="B.Tech">B.Tech</option>
              <option value="MCA">MCA</option>
              <option value="MBA">MBA</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="prof-department">Department / Major</label>
            <input
              id="prof-department"
              name="department"
              value={profile.department}
              onChange={handleChange}
              placeholder="e.g. Computer Applications"
            />
          </div>

          <div>
            <label htmlFor="prof-grad">Graduation Year</label>
            <input
              id="prof-grad"
              name="graduation"
              value={profile.graduation}
              onChange={handleChange}
              placeholder="e.g. 2027"
            />
          </div>
        </div>
      </div>

      <div className="profile-card">
        <h3>Career Preferences</h3>

        <div className="profile-form-grid">
          <div>
            <label htmlFor="prof-role">Interested Job Role</label>
            <input
              id="prof-role"
              name="jobRole"
              value={profile.jobRole}
              onChange={handleChange}
              placeholder="e.g. Frontend Developer, Data Analyst"
            />
          </div>

          <div>
            <label htmlFor="prof-exp">Experience Level</label>
            <select
              id="prof-exp"
              name="experience"
              value={profile.experience}
              onChange={handleChange}
            >
              <option value="">Select experience level (e.g. Fresher)</option>
              <option value="Fresher">Fresher</option>
              <option value="Intern">Intern</option>
              <option value="Experienced">Experienced</option>
            </select>
          </div>

          <div className="full-width">
            <label htmlFor="prof-obj">Career Objective / Bio</label>
            <textarea
              id="prof-obj"
              name="objective"
              value={profile.objective}
              onChange={handleChange}
              placeholder="e.g. Seeking a software internship where I can apply React and Python skills to build user-focused applications."
            />
          </div>
        </div>
      </div>

      <div className="profile-actions">
        <button type="submit">Save Profile</button>

        {message && <span className="profile-success">{message}</span>}
        {error && <span className="profile-error">{error}</span>}
      </div>
    </form>
  )
}

export default StudentProfile
