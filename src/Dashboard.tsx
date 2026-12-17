import { useEffect, useState } from 'react'
import './Dashboard.css'
import ThemeToggle from './ThemeToggle'
import PwaInstallButton from './PwaInstallButton'
import type {
  AppNotification,
  Job,
  JobApplication,
  PageRoute,
  SessionUser,
  Skill,
  StoredResume,
  StudentProfileData,
} from './types'
import {
  calculateProfileCompletion,
  computeSkillMatch,
  getJobMatchesCount,
  getTopCareerMatch,
  skillLevelToPercent,
} from './utils/storage'

type DashboardProps = {
  activePage: Exclude<PageRoute, 'home' | 'login' | 'register'>
  user: SessionUser
  profile: StudentProfileData
  skills: Skill[]
  resume: StoredResume | null
  jobs: Job[]
  applications: JobApplication[]
  notifications: AppNotification[]
  onNavigate: (page: PageRoute) => void
  onNavigateToJobs: (searchTerm?: string) => void
  onLogout: () => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  children?: React.ReactNode
}

const PAGE_TITLES: Record<
  Exclude<PageRoute, 'home' | 'login' | 'register'>,
  { title: string; subtitle: string }
> = {
  dashboard: {
    title: 'Dashboard Overview',
    subtitle: 'Track your skills, resume score, and personalized career matches.',
  },
  profile: {
    title: 'My Profile',
    subtitle: 'Keep your academic and career details up to date.',
  },
  skills: {
    title: 'My Skills',
    subtitle: 'Manage your technical stack and proficiency levels.',
  },
  resume: {
    title: 'Resume & ATS Audit',
    subtitle: 'Check your ATS score, boost weak areas, and export formatted A4 resumes.',
  },
  builder: {
    title: 'Build Your Resume',
    subtitle: 'Convert your profile and skills into a professional A4 resume with templates.',
  },
  career: {
    title: 'AI Career Guide',
    subtitle: 'Explore matching career paths and interactive roadmaps.',
  },
  jobs: {
    title: 'Opportunities',
    subtitle: 'Browse internships and jobs ranked by your skill match.',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Customize account mode, notifications, and workspace data.',
  },
}

function Dashboard({
  activePage,
  user,
  profile,
  skills,
  resume,
  jobs,
  applications,
  notifications,
  onNavigate,
  onNavigateToJobs,
  onLogout,
  theme,
  onToggleTheme,
  children,
}: DashboardProps) {
  const [showNotifications, setShowNotifications] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navigateFromMenu = (page: PageRoute) => {
    setMobileMenuOpen(false)
    onNavigate(page)
  }

  useEffect(() => {
    if (!showHelp) return

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowHelp(false)
    }

    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [showHelp])

  const displayName = profile.name.trim() || user.name || user.role
  const firstName = displayName.split(' ')[0]
  const avatarInitial = displayName.charAt(0).toUpperCase() || 'S'

  const completion = calculateProfileCompletion(profile)
  const jobMatchesCount = getJobMatchesCount(skills)
  const topCareer = getTopCareerMatch(skills)

  const topJobs = jobs
    .map(job => ({
      ...job,
      match: computeSkillMatch(job.skills, skills),
    }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 3)

  const pageMeta = PAGE_TITLES[activePage]

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className={`sidebar${mobileMenuOpen ? ' mobile-menu-open' : ''}`}>
        <div className="sidebar-topbar">
          <h2
            className="dashboard-logo"
            onClick={() => navigateFromMenu('dashboard')}
            style={{ cursor: 'pointer' }}
          >
            SkillNova <span>AI</span>
          </h2>
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="dashboard-side-menu"
            onClick={() => setMobileMenuOpen(open => !open)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>

        <p className="menu-label">MAIN MENU</p>

        <nav className="side-menu" id="dashboard-side-menu">
          <PwaInstallButton />
          <button
            type="button"
            className="profile-menu-btn home-menu-btn"
            onClick={() => navigateFromMenu('home')}
          >
            ⌂ Career Studio Home
          </button>

          <button
            type="button"
            className={`profile-menu-btn ${activePage === 'dashboard' ? 'active' : ''}`}
            onClick={() => navigateFromMenu('dashboard')}
          >
            ▦ Overview
          </button>

          <button
            type="button"
            className={`profile-menu-btn ${activePage === 'profile' ? 'active' : ''}`}
            onClick={() => navigateFromMenu('profile')}
          >
            ♙ My Profile
          </button>

          <button
            type="button"
            className={`profile-menu-btn ${activePage === 'skills' ? 'active' : ''}`}
            onClick={() => navigateFromMenu('skills')}
          >
            ✦ My Skills
          </button>

          <button
            type="button"
            className={`profile-menu-btn ${activePage === 'resume' ? 'active' : ''}`}
            onClick={() => navigateFromMenu('resume')}
          >
            ▤ ATS Checker
          </button>

          <button
            type="button"
            className={`profile-menu-btn ${activePage === 'builder' ? 'active' : ''}`}
            onClick={() => navigateFromMenu('builder')}
          >
            ✎ Build Resume
          </button>

          <button
            type="button"
            className={`profile-menu-btn ${activePage === 'career' ? 'active' : ''}`}
            onClick={() => navigateFromMenu('career')}
          >
            ◎ AI Career Guide
          </button>

          <button
            type="button"
            className={`profile-menu-btn ${activePage === 'jobs' ? 'active' : ''}`}
            onClick={() => navigateFromMenu('jobs')}
          >
            ▣ Find Jobs
          </button>
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="profile-menu-btn help-menu-btn"
            onClick={() => setShowHelp(true)}
          >
            ? Help &amp; Support
          </button>
          <button
            type="button"
            className={`profile-menu-btn ${activePage === 'settings' ? 'active' : ''}`}
            onClick={() => navigateFromMenu('settings')}
          >
            ⚙ Settings
          </button>
          <button type="button" className="profile-menu-btn logout-btn" onClick={onLogout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`dashboard-main${activePage === 'dashboard' ? ' dashboard-overview' : ''}`}>
        <header className="dashboard-header">
          <div>
            <h2>{pageMeta.title}</h2>
            <p>{pageMeta.subtitle}</p>
          </div>

          <div className="user-info">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <div className="notification-wrapper">
              <button
                type="button"
                className="notification"
                aria-label="Toggle notifications"
                onClick={() => setShowNotifications(prev => !prev)}
              >
                🔔
                {notifications.length > 0 && (
                  <span className="notif-count">{notifications.length}</span>
                )}
              </button>

              {showNotifications && (
                <div className="notif-dropdown">
                  <div className="notif-dropdown-header">
                    <strong>Notifications</strong>
                    <button type="button" onClick={() => setShowNotifications(false)}>
                      ✕
                    </button>
                  </div>
                  {notifications.map(item => (
                    <button
                      type="button"
                      key={item.id}
                      className={`notif-item ${item.type}`}
                      onClick={() => {
                        setShowNotifications(false)
                        if (item.targetPage) onNavigate(item.targetPage)
                      }}
                    >
                      <strong>{item.title}</strong>
                      <small>{item.detail}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className="user-profile-chip"
              onClick={() => onNavigate('profile')}
            >
              <div className="avatar">{avatarInitial}</div>
              <div>
                <strong>{displayName}</strong>
                <small>{user.role} Account</small>
              </div>
            </button>
          </div>
        </header>

        {showHelp && (
          <div
            className="help-overlay"
            onClick={event => {
              if (event.target === event.currentTarget) setShowHelp(false)
            }}
          >
            <section className="help-dialog" role="dialog" aria-modal="true" aria-labelledby="help-title">
              <div className="help-dialog-heading">
                <div>
                  <span className="help-kicker">SKILLNOVA QUICK GUIDE</span>
                  <h2 id="help-title">What would you like help with?</h2>
                  <p>Jump straight to a tool, or use the quick guide to find your way around.</p>
                </div>
                <button type="button" className="help-close" aria-label="Close help center" onClick={() => setShowHelp(false)}>
                  ×
                </button>
              </div>

              <div className="help-topics">
                <button type="button" className="help-topic" onClick={() => { setShowHelp(false); onNavigate('profile') }}>
                  <span>01 / YOUR STARTING POINT</span>
                  <strong>Set up your profile</strong>
                  <small>Add your education, goals, and contact details.</small>
                  <i aria-hidden="true">↗</i>
                </button>
                <button type="button" className="help-topic" onClick={() => { setShowHelp(false); onNavigate('skills') }}>
                  <span>02 / YOUR STRENGTHS</span>
                  <strong>Manage your skills</strong>
                  <small>Add skills and update your proficiency levels.</small>
                  <i aria-hidden="true">↗</i>
                </button>
                <button type="button" className="help-topic" onClick={() => { setShowHelp(false); onNavigate('builder') }}>
                  <span>03 / YOUR STORY</span>
                  <strong>Build a resume</strong>
                  <small>Choose a template, preview it, then download it.</small>
                  <i aria-hidden="true">↗</i>
                </button>
                <button type="button" className="help-topic" onClick={() => { setShowHelp(false); onNavigate('jobs') }}>
                  <span>04 / YOUR NEXT MOVE</span>
                  <strong>Explore opportunities</strong>
                  <small>Search roles, save them, and track applications.</small>
                  <i aria-hidden="true">↗</i>
                </button>
              </div>

              <div className="help-data-note">
                <span className="help-data-icon" aria-hidden="true">✳</span>
                <p><strong>Your workspace, your control.</strong> Profile and career data are stored in this browser. Visit Settings to export or reset your workspace.</p>
                <button type="button" onClick={() => { setShowHelp(false); onNavigate('settings') }}>Open Settings →</button>
              </div>
            </section>
          </div>
        )}

        {activePage !== 'dashboard' ? (
          children
        ) : (
          <>
            {/* Welcome */}
            <section className="welcome-card" id="overview">
              <div>
                <span>YOUR CAREER JOURNEY</span>
                <h1>Welcome back, {firstName}! 👋</h1>
                <p>
                  {user.role === 'Recruiter'
                    ? 'Publish new internship & job listings and review candidate skill alignment.'
                    : 'Every skill you master takes you one step closer to your dream career.'}
                </p>
              </div>

              <div className="welcome-symbol">✦</div>
            </section>

            {/* Statistics */}
            <section className="stats-grid">
              <div
                className="stat-card clickable"
                onClick={() => onNavigate('profile')}
              >
                <span>Profile Completion</span>
                <h2>{completion.percent}%</h2>
                <small>
                  {completion.percent === 100
                    ? 'Profile complete'
                    : `${completion.missingFields.length} field${
                        completion.missingFields.length > 1 ? 's' : ''
                      } left`}
                </small>
              </div>

              <div
                className="stat-card clickable"
                onClick={() => onNavigate('skills')}
              >
                <span>Skills Added</span>
                <h2>{String(skills.length).padStart(2, '0')}</h2>
                <small>
                  {skills.length > 0
                    ? 'Synced to career & job matching'
                    : 'Add skills to unlock matches'}
                </small>
              </div>

              <div
                className="stat-card clickable"
                onClick={() => onNavigate('resume')}
              >
                <span>Resume Score</span>
                <h2>{resume ? `${resume.analysis.score}%` : '--'}</h2>
                <small>
                  {resume
                    ? `${resume.analysis.atsCompatibility} ATS compatibility`
                    : 'Upload PDF resume to analyze'}
                </small>
              </div>

              <div
                className="stat-card clickable"
                onClick={() => onNavigate('jobs')}
              >
                <span>Job Matches</span>
                <h2>{skills.length > 0 ? String(jobMatchesCount).padStart(2, '0') : '--'}</h2>
                <small>
                  {applications.length > 0
                    ? `${applications.length} active application${
                        applications.length > 1 ? 's' : ''
                      }`
                    : 'Personalized matches ready'}
                </small>
              </div>
            </section>

            {/* Middle Section */}
            <section className="dashboard-grid">
              <div className="dashboard-panel" id="skills">
                <div className="panel-heading">
                  <h3>My Skills</h3>

                  <button
                    type="button"
                    className="panel-link-btn"
                    onClick={() => onNavigate('skills')}
                  >
                    Manage skills →
                  </button>
                </div>

                {skills.length === 0 ? (
                  <div className="resume-placeholder">
                    <div>✦</div>
                    <h3>No skills added yet</h3>
                    <p>
                      Add your programming languages, tools, and frameworks to unlock personalized job matches.
                    </p>
                    <button type="button" onClick={() => onNavigate('skills')}>
                      Add Skills
                    </button>
                  </div>
                ) : (
                  skills.slice(0, 5).map(skill => {
                    const pct = skillLevelToPercent(skill.level)
                    return (
                      <div className="skill-item" key={skill.id}>
                        <span>
                          {skill.name} <small className="skill-tag-muted">({skill.level})</small>
                        </span>
                        <strong>{pct}%</strong>
                        <div className="skill-track">
                          <div style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              <div className="dashboard-panel" id="resume">
                <div className="panel-heading">
                  <h3>Resume Analysis</h3>
                  <button
                    type="button"
                    className="panel-link-btn"
                    onClick={() => onNavigate('resume')}
                  >
                    Open analyzer →
                  </button>
                </div>

                {!resume ? (
                  <div className="resume-placeholder">
                    <div>📄</div>
                    <h3>Your resume deserves an upgrade!</h3>
                    <p>
                      Upload your PDF resume to receive an instant ATS score, keyword audit, and improvement tips.
                    </p>
                    <button type="button" onClick={() => onNavigate('resume')}>
                      Check ATS Score
                    </button>
                    <button
                      type="button"
                      style={{ marginLeft: '8px', background: '#232f4b' }}
                      onClick={() => onNavigate('builder')}
                    >
                      Build A4 Resume
                    </button>
                  </div>
                ) : (
                  <div className="resume-summary-box">
                    <div className="resume-summary-top">
                      <div>
                        <strong>{resume.fileName}</strong>
                        <small>{resume.analysis.atsCompatibility} ATS Match</small>
                      </div>
                      <span className="resume-score-pill">{resume.analysis.score}/100</span>
                    </div>

                    <p className="resume-summary-tip">
                      {resume.analysis.suggestions[0] ?? resume.analysis.strengths[0]}
                    </p>

                    <div className="resume-summary-tags">
                      {resume.analysis.detectedSkills.slice(0, 5).map(s => (
                        <span key={s}>{s}</span>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="resume-view-btn"
                      onClick={() => onNavigate('resume')}
                    >
                      View Full Report
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Career Guide */}
            <section className="dashboard-panel career-panel" id="career">
              <div className="panel-heading">
                <h3>AI Career Guide</h3>
                <span className="ai-badge">✦ AI Powered</span>
              </div>

              <div className="career-content">
                <div className="career-icon">✧</div>

                <div>
                  <h3>
                    {topCareer
                      ? `Top Match: ${topCareer.title} (${topCareer.score}% Fit)`
                      : 'Your next career move starts here.'}
                  </h3>
                  <p>
                    {topCareer
                      ? 'Explore your step-by-step roadmap, check off milestones, or ask the AI Career Advisor.'
                      : 'Discover career paths that match your interests, skills, and goals.'}
                  </p>
                </div>

                <button type="button" onClick={() => onNavigate('career')}>
                  Explore Careers →
                </button>
              </div>
            </section>

            {/* Jobs */}
            <section className="dashboard-panel jobs-panel" id="jobs">
              <div className="panel-heading">
                <h3>Recommended Opportunities</h3>
                <button
                  type="button"
                  className="panel-link-btn"
                  onClick={() => onNavigate('jobs')}
                >
                  View all ({jobs.length}) →
                </button>
              </div>

              <div className="dash-jobs-list">
                {topJobs.map(job => (
                  <div className="dash-job-row" key={job.id}>
                    <div>
                      <div className="dash-job-title-line">
                        <h4>{job.title}</h4>
                        {job.isLive && (
                          <span className="dash-live-pill">LIVE · {job.source}</span>
                        )}
                      </div>
                      <p>
                        {job.company} · {job.location} · {job.salary}
                      </p>
                    </div>
                    <div className="dash-job-actions">
                      {skills.length > 0 && (
                        <span className="dash-match-badge">{job.match.score}% Match</span>
                      )}
                      <button
                        type="button"
                        onClick={() => onNavigateToJobs(job.title)}
                      >
                        View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        <footer className="dashboard-footer">
          © 2026 SkillNova AI. Empowering students. Connecting futures.
        </footer>
      </main>
    </div>
  )
}

export default Dashboard
