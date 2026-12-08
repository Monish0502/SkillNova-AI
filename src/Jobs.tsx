import { useState } from 'react'
import './Jobs.css'
import type { Job, JobApplication, LiveJobsMeta, Skill, UserRole } from './types'
import { computeSkillMatch } from './utils/storage'

type JobsProps = {
  jobs: Job[]
  skills: Skill[]
  applications: JobApplication[]
  savedJobIds: number[]
  userRole: UserRole
  initialSearch?: string
  isSyncingJobs: boolean
  liveJobsMeta: LiveJobsMeta
  onRefreshLiveJobs: (query?: string) => Promise<void>
  onApplyJob: (jobId: number, note?: string) => void
  onWithdrawApplication: (jobId: number) => void
  onToggleSaveJob: (jobId: number) => void
  onPostJob: (job: Omit<Job, 'id'>) => void
  onDeleteCustomJob: (jobId: number) => void
}

function Jobs({
  jobs,
  skills,
  applications,
  savedJobIds,
  userRole,
  initialSearch = '',
  isSyncingJobs,
  liveJobsMeta,
  onRefreshLiveJobs,
  onApplyJob,
  onWithdrawApplication,
  onToggleSaveJob,
  onPostJob,
  onDeleteCustomJob,
}: JobsProps) {
  const [search, setSearch] = useState(initialSearch)
  const [location, setLocation] = useState('All')
  const [jobType, setJobType] = useState('All')
  const [sourceFilter, setSourceFilter] = useState<'all' | 'live' | 'saved'>('all')
  const [sortBy, setSortBy] = useState<'best-match' | 'latest'>('best-match')
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [applicationNote, setApplicationNote] = useState('')
  const [toast, setToast] = useState('')

  // Recruiter job form state
  const [showPostForm, setShowPostForm] = useState(userRole === 'Recruiter')
  const [newTitle, setNewTitle] = useState('')
  const [newCompany, setNewCompany] = useState('')
  const [newLocation, setNewLocation] = useState('Remote')
  const [newType, setNewType] = useState<'Internship' | 'Full Time'>('Internship')
  const [newSalary, setNewSalary] = useState('')
  const [newSkillsText, setNewSkillsText] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [postError, setPostError] = useState('')

  const uniqueLocations = Array.from(new Set(jobs.map(j => j.location))).slice(0, 30)

  const enrichedJobs = jobs
    .map(job => {
      const match = computeSkillMatch(job.skills, skills)
      return {
        ...job,
        matchScore: match.score,
        matchedSkills: match.matched,
        missingSkills: match.missing,
      }
    })
    .filter(job => {
      const q = search.trim().toLowerCase()
      const matchesSearch =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.skills.some(s => s.toLowerCase().includes(q))

      const matchesLocation = location === 'All' || job.location === location
      const matchesType = jobType === 'All' || job.type === jobType
      const matchesSource =
        sourceFilter === 'all' ||
        (sourceFilter === 'live' && Boolean(job.isLive)) ||
        (sourceFilter === 'saved' && savedJobIds.includes(job.id))

      return matchesSearch && matchesLocation && matchesType && matchesSource
    })
    .sort((a, b) => {
      if (sortBy === 'best-match') {
        if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore
      }
      return b.id - a.id
    })

  const liveCount = jobs.filter(j => j.isLive).length
  const internshipCount = jobs.filter(j => j.type === 'Internship').length

  const handleApply = (job: Job, note?: string) => {
    if (applications.some(app => app.jobId === job.id)) return
    onApplyJob(job.id, note)
    setApplicationNote('')
    setToast(`Application tracked for ${job.title} at ${job.company}!`)
  }

  const handlePostSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPostError('')

    if (!newTitle.trim() || !newCompany.trim() || !newDescription.trim()) {
      setPostError('Please fill in Job Title, Company Name, and Description.')
      return
    }

    const parsedSkills = newSkillsText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)

    onPostJob({
      title: newTitle.trim(),
      company: newCompany.trim(),
      location: newLocation.trim() || 'Remote',
      type: newType,
      salary: newSalary.trim() || 'Competitive',
      description: newDescription.trim(),
      skills: parsedSkills.length > 0 ? parsedSkills : ['JavaScript', 'Git'],
      postedBy: 'recruiter',
      postedAt: new Date().toISOString(),
      source: 'Recruiter',
      isLive: false,
    })

    setNewTitle('')
    setNewCompany('')
    setNewSalary('')
    setNewSkillsText('')
    setNewDescription('')
    setToast('New opportunity published to the live job board!')
  }

  return (
    <div className="jobs-page">
      <div className="jobs-heading-row">
        <div className="jobs-heading">
          <span className="jobs-badge">REAL-TIME CAREER OPPORTUNITIES</span>
          <h1>Live Internships &amp; Jobs</h1>
          <p>
            Synced in real time from Remotive, Arbeitnow &amp; Jobicy — ranked by your SkillNova AI skill match.
          </p>
        </div>

        <div className="jobs-header-actions">
          <button
            type="button"
            className="refresh-live-btn"
            disabled={isSyncingJobs}
            onClick={() => void onRefreshLiveJobs(search)}
          >
            {isSyncingJobs ? 'Syncing Live Feed...' : '↻ Refresh Live Jobs'}
          </button>

          {userRole === 'Recruiter' && (
            <button
              type="button"
              className="toggle-post-job-btn"
              onClick={() => setShowPostForm(prev => !prev)}
            >
              {showPostForm ? 'Hide Job Form' : '+ Post Opportunity'}
            </button>
          )}
        </div>
      </div>

      {/* Real-time Feed Status Bar */}
      <div className={`live-feed-banner ${liveJobsMeta.error ? 'warning' : ''}`}>
        <div className="live-feed-left">
          <span className={`live-dot ${isSyncingJobs ? 'syncing' : ''}`} />
          <div>
            <strong>
              {isSyncingJobs
                ? 'Fetching real-time internships and jobs...'
                : liveJobsMeta.sourcesActive.length > 0
                  ? `Live Feed Active (${liveJobsMeta.sourcesActive.join(' · ')})`
                  : 'Curated Fallback Mode'}
            </strong>
            <small>
              {liveJobsMeta.error
                ? liveJobsMeta.error
                : `${liveCount} live roles synced${
                    liveJobsMeta.lastSyncedAt
                      ? ` · Updated ${new Date(liveJobsMeta.lastSyncedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : ''
                  }`}
            </small>
          </div>
        </div>

        {search.trim() && (
          <button
            type="button"
            className="search-live-api-btn"
            disabled={isSyncingJobs}
            onClick={() => void onRefreshLiveJobs(search)}
          >
            Search APIs for &ldquo;{search.trim()}&rdquo;
          </button>
        )}
      </div>

      {toast && (
        <div className="jobs-toast">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')}>
            ✕
          </button>
        </div>
      )}

      {userRole === 'Recruiter' && showPostForm && (
        <form className="post-job-card" onSubmit={handlePostSubmit}>
          <h2>Recruiter Studio · Post an Opportunity</h2>
          {postError && <p className="post-job-error">{postError}</p>}

          <div className="post-job-grid">
            <input
              type="text"
              placeholder="Job Title (e.g. React Developer Intern)"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
            />
            <input
              type="text"
              placeholder="Company Name"
              value={newCompany}
              onChange={e => setNewCompany(e.target.value)}
            />
            <input
              type="text"
              placeholder="Location (e.g. Chennai, Remote)"
              value={newLocation}
              onChange={e => setNewLocation(e.target.value)}
            />
            <select
              value={newType}
              onChange={e => setNewType(e.target.value as 'Internship' | 'Full Time')}
            >
              <option value="Internship">Internship</option>
              <option value="Full Time">Full Time</option>
            </select>
            <input
              type="text"
              placeholder="Salary / Stipend (e.g. ₹15,000/month)"
              value={newSalary}
              onChange={e => setNewSalary(e.target.value)}
            />
            <input
              type="text"
              placeholder="Required Skills (comma-separated, e.g. React, TypeScript)"
              value={newSkillsText}
              onChange={e => setNewSkillsText(e.target.value)}
            />
          </div>

          <textarea
            rows={3}
            placeholder="Describe role responsibilities and qualifications..."
            value={newDescription}
            onChange={e => setNewDescription(e.target.value)}
          />

          <button type="submit" className="publish-job-btn">
            Publish Opportunity
          </button>
        </form>
      )}

      {/* Statistics */}
      <div className="jobs-stats">
        <div>
          <span>Total Opportunities</span>
          <h2>{jobs.length}</h2>
        </div>

        <div>
          <span>Live Feed Roles</span>
          <h2>{liveCount}</h2>
        </div>

        <div>
          <span>Internships</span>
          <h2>{internshipCount}</h2>
        </div>

        <div>
          <span>My Applications</span>
          <h2>{applications.length}</h2>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="jobs-filter-card">
        <input
          type="text"
          placeholder="Search title, company, or skill (e.g. React, Python, Intern)..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select value={location} onChange={e => setLocation(e.target.value)}>
          <option value="All">All Locations</option>
          {uniqueLocations.map(loc => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>

        <select value={jobType} onChange={e => setJobType(e.target.value)}>
          <option value="All">All Job Types</option>
          <option value="Internship">Internship</option>
          <option value="Full Time">Full Time</option>
        </select>

        <select
          value={sourceFilter}
          onChange={e => setSourceFilter(e.target.value as 'all' | 'live' | 'saved')}
        >
          <option value="all">All Sources ({jobs.length})</option>
          <option value="live">Live API Only ({liveCount})</option>
          <option value="saved">Saved Only ({savedJobIds.length})</option>
        </select>

        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value as 'best-match' | 'latest')}
        >
          <option value="best-match">Sort: Best Skill Match</option>
          <option value="latest">Sort: Latest</option>
        </select>
      </div>

      {/* Job Listings */}
      <div className="jobs-section-heading">
        <h2>Opportunities Feed</h2>
        <span>{enrichedJobs.length} opportunities shown</span>
      </div>

      <div className="jobs-grid">
        {enrichedJobs.map(job => {
          const isApplied = applications.some(app => app.jobId === job.id)
          const isSaved = savedJobIds.includes(job.id)
          return (
            <div className="job-card" key={job.id}>
              <div className="job-card-top">
                <div className="company-icon">{job.company.charAt(0)}</div>

                <div className="job-card-badges">
                  {job.isLive && (
                    <span className="live-source-pill">LIVE · {job.source}</span>
                  )}
                  {skills.length > 0 && (
                    <span className="match-pill">{job.matchScore}% Match</span>
                  )}
                  <span className="job-type">{job.type}</span>
                </div>
              </div>

              <div className="job-title-row">
                <div>
                  <h3>{job.title}</h3>
                  <p className="company-name">{job.company}</p>
                </div>
                <button
                  type="button"
                  className={`save-job-btn ${isSaved ? 'saved' : ''}`}
                  title={isSaved ? 'Remove bookmark' : 'Save job'}
                  onClick={() => onToggleSaveJob(job.id)}
                >
                  {isSaved ? '★' : '☆'}
                </button>
              </div>

              <div className="job-meta">
                <span>📍 {job.location}</span>
                <span>💰 {job.salary}</span>
                {job.postedAt && (
                  <span>🕒 {new Date(job.postedAt).toLocaleDateString()}</span>
                )}
              </div>

              <div className="job-skills">
                {job.skills.slice(0, 5).map(skill => {
                  const isMatched = job.matchedSkills.includes(skill)
                  return (
                    <span
                      key={skill}
                      className={isMatched ? 'skill-matched' : ''}
                    >
                      {isMatched ? `✓ ${skill}` : skill}
                    </span>
                  )
                })}
              </div>

              <div className="job-card-actions">
                <button
                  type="button"
                  className="view-job-btn"
                  onClick={() => setSelectedJob(job)}
                >
                  View Details
                </button>

                {job.externalUrl ? (
                  <a
                    className="external-apply-link"
                    href={job.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (!isApplied) handleApply(job)
                    }}
                  >
                    Apply Live ↗
                  </a>
                ) : (
                  <button
                    type="button"
                    className="apply-job-btn"
                    disabled={isApplied}
                    onClick={() => handleApply(job)}
                  >
                    {isApplied ? 'Applied ✓' : 'Apply Now'}
                  </button>
                )}

                {job.postedBy === 'recruiter' && userRole === 'Recruiter' && (
                  <button
                    type="button"
                    className="delete-custom-job-btn"
                    onClick={() => onDeleteCustomJob(job.id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {enrichedJobs.length === 0 && (
        <div className="no-jobs">
          <span>🔍</span>
          <h3>No opportunities match those filters</h3>
          <p>Try clearing your search or click &ldquo;Search APIs&rdquo; to query the live job feeds.</p>
        </div>
      )}

      {/* Job Details Modal */}
      {selectedJob && (
        <div
          className="job-modal-overlay"
          onClick={() => setSelectedJob(null)}
        >
          <div className="job-modal" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              className="close-job-modal"
              onClick={() => setSelectedJob(null)}
            >
              ✕
            </button>

            <div className="job-card-badges">
              {selectedJob.isLive && (
                <span className="live-source-pill">LIVE · {selectedJob.source}</span>
              )}
              <span className="job-type">{selectedJob.type}</span>
            </div>

            <h2>{selectedJob.title}</h2>
            <h3>{selectedJob.company}</h3>

            <p className="modal-meta">
              📍 {selectedJob.location} · 💰 {selectedJob.salary}
            </p>

            <h4>Job Description</h4>
            <p className="modal-description">{selectedJob.description}</p>

            <h4>Required Skills</h4>
            <div className="job-skills">
              {selectedJob.skills.map(skill => {
                const matched = skills.some(
                  s => s.name.toLowerCase() === skill.toLowerCase()
                )
                return (
                  <span key={skill} className={matched ? 'skill-matched' : ''}>
                    {matched ? `✓ ${skill}` : skill}
                  </span>
                )
              })}
            </div>

            {!applications.some(a => a.jobId === selectedJob.id) && (
              <div className="modal-note-wrap">
                <label htmlFor="app-note">Optional Note / Tracker Memo</label>
                <textarea
                  id="app-note"
                  rows={2}
                  placeholder="Highlight a relevant project or save a reminder..."
                  value={applicationNote}
                  onChange={e => setApplicationNote(e.target.value)}
                />
              </div>
            )}

            <div className="modal-footer-actions">
              {selectedJob.externalUrl && (
                <a
                  className="modal-external-btn"
                  href={selectedJob.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleApply(selectedJob, applicationNote)}
                >
                  Open Live Listing &amp; Apply ↗
                </a>
              )}

              <button
                type="button"
                className="modal-apply-btn"
                disabled={applications.some(a => a.jobId === selectedJob.id)}
                onClick={() => handleApply(selectedJob, applicationNote)}
              >
                {applications.some(a => a.jobId === selectedJob.id)
                  ? 'Tracked in My Applications ✓'
                  : 'Track Application'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* My Applications */}
      <section className="my-applications">
        <h2>My Applications ({applications.length})</h2>

        {applications.length === 0 ? (
          <p>You haven&apos;t applied for any opportunities yet.</p>
        ) : (
          applications.map(app => {
            const job = jobs.find(item => item.id === app.jobId)
            if (!job) return null

            return (
              <div className="application-item" key={app.jobId}>
                <div>
                  <h3>{job.title}</h3>
                  <p>
                    {job.company} · {job.location} · Applied{' '}
                    {new Date(app.appliedAt).toLocaleDateString()}
                  </p>
                  {app.note && <small className="app-note-text">Note: {app.note}</small>}
                </div>

                <div className="application-item-right">
                  <span className="app-status-pill">{app.status}</span>
                  <button
                    type="button"
                    className="withdraw-btn"
                    onClick={() => {
                      onWithdrawApplication(app.jobId)
                      setToast(`Withdrew application for ${job.title}.`)
                    }}
                  >
                    Withdraw
                  </button>
                </div>
              </div>
            )
          })
        )}
      </section>
    </div>
  )
}

export default Jobs
