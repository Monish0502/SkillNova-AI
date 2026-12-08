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
    setMessage('Profile saved and synced to your dashboard!')
  }

  return (
    <form className="profile-page" onSubmit={handleSave} noValidate>
      <div className="profile-heading">
        <h2>My Profile</h2>
        <p>Manage your personal, academic, and career information.</p>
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
              placeholder="Enter your name"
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
              placeholder="Enter your email"
            />
          </div>

          <div>
            <label htmlFor="prof-phone">Phone Number</label>
            <input
              id="prof-phone"
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              placeholder="Enter phone number"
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

          <div className="full-width">
            <label htmlFor="prof-location">Location</label>
            <input
              id="prof-location"
              name="location"
              value={profile.location}
              onChange={handleChange}
              placeholder="e.g. Chennai, India"
            />
          </div>
        </div>
      </div>

      <div className="profile-card">
        <h3>Academic Information</h3>

        <div className="profile-form-grid">
          <div className="full-width">
            <label htmlFor="prof-college">College Name</label>
            <input
              id="prof-college"
              name="college"
              value={profile.college}
              onChange={handleChange}
              placeholder="Enter college name"
            />
          </div>

          <div>
            <label htmlFor="prof-degree">Degree</label>
            <select id="prof-degree" name="degree" value={profile.degree} onChange={handleChange}>
              <option>BCA</option>
              <option>B.Sc</option>
              <option>B.Com</option>
              <option>B.E</option>
              <option>B.Tech</option>
              <option>MCA</option>
              <option>MBA</option>
              <option>Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="prof-department">Department</label>
            <input
              id="prof-department"
              name="department"
              value={profile.department}
              onChange={handleChange}
              placeholder="Enter department"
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
        <h3>Career Information</h3>

        <div className="profile-form-grid">
          <div>
            <label htmlFor="prof-role">Preferred Job Role</label>
            <input
              id="prof-role"
              name="jobRole"
              value={profile.jobRole}
              onChange={handleChange}
              placeholder="e.g. Frontend Developer"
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
              <option>Fresher</option>
              <option>Intern</option>
              <option>Experienced</option>
            </select>
          </div>

          <div className="full-width">
            <label htmlFor="prof-obj">Career Objective</label>
            <textarea
              id="prof-obj"
              name="objective"
              value={profile.objective}
              onChange={handleChange}
              placeholder="Write a short career objective..."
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
