import { useEffect, useState } from 'react'
import './App.css'
import Auth from './Auth'
import CareerGuide from './CareerGuide'
import Dashboard from './Dashboard'
import { DEMO_SKILLS } from './data/mockData'
import Jobs from './Jobs'
import Resume from './Resume'
import ResumeBuilder from './ResumeBuilder'
import Settings from './Settings'
import Skills from './Skills'
import StudentProfile from './StudentProfile'
import type {
  AppSettings,
  Job,
  JobApplication,
  LiveJobsMeta,
  PageRoute,
  ResumeBuilderData,
  SessionUser,
  Skill,
  StoredResume,
  StudentProfileData,
} from './types'
import { fetchLiveJobs } from './utils/liveJobsService'
import { analyzeResumeText } from './utils/resumeAnalyzer'
import {
  buildDefaultResumeBuilderData,
  buildNotifications,
  clearAllUserData,
  getAllJobs,
  getApplications,
  getCustomJobs,
  getLiveJobsCache,
  getProfile,
  getSavedJobs,
  getSession,
  getSettings,
  getSkills,
  getStoredResume,
  getStoredResumeBuilder,
  saveApplications,
  saveCustomJobs,
  saveLiveJobsCache,
  saveProfile,
  saveResumeBuilder,
  saveSavedJobs,
  saveSession,
  saveSettings,
  saveSkills,
  saveStoredResume,
} from './utils/storage'

function App() {
  const [session, setSession] = useState<SessionUser | null>(() => getSession())
  const [page, setPage] = useState<PageRoute>(() => (getSession() ? 'dashboard' : 'home'))
  const [profile, setProfile] = useState<StudentProfileData>(() => getProfile())
  const [skills, setSkills] = useState<Skill[]>(() => getSkills())
  const [resume, setResume] = useState<StoredResume | null>(() => getStoredResume())
  const [builderData, setBuilderData] = useState<ResumeBuilderData>(() => {
    const stored = getStoredResumeBuilder()
    if (stored) return stored
    return buildDefaultResumeBuilderData(getProfile(), getSkills(), getStoredResume())
  })
  const [jobs, setJobs] = useState<Job[]>(() => getAllJobs())
  const [applications, setApplications] = useState<JobApplication[]>(() => getApplications())
  const [savedJobIds, setSavedJobIds] = useState<number[]>(() => getSavedJobs())
  const [settings, setSettings] = useState<AppSettings>(() => getSettings())
  const [jobSearchFilter, setJobSearchFilter] = useState('')
  const [isSyncingJobs, setIsSyncingJobs] = useState(true)
  const [liveJobsMeta, setLiveJobsMeta] = useState<LiveJobsMeta>(() => {
    const cached = getLiveJobsCache()
    return {
      lastSyncedAt: cached.length > 0 ? new Date().toISOString() : null,
      sourcesActive: cached.length > 0 ? ['Cached Live Feed'] : [],
      totalLiveCount: cached.length,
    }
  })

  const refreshLiveJobs = async (query = '') => {
    setIsSyncingJobs(true)
    try {
      const { jobs: fetchedLive, meta } = await fetchLiveJobs(query)
      if (fetchedLive.length > 0) {
        saveLiveJobsCache(fetchedLive)
        setJobs(getAllJobs())
      }
      setLiveJobsMeta(meta)
    } finally {
      setIsSyncingJobs(false)
    }
  }

  useEffect(() => {
    let active = true
    void fetchLiveJobs()
      .then(({ jobs: fetchedLive, meta }) => {
        if (!active) return
        if (fetchedLive.length > 0) {
          saveLiveJobsCache(fetchedLive)
          setJobs(getAllJobs())
        }
        setLiveJobsMeta(meta)
      })
      .finally(() => {
        if (active) setIsSyncingJobs(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleAuthSuccess = (user: SessionUser) => {
    setSession(user)
    setProfile(getProfile())
    setSkills(getSkills())
    setResume(getStoredResume())
    setJobs(getAllJobs())
    setApplications(getApplications())
    setSavedJobIds(getSavedJobs())
    setPage('dashboard')
  }

  const handleLogout = () => {
    saveSession(null)
    setSession(null)
    setPage('home')
  }

  const handleSaveProfile = (updated: StudentProfileData) => {
    setProfile(updated)
    saveProfile(updated)
    if (session && updated.name.trim() && updated.name.trim() !== session.name) {
      const nextSession = { ...session, name: updated.name.trim() }
      setSession(nextSession)
      saveSession(nextSession)
    }
  }

  const handleUpdateSkills = (updated: Skill[]) => {
    setSkills(updated)
    saveSkills(updated)
  }

  const handleAddSingleSkill = (skillName: string) => {
    const trimmed = skillName.trim()
    if (!trimmed) return
    if (skills.some(s => s.name.toLowerCase() === trimmed.toLowerCase())) return
    const next: Skill[] = [
      ...skills,
      { id: Date.now() + Math.floor(Math.random() * 1000), name: trimmed, level: 'Beginner' },
    ]
    handleUpdateSkills(next)
  }

  const handleAddDetectedSkills = (names: string[]): number => {
    const newOnes: Skill[] = []
    names.forEach((name, idx) => {
      const alreadyExists =
        skills.some(s => s.name.toLowerCase() === name.toLowerCase()) ||
        newOnes.some(s => s.name.toLowerCase() === name.toLowerCase())
      if (!alreadyExists) {
        newOnes.push({
          id: Date.now() + idx,
          name,
          level: 'Intermediate',
        })
      }
    })
    if (newOnes.length > 0) {
      handleUpdateSkills([...skills, ...newOnes])
    }
    return newOnes.length
  }

  const handleUpdateResume = (updated: StoredResume | null) => {
    setResume(updated)
    saveStoredResume(updated)
  }

  const handleUpdateBuilderData = (next: ResumeBuilderData) => {
    setBuilderData(next)
    saveResumeBuilder(next)
  }

  const handleOpenInBuilder = (dataFromAts: ResumeBuilderData) => {
    handleUpdateBuilderData(dataFromAts)
    setPage('builder')
  }

  const handleApplyJob = (jobId: number, note?: string) => {
    if (applications.some(app => app.jobId === jobId)) return
    const next: JobApplication[] = [
      ...applications,
      {
        jobId,
        appliedAt: new Date().toISOString(),
        status: 'Submitted',
        note: note?.trim() || undefined,
      },
    ]
    setApplications(next)
    saveApplications(next)
  }

  const handleWithdrawApplication = (jobId: number) => {
    const next = applications.filter(app => app.jobId !== jobId)
    setApplications(next)
    saveApplications(next)
  }

  const handleToggleSaveJob = (jobId: number) => {
    const exists = savedJobIds.includes(jobId)
    const next = exists ? savedJobIds.filter(id => id !== jobId) : [...savedJobIds, jobId]
    setSavedJobIds(next)
    saveSavedJobs(next)
  }

  const handlePostJob = (jobInput: Omit<Job, 'id'>) => {
    const newJob: Job = {
      ...jobInput,
      id: Date.now(),
    }
    const custom = [newJob, ...getCustomJobs()]
    saveCustomJobs(custom)
    setJobs(getAllJobs())
  }

  const handleDeleteCustomJob = (jobId: number) => {
    const custom = getCustomJobs().filter(j => j.id !== jobId)
    saveCustomJobs(custom)
    setJobs(getAllJobs())
  }

  const handleUpdateUser = (updated: SessionUser) => {
    setSession(updated)
    saveSession(updated)
  }

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next)
    saveSettings(next)
  }

  const handleLoadDemoData = () => {
    const demoProfile: StudentProfileData = {
      name: session?.name || 'Aarav Sharma',
      email: session?.email || 'aarav.student@skillnova.ai',
      phone: '+91 98765 43210',
      dob: '2005-06-15',
      location: 'Chennai, India',
      college: 'SRM Institute of Technology',
      degree: 'BCA',
      department: 'Computer Applications',
      graduation: '2027',
      jobRole: 'Frontend Developer',
      experience: 'Fresher',
      objective:
        'Final-year BCA student skilled in React, TypeScript, and Python seeking an internship to build user-centric web products.',
    }
    const sampleResumeText =
      'Aarav Sharma | aarav.student@skillnova.ai | +91 98765 43210 | github.com/aarav-dev | linkedin.com/in/aarav\n' +
      'Education: BCA Computer Applications, SRM Institute of Technology (2027)\n' +
      'Skills: HTML, CSS, JavaScript, React, TypeScript, Python, SQL, Git\n' +
      'Projects: Built a responsive SkillNova AI dashboard using React and TypeScript, improving load speed by 35%. Engineered 4 REST API integrations and automated data workflows in Python.'
    const analysis = analyzeResumeText(
      sampleResumeText,
      'Aarav_Sharma_Resume.pdf',
      demoProfile,
      DEMO_SKILLS
    )
    const demoResume: StoredResume = {
      fileName: 'Aarav_Sharma_Resume.pdf',
      fileSize: 148200,
      uploadedAt: new Date().toISOString(),
      extractedText: sampleResumeText,
      analysis,
    }

    handleSaveProfile(demoProfile)
    handleUpdateSkills(DEMO_SKILLS)
    handleUpdateResume(demoResume)
  }

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: session,
      profile,
      skills,
      resume,
      applications,
      savedJobIds,
      settings,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'skillnova-workspace-backup.json'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  const handleResetAllData = () => {
    clearAllUserData()
    setSession(null)
    setProfile(getProfile())
    setSkills([])
    setResume(null)
    setBuilderData(buildDefaultResumeBuilderData(getProfile(), [], null))
    setJobs(getAllJobs())
    setApplications([])
    setSavedJobIds([])
    setSettings(getSettings())
    setPage('home')
  }

  const handleNavigate = (target: PageRoute) => {
    if (target !== 'jobs') {
      setJobSearchFilter('')
    }
    setPage(target)
  }

  const handleNavigateToJobs = (searchTerm = '') => {
    setJobSearchFilter(searchTerm)
    setPage('jobs')
  }

  if (page === 'login' || page === 'register') {
    return (
      <Auth
        mode={page}
        onModeChange={setPage}
        onBack={() => setPage('home')}
        onSuccess={handleAuthSuccess}
      />
    )
  }

  if (session && page !== 'home') {
    const notifications = buildNotifications(profile, skills, resume, applications)
    const activeDashPage = page === 'dashboard' ? 'dashboard' : page

    return (
      <Dashboard
        activePage={activeDashPage}
        user={session}
        profile={profile}
        skills={skills}
        resume={resume}
        jobs={jobs}
        applications={applications}
        notifications={notifications}
        onNavigate={handleNavigate}
        onNavigateToJobs={handleNavigateToJobs}
        onLogout={handleLogout}
      >
        {page === 'profile' && (
          <StudentProfile profile={profile} onSaveProfile={handleSaveProfile} />
        )}

        {page === 'skills' && (
          <Skills skills={skills} onUpdateSkills={handleUpdateSkills} />
        )}

        {page === 'resume' && (
          <Resume
            resume={resume}
            profile={profile}
            skills={skills}
            jobs={jobs}
            onUpdateResume={handleUpdateResume}
            onAddDetectedSkills={handleAddDetectedSkills}
            onOpenInBuilder={handleOpenInBuilder}
          />
        )}

        {page === 'builder' && (
          <ResumeBuilder
            data={builderData}
            profile={profile}
            skills={skills}
            storedResume={resume}
            onChange={handleUpdateBuilderData}
            onSaveToAtsChecker={handleUpdateResume}
          />
        )}

        {page === 'career' && (
          <CareerGuide
            skills={skills}
            profile={profile}
            resume={resume}
            onAddSkill={handleAddSingleSkill}
            onFindJobs={handleNavigateToJobs}
          />
        )}

        {page === 'jobs' && (
          <Jobs
            key={jobSearchFilter}
            jobs={jobs}
            skills={skills}
            applications={applications}
            savedJobIds={savedJobIds}
            userRole={session.role}
            initialSearch={jobSearchFilter}
            isSyncingJobs={isSyncingJobs}
            liveJobsMeta={liveJobsMeta}
            onRefreshLiveJobs={refreshLiveJobs}
            onApplyJob={handleApplyJob}
            onWithdrawApplication={handleWithdrawApplication}
            onToggleSaveJob={handleToggleSaveJob}
            onPostJob={handlePostJob}
            onDeleteCustomJob={handleDeleteCustomJob}
          />
        )}

        {page === 'settings' && (
          <Settings
            user={session}
            settings={settings}
            onUpdateUser={handleUpdateUser}
            onUpdateSettings={handleUpdateSettings}
            onLoadDemoData={handleLoadDemoData}
            onExportData={handleExportData}
            onResetAllData={handleResetAllData}
          />
        )}
      </Dashboard>
    )
  }

  return (
    <div className="app">
      <nav className="navbar">
        <h2 className="logo">
          SkillNova<span> AI</span>
        </h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#about">How It Works</a>
        </div>

        <div className="nav-buttons">
          {session ? (
            <button
              type="button"
              className="signup-btn"
              onClick={() => setPage('dashboard')}
            >
              Open Dashboard →
            </button>
          ) : (
            <>
              <button
                type="button"
                className="login-btn"
                onClick={() => setPage('login')}
              >
                Login
              </button>

              <button
                type="button"
                className="signup-btn"
                onClick={() => setPage('register')}
              >
                Get Started
              </button>
            </>
          )}
        </div>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <span className="badge">AI-Powered Career Development</span>

          <h1>
            Build Your Skills.
            <br />
            Shape Your <span>Future.</span>
          </h1>

          <p>
            Discover your potential with SkillNova AI. Analyze your skills,
            score your resume against ATS standards, follow guided learning roadmaps,
            and match with internships and jobs built for your goals.
          </p>

          <div className="hero-buttons">
            <button
              type="button"
              className="primary-btn"
              onClick={() => setPage(session ? 'dashboard' : 'register')}
            >
              {session ? 'Go to Dashboard →' : 'Explore Opportunities →'}
            </button>

            <a className="secondary-btn hero-link-btn" href="#features">
              Learn More
            </a>
          </div>
        </div>

        <div className="hero-card">
          <div className="card-icon">✦</div>
          <h2>Welcome to SkillNova AI</h2>
          <p>Your journey towards a better career starts here.</p>

          <div className="progress-item">
            <span>Skill Readiness</span>
            <strong>85%</strong>
          </div>

          <div className="progress-bar">
            <div className="progress-fill" />
          </div>

          <div className="hero-mini-metrics">
            <div>
              <strong>8+</strong>
              <small>Career Roadmaps</small>
            </div>
            <div>
              <strong>ATS</strong>
              <small>PDF Resume Audit</small>
            </div>
          </div>

          <div className="card-footer">
            <span>✦ AI Career Assistant</span>
            <span className="status-online">● Active</span>
          </div>
        </div>
      </section>

      <section className="features" id="features">
        <h2>Everything You Need to Grow</h2>
        <p>Smart tools to prepare you for your dream career.</p>

        <div className="feature-container">
          <div className="feature-card">
            <h3>📄 AI Resume Analysis</h3>
            <p>
              Upload your PDF resume for an instant ATS compatibility score,
              skill extraction, and actionable improvement suggestions.
            </p>
          </div>

          <div className="feature-card">
            <h3>🎯 Career Guidance</h3>
            <p>
              Discover top-matching career paths with interactive learning
              roadmaps and an AI Career Advisor tailored to your stack.
            </p>
          </div>

          <div className="feature-card">
            <h3>💼 Smart Job Matching</h3>
            <p>
              Find internships and full-time roles ranked by real skill overlap,
              bookmark favorites, and track your applications in one place.
            </p>
          </div>
        </div>
      </section>

      <section className="how-it-works" id="about">
        <h2>How SkillNova AI Works</h2>
        <p>Go from student profile to job-ready in three guided steps.</p>

        <div className="steps-container">
          <div className="step-card">
            <span className="step-num">01</span>
            <h3>Create Your Skill Profile</h3>
            <p>
              Add your academic details, preferred job role, and technical skills
              with proficiency levels.
            </p>
          </div>

          <div className="step-card">
            <span className="step-num">02</span>
            <h3>Audit Your Resume &amp; Gaps</h3>
            <p>
              Upload your PDF resume to uncover missing keywords, quantify impact,
              and sync detected skills automatically.
            </p>
          </div>

          <div className="step-card">
            <span className="step-num">03</span>
            <h3>Follow Roadmaps &amp; Apply</h3>
            <p>
              Check off personalized career milestones and apply directly to
              high-match internships and entry-level roles.
            </p>
          </div>
        </div>
      </section>

      <footer>
        <h2>SkillNova AI</h2>
        <p>Empowering students. Connecting futures.</p>
        <p>© 2026 SkillNova AI. All rights reserved.</p>
      </footer>
    </div>
  )
}

export default App
