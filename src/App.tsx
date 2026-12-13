import { useEffect, useState } from 'react'
import './App.css'
import Auth from './Auth'
import CareerGuide from './CareerGuide'
import Dashboard from './Dashboard'
import Jobs from './Jobs'
import Resume from './Resume'
import ResumeBuilder from './ResumeBuilder'
import Settings from './Settings'
import Skills from './Skills'
import StudentProfile from './StudentProfile'
import ThemeToggle from './ThemeToggle'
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
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('skillnova_theme') === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const [session, setSession] = useState<SessionUser | null>(() => getSession())
  const [page, setPage] = useState<PageRoute>(() => (getSession() ? 'dashboard' : 'home'))
  const [profile, setProfile] = useState<StudentProfileData>(() => getProfile())
  const [skills, setSkills] = useState<Skill[]>(() => getSkills())
  const [resume, setResume] = useState<StoredResume | null>(() => getStoredResume())
  const [builderData, setBuilderData] = useState<ResumeBuilderData>(() => {
    const stored = getStoredResumeBuilder()
    if (stored) {
      let resumeData = stored
      try {
        if (localStorage.getItem('skillnova_resume_classic_migration') !== '1') {
          // Move existing resumes onto the cleaner layout once, while retaining future template choices.
          resumeData = { ...stored, template: 'classic' }
          saveResumeBuilder(resumeData)
          localStorage.setItem('skillnova_resume_classic_migration', '1')
        }
      } catch {
        // The in-memory layout still updates when browser storage is unavailable.
        resumeData = { ...stored, template: 'classic' }
      }
      return {
        ...resumeData,
        photo: stored.photo ?? '',
        skillEvidence: stored.skillEvidence ?? {},
        skillEvidenceLinks: stored.skillEvidenceLinks ?? {},
      }
    }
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

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    try {
      localStorage.setItem('skillnova_theme', theme)
    } catch {
      // The theme still applies for this session if storage is unavailable.
    }
  }, [theme])

  const toggleTheme = () => setTheme(current => current === 'light' ? 'dark' : 'light')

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

  const openStudioPage = (target: PageRoute) => {
    if (!session) {
      setPage('register')
      return
    }
    setJobSearchFilter('')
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
        theme={theme}
        onToggleTheme={toggleTheme}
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
        theme={theme}
        onToggleTheme={toggleTheme}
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
            onExportData={handleExportData}
            onResetAllData={handleResetAllData}
          />
        )}
      </Dashboard>
    )
  }

  return (
    <div className="app landing-page">
      <header className="site-header">
        <a className="brand-lockup" href="#home" aria-label="SkillNova AI home">
          <span className="brand-symbol" aria-hidden="true">✳</span>
          <span className="brand-name">skillnova<span>®</span></span>
          <span className="brand-divider" />
          <span className="brand-edition">CAREER STUDIO</span>
        </a>

        <nav className="site-nav" aria-label="Main navigation">
          <a href="#home">Overview</a>
          <a href="#features">The studio</a>
          <a href="#about">Your path</a>
        </nav>

        <div className="site-actions">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
          {session ? (
            <button type="button" className="nav-signin" onClick={() => setPage('dashboard')}>
              Open workspace <span aria-hidden="true">↗</span>
            </button>
          ) : (
            <>
              <button type="button" className="nav-signin" onClick={() => setPage('login')}>
                Sign in
              </button>
              <button type="button" className="nav-cta" onClick={() => setPage('register')}>
                Get started <span aria-hidden="true">↗</span>
              </button>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="hero-section" id="home" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-dot" /> A career studio for what comes next</p>
            <h1 id="hero-title">
              Make your next move <em>mean something.</em>
            </h1>
            <p className="hero-description">
              The early-career journey can feel like a thousand open tabs. Bring your skills,
              resume, learning plan, and opportunities into one clear place.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="button-primary"
                onClick={() => setPage(session ? 'dashboard' : 'register')}
              >
                {session ? 'Enter your studio' : 'Build your career profile'}
                <span aria-hidden="true">↗</span>
              </button>
              <a className="button-text" href="#features">
                Take a look <span aria-hidden="true">↓</span>
              </a>
            </div>

            <div className="hero-note">
              <span className="note-line" />
              <p>Less guessing. More direction.<br /><strong>Designed around your next step.</strong></p>
            </div>
          </div>

          <div className="career-art" role="img" aria-label="A visual map connecting your profile, skills, resume, and opportunities">
            <div className="art-topline">
              <span>YOUR CAREER, IN MOTION</span>
              <span className="art-index">FIELDNOTE&nbsp; 01 / 04</span>
            </div>
            <div className="orbit-map" aria-hidden="true">
              <span className="orbit orbit-one" />
              <span className="orbit orbit-two" />
              <span className="orbit orbit-three" />
              <span className="orbit-axis orbit-axis-a" />
              <span className="orbit-axis orbit-axis-b" />
              <span className="map-node node-profile"><i>01</i><span>Profile</span></span>
              <span className="map-node node-skills"><i>02</i><span>Skills</span></span>
              <span className="map-node node-resume"><i>03</i><span>Resume</span></span>
              <span className="map-node node-work"><i>04</i><span>Work</span></span>
              <span className="map-core"><span>✳</span><strong>your next<br />chapter</strong></span>
              <span className="orbit-spark spark-one">✦</span>
              <span className="orbit-spark spark-two">✦</span>
              <span className="orbit-spark spark-three">✦</span>
            </div>
            <div className="art-bottomline">
              <span>START WITH WHAT YOU HAVE</span>
              <span className="art-arrow" aria-hidden="true">↗</span>
              <span>GROW INTO WHAT YOU WANT</span>
            </div>
          </div>
          <div className="hero-index" aria-hidden="true"><span>01</span><span className="index-rule" /><span>04</span></div>
        </section>

        <section className="manifesto-strip" aria-label="SkillNova approach">
          <span>Curiosity</span><i>✳</i><span>Capability</span><i>✳</i><span>Confidence</span><i>✳</i><span>Opportunity</span>
        </section>

        <section className="studio-section" id="features" aria-labelledby="studio-title">
          <div className="section-heading">
            <div>
              <p className="section-kicker">THE STUDIO / 01</p>
              <h2 id="studio-title">Everything has<br /><em>a place to grow.</em></h2>
            </div>
            <p className="section-intro">A practical toolkit to help you understand where you are, tell your story, and choose what to do next.</p>
          </div>

          <div className="studio-grid">
            <article className="studio-card studio-card-violet">
              <div className="studio-card-top"><span>01 — FIND YOUR SIGNAL</span><span aria-hidden="true">↗</span></div>
              <div className="studio-glyph glyph-rings" aria-hidden="true"><span /><span /><span /></div>
              <h3>Know what you bring.</h3>
              <p>Build a skills profile, understand your strengths, and connect what you know to the work you want to do.</p>
              <button type="button" className="studio-card-action" onClick={() => openStudioPage('skills')}>
                Explore your skills <span aria-hidden="true">→</span>
              </button>
            </article>

            <article className="studio-card studio-card-cream">
              <div className="studio-card-top"><span>02 — TELL YOUR STORY</span><span aria-hidden="true">↗</span></div>
              <div className="studio-glyph glyph-pages" aria-hidden="true"><span /><span /><span /></div>
              <h3>Make your work speak.</h3>
              <p>Shape a professional resume, check it against a role, and give your projects the context they deserve.</p>
              <button type="button" className="studio-card-action" onClick={() => openStudioPage('builder')}>
                Build your resume <span aria-hidden="true">→</span>
              </button>
            </article>

            <article className="studio-card studio-card-lime">
              <div className="studio-card-top"><span>03 — MOVE WITH INTENT</span><span aria-hidden="true">↗</span></div>
              <div className="studio-glyph glyph-route" aria-hidden="true"><span /><span /><span /></div>
              <h3>Turn plans into progress.</h3>
              <p>Find a learning direction, keep track of your milestones, and discover opportunities that fit your goals.</p>
              <button type="button" className="studio-card-action" onClick={() => openStudioPage('jobs')}>
                Find your next step <span aria-hidden="true">→</span>
              </button>
            </article>
          </div>
        </section>

        <section className="path-section" id="about" aria-labelledby="path-title">
          <div className="path-heading">
            <p className="section-kicker">A SIMPLE WAY FORWARD / 02</p>
            <h2 id="path-title">Progress, one<br /><em>good step at a time.</em></h2>
            <p>You do not need to have everything figured out. Start where you are and let the next step become clearer.</p>
          </div>
          <div className="path-list">
            <button type="button" className="path-step" onClick={() => openStudioPage('profile')}>
              <span className="path-number">01</span>
              <div><h3>Bring your story together</h3><p>Add your background, strengths, and goals to create a career profile that feels like you.</p></div>
              <span className="path-mark" aria-hidden="true">↗</span>
            </button>
            <button type="button" className="path-step" onClick={() => openStudioPage('builder')}>
              <span className="path-number">02</span>
              <div><h3>Make your next move clearer</h3><p>Explore career paths, build a roadmap, and refine your resume with useful feedback.</p></div>
              <span className="path-mark" aria-hidden="true">↗</span>
            </button>
            <button type="button" className="path-step" onClick={() => openStudioPage('jobs')}>
              <span className="path-number">03</span>
              <div><h3>Show up for opportunities</h3><p>Discover relevant roles, track your applications, and keep building momentum.</p></div>
              <span className="path-mark" aria-hidden="true">↗</span>
            </button>
          </div>
        </section>

        <section className="closing-section">
          <div className="closing-orbit" aria-hidden="true"><span>✳</span></div>
          <p className="section-kicker">YOUR NEXT CHAPTER STARTS SOMEWHERE</p>
          <h2>Start with <em>one small step.</em></h2>
          <p>Build a profile that grows with you. Your career story is still being written.</p>
          <button
            type="button"
            className="button-primary button-primary-light"
            onClick={() => setPage(session ? 'dashboard' : 'register')}
          >
            {session ? 'Open your workspace' : 'Create your free profile'}
            <span aria-hidden="true">↗</span>
          </button>
        </section>
      </main>

      <footer className="site-footer">
        <a className="brand-lockup footer-brand" href="#home" aria-label="SkillNova AI home">
          <span className="brand-symbol" aria-hidden="true">✳</span>
          <span className="brand-name">skillnova<span>®</span></span>
        </a>
        <p>Empowering students. Connecting futures.</p>
        <span>© 2026 SKILLNOVA AI</span>
      </footer>
    </div>
  )
}

export default App
