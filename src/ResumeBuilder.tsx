import { useState } from 'react'
import A4ResumeSheet from './A4ResumeSheet'
import './ResumeBuilder.css'
import type {
  OptionalResumeSections,
  ResumeBuilderData,
  Skill,
  StoredResume,
  StudentProfileData,
} from './types'
import {
  STRENGTH_AREAS,
  analyzeResumeText,
  generateTailoredSummary,
} from './utils/resumeAnalyzer'
import {
  RESUME_TEMPLATES,
  exportResumeAsA4Pdf,
  exportResumeAsPng,
  exportResumeAsPortfolio,
  exportResumeAsTxt,
  resumeDataToPlainText,
} from './utils/resumeExporter'
import { buildDefaultResumeBuilderData } from './utils/storage'

function bulletCoachNote(raw: string): string {
  const text = raw.trim()
  if (!text) return 'Start with what you did, then add the tool and result.'
  const hasAction = /\b(built|created|designed|developed|improved|implemented|led|launched|automated|reduced|increased|delivered|analyzed|optimized|managed|resolved|shipped|organized)\b/i.test(text)
  const hasOutcome = /\d|%|increased|reduced|improved|saved|delivered|grew|cut|raised|lowered|result/i.test(text)
  if (hasAction && hasOutcome) return 'Strong: clear action and outcome.'
  if (!hasAction && !hasOutcome) return 'Try: action verb + what you built + result. Add only results you can support.'
  if (!hasAction) return 'Lead with your action, then keep the real result.'
  return 'Good action verb. Add a concrete result or scale if you can verify it.'
}

type ResumeBuilderProps = {
  data: ResumeBuilderData
  profile: StudentProfileData
  skills: Skill[]
  storedResume: StoredResume | null
  onChange: (data: ResumeBuilderData) => void
  onSaveToAtsChecker: (stored: StoredResume) => void
}

function ResumeBuilder({
  data,
  profile,
  skills,
  storedResume,
  onChange,
  onSaveToAtsChecker,
}: ResumeBuilderProps) {
  const [skillInput, setSkillInput] = useState('')
  const [certInput, setCertInput] = useState('')
  const [achInput, setAchInput] = useState('')
  const [extraInput, setExtraInput] = useState('')
  const [langInput, setLangInput] = useState('')
  const [hobbyInput, setHobbyInput] = useState('')
  const [feedback, setFeedback] = useState('')
  const [jobDescription, setJobDescription] = useState('')

  const plainText = resumeDataToPlainText(data)
  const liveAnalysis = analyzeResumeText(
    plainText,
    `${data.fullName || 'Resume'}.pdf`,
    profile,
    skills
  )
  const evidenceMap = data.skillEvidence ?? {}
  const evidenceLinks = data.skillEvidenceLinks ?? {}
  const evidenceOptions = [
    ...data.projects.map(project => ({ value: `project:${project.id}`, label: `Project · ${project.title || 'Untitled project'}` })),
    ...(data.enabledOptional.experience
      ? data.experiences.map(experience => ({ value: `experience:${experience.id}`, label: `Experience · ${experience.role || 'Role'} at ${experience.company || 'Company'}` }))
      : []),
  ]
  const mappedSkills = data.skills.filter(skill => evidenceOptions.some(option => option.value === evidenceMap[skill]))
  const matchedSkills = data.skills.filter(skill => jobDescription.toLowerCase().includes(skill.toLowerCase()))
  const notMatchedSkills = data.skills.filter(skill => !matchedSkills.includes(skill))
  const fitScore = data.skills.length ? Math.round((matchedSkills.length / data.skills.length) * 100) : 0
  const targetProjects = data.projects.filter(project => {
    const projectText = `${project.title} ${project.techStack} ${project.bullets.join(' ')}`.toLowerCase()
    return matchedSkills.some(skill => projectText.includes(skill.toLowerCase()))
  })
  const scanBullets = [
    ...(data.enabledOptional.experience ? data.experiences.flatMap(item => item.bullets.filter(Boolean)) : []),
    ...[...targetProjects, ...data.projects.filter(project => !targetProjects.includes(project))].flatMap(item => item.bullets.filter(Boolean)),
  ].slice(0, 3)
  const educationReady = Boolean(data.college.trim() && (data.degree.trim() || data.department.trim()))
  const proofReady = data.projects.some(project => project.bullets.some(bullet => bullet.trim())) ||
    (data.enabledOptional.experience && data.experiences.some(experience => experience.bullets.some(bullet => bullet.trim())))
  const completionChecks = [
    Boolean(data.fullName.trim()), Boolean(data.targetTitle.trim()), Boolean(data.email.trim()),
    Boolean(data.phone.trim()), Boolean(data.location.trim()), Boolean(data.summary.trim()),
    educationReady, data.skills.length > 0, proofReady,
  ]
  const completionPercent = Math.round(completionChecks.filter(Boolean).length / completionChecks.length * 100)
  const jumpToSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const updateField = <K extends keyof ResumeBuilderData>(
    key: K,
    value: ResumeBuilderData[K]
  ) => {
    onChange({ ...data, [key]: value })
  }

  const toggleOptional = (key: keyof OptionalResumeSections) => {
    onChange({
      ...data,
      enabledOptional: {
        ...data.enabledOptional,
        [key]: !data.enabledOptional[key],
      },
    })
  }

  const handleSyncFromProfile = () => {
    const fresh = buildDefaultResumeBuilderData(profile, skills, storedResume)
    onChange({
      ...data,
      fullName: profile.name.trim() || data.fullName,
      targetTitle: profile.jobRole.trim() || data.targetTitle,
      email: profile.email.trim() || data.email,
      phone: profile.phone.trim() || data.phone,
      location: profile.location.trim() || data.location,
      college: profile.college.trim() || data.college,
      photo: data.photo,
      degree: profile.degree || data.degree,
      department: profile.department || data.department,
      graduationYear: profile.graduation || data.graduationYear,
      skills: Array.from(new Set([...data.skills, ...fresh.skills])),
      languages: Array.from(new Set([...data.languages, ...fresh.languages])),
      enabledOptional: {
        ...data.enabledOptional,
        languages:
          data.enabledOptional.languages ||
          data.languages.length > 0 ||
          fresh.languages.length > 0,
      },
    })
    setFeedback('Synced your latest profile details, languages, and skills into the resume!')
  }

  const handleAutoSummary = () => {
    const generated = generateTailoredSummary(
      {
        ...profile,
        name: data.fullName,
        jobRole: data.targetTitle,
        college: data.college,
        degree: data.degree,
        department: data.department,
      },
      data.skills.map((s, idx) => ({ id: idx, name: s, level: 'Intermediate' })),
      STRENGTH_AREAS[0]
    ).replace(/^Summary:\s*/i, '')
    updateField('summary', generated)
    setFeedback('Generated an ATS-friendly summary using your skills and target role.')
  }

  const handleAddSkill = () => {
    const trimmed = skillInput.trim()
    if (!trimmed) return
    if (!data.skills.some(s => s.toLowerCase() === trimmed.toLowerCase())) {
      updateField('skills', [...data.skills, trimmed])
    }
    setSkillInput('')
  }

  const handleAddProject = () => {
    updateField('projects', [
      ...data.projects,
      {
        id: Date.now(),
        title: '',
        techStack: '',
        duration: '',
        bullets: [''],
      },
    ])
  }

  const handleAddExperience = () => {
    onChange({
      ...data,
      enabledOptional: { ...data.enabledOptional, experience: true },
      experiences: [
        ...data.experiences,
        {
          id: Date.now(),
          role: '',
          company: '',
          duration: '',
          bullets: [''],
        },
      ],
    })
  }

  const addListTag = (
    field: 'certifications' | 'achievements' | 'extracurricular' | 'languages' | 'hobbies',
    raw: string,
    clear: () => void
  ) => {
    const trimmed = raw.trim()
    if (!trimmed) return
    updateField(field, [...data[field], trimmed])
    clear()
  }

  const handleSyncToAts = () => {
    onSaveToAtsChecker({
      fileName: `${(data.fullName || 'SkillNova').replace(/\s+/g, '_')}_Resume.pdf`,
      fileSize: Math.max(2048, plainText.length),
      uploadedAt: new Date().toISOString(),
      extractedText: plainText,
      analysis: liveAnalysis,
    })
    setFeedback(`Saved to ATS Checker! Current ATS Score: ${liveAnalysis.score}/100.`)
  }

  return (
    <div className="builder-page">
      <div className="builder-top-bar">
        <div>
          <span className="builder-badge">✦ SKILLNOVA RESUME STUDIO</span>
          <h1>Build a resume recruiters can scan quickly.</h1>
          <p>
            Start with a clean, single-column A4 format. Add your real experience, projects, education, and skills, then review the exact page before downloading.
          </p>
        </div>

        <div className="builder-top-right">
          <div className={`builder-ats-pill ${liveAnalysis.score >= 75 ? 'good' : 'low'}`}>
            <span>Live ATS Score</span>
            <strong>{liveAnalysis.score} / 100</strong>
          </div>
          <button
            type="button"
            className="builder-sync-btn"
            onClick={handleSyncFromProfile}
          >
            ↻ Sync Profile &amp; Skills
          </button>
        </div>
      </div>

      <section className="studio-progress-panel" aria-label="Resume building progress">
        <div className="studio-progress-top">
          <div><span className="studio-overline">YOUR RESUME AT A GLANCE</span><h2>{completionPercent}% of core content added</h2></div>
          <span className="studio-progress-caption">{completionChecks.filter(Boolean).length} of {completionChecks.length} essentials</span>
        </div>
        <div className="studio-progress-track"><span style={{ width: `${completionPercent}%` }} /></div>
        <div className="studio-step-nav">
          {[
            { id: 'builder-contact', number: '01', title: 'Position', note: 'Contact & education', done: completionChecks.slice(0, 7).every(Boolean) },
            { id: 'builder-evidence', number: '02', title: 'Prove it', note: 'Skills & experience', done: completionChecks[7] && proofReady },
            { id: 'builder-preview', number: '03', title: 'Review', note: 'Recruiter preview', done: false },
            { id: 'builder-download', number: '04', title: 'Export', note: 'Choose your format', done: false },
          ].map(step => <button type="button" key={step.id} onClick={() => jumpToSection(step.id)} className={step.done ? 'complete' : ''}><span>{step.done ? '✓' : step.number}</span><strong>{step.title}</strong><small>{step.note}</small></button>)}
        </div>
      </section>

      {feedback && (
        <div className="builder-feedback">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')}>
            ✕
          </button>
        </div>
      )}

      <section className="evidence-studio" id="builder-evidence">
        <div className="evidence-studio-heading">
          <span className="builder-badge">✦ EVIDENCE-FIRST TOOLS</span>
          <h2>Make every claim earn its place</h2>
          <p>Connect skills to real work and tailor the story to a role without adding claims you cannot support.</p>
        </div>
        <div className="evidence-tools-grid">
          <article className="evidence-tool-card">
            <div className="evidence-tool-title"><h3>Skill-to-proof map</h3><strong>{mappedSkills.length}/{data.skills.length} backed</strong></div>
            <p>Link each skill to a project or experience that demonstrates it.</p>
            {data.skills.length === 0 ? <small>Add skills to begin mapping evidence.</small> : data.skills.map(skill => (
              <div className="evidence-map-row" key={skill}>
                <span>{skill}</span>
                <select aria-label={`Evidence for ${skill}`} value={evidenceMap[skill] || ''} onChange={event => updateField('skillEvidence', { ...evidenceMap, [skill]: event.target.value })}>
                  <option value="">Choose proof…</option>
                  {evidenceOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
                {evidenceMap[skill] && <input className="evidence-url-input" type="url" aria-label={`Proof link for ${skill}`} value={evidenceLinks[skill] || ''} onChange={event => updateField('skillEvidenceLinks', { ...evidenceLinks, [skill]: event.target.value })} placeholder="Optional proof link · GitHub, demo, certificate" />}
              </div>
            ))}
            {data.skills.length > mappedSkills.length && <small className="evidence-note">Unmapped skills are fine, but evidence makes your resume more credible.</small>}
          </article>

          <article className="evidence-tool-card job-fit-tool">
            <div className="evidence-tool-title"><h3>Target-role fit</h3><strong>{jobDescription.trim() ? `${fitScore}% skill overlap` : 'Live check'}</strong></div>
            <p>Paste a job description to see which of your current skills it mentions.</p>
            <textarea rows={5} value={jobDescription} onChange={event => setJobDescription(event.target.value)} placeholder="Paste the job description here…" />
            {jobDescription.trim() && <div className="fit-result">
              <span><b>Matched skills:</b> {matchedSkills.length ? matchedSkills.join(', ') : 'None of your listed skills appear yet.'}</span>
              {notMatchedSkills.length > 0 && <span><b>Not mentioned:</b> {notMatchedSkills.join(', ')}</span>}
              <small>Use only relevant skills you can demonstrate. This check does not add keywords to your resume.</small>
              <div className="target-proof-preview"><b>Most relevant project proof</b>{targetProjects.length ? targetProjects.slice(0, 3).map(project => <span key={project.id}>{project.title || 'Untitled project'} · {project.techStack || 'Add tools'}<small>{project.bullets.find(Boolean) || 'Add a concrete contribution and result.'}</small></span>) : <small>No project currently connects to the matched skills. Add relevant tools or results to a project only when accurate.</small>}</div>
            </div>}
          </article>
        </div>
      </section>

      {/* Template Switcher */}
      <section className="builder-templates-bar" id="builder-design">
        <div className="templates-bar-head">
          <h2>Choose a resume design ({RESUME_TEMPLATES.length} professional templates)</h2>
          <p className="template-selection-hint">Choose a layout first. Your live preview and downloads will use this design.</p>
        </div>

        <div className="template-cards-grid">
          {RESUME_TEMPLATES.map(tpl => (
            <button
              type="button"
              key={tpl.id}
              className={`template-choice-card ${data.template === tpl.id ? 'active' : ''}`}
              onClick={() => updateField('template', tpl.id)}
            >
              <span
                className={`tpl-swatch tpl-swatch-${tpl.id}`}
                style={{ '--template-accent': tpl.accent } as React.CSSProperties}
                aria-hidden="true"
              />
              <div>
                <strong>{tpl.name}</strong>
                <small>{tpl.tagline}</small>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Resume editor, followed by the review preview */}
      <div className="builder-workspace">
        <div className="builder-form-col">
          {/* 1. Required: Contact */}
          <div className="builder-card" id="builder-contact">
            <div className="section-label-row">
              <h3>1. Contact &amp; Professional Details</h3>
              <span className="tag-required">Required</span>
            </div>

            <div className="builder-grid-2">
              <div className="full-col">
                <label htmlFor="resume-photo">Profile photo (optional)</label>
                <input id="resume-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setFeedback('Choose a JPG, PNG, or WebP image.'); return }
                  if (file.size > 2 * 1024 * 1024) { setFeedback('Choose an image under 2 MB.'); return }
                  const reader = new FileReader()
                  reader.onload = () => updateField('photo', String(reader.result || ''))
                  reader.readAsDataURL(file)
                }} />
                {data.photo && <button type="button" className="builder-sync-btn" onClick={() => updateField('photo', '')}>Remove photo</button>}
                <small>JPG, PNG or WebP · under 2 MB</small>
              </div>
              <div>
                <label>Full Name *</label>
                <input
                  value={data.fullName}
                  onChange={e => updateField('fullName', e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                />
              </div>
              <div>
                <label>Professional Headline *</label>
                <input
                  value={data.targetTitle}
                  onChange={e => updateField('targetTitle', e.target.value)}
                  placeholder="e.g. Frontend Developer"
                />
              </div>
              <div>
                <label>Email *</label>
                <input
                  type="email"
                  value={data.email}
                  onChange={e => updateField('email', e.target.value)}
                  placeholder="e.g. you@example.com"
                />
              </div>
              <div>
                <label>Phone *</label>
                <input
                  value={data.phone}
                  onChange={e => updateField('phone', e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                />
              </div>
              <div className="full-col">
                <label>City / Region *</label>
                <input
                  value={data.location}
                  onChange={e => updateField('location', e.target.value)}
                  placeholder="e.g. Chennai, India"
                />
              </div>
            </div>
          </div>

          {/* 2. Required: Summary */}
          <div className="builder-card" id="builder-summary">
            <div className="section-label-row">
              <h3>2. Professional Summary</h3>
              <div className="section-right-actions">
                <button
                  type="button"
                  className="mini-ai-btn"
                  onClick={handleAutoSummary}
                >
                  ✦ Auto-Write
                </button>
                <span className="tag-required">Required</span>
              </div>
            </div>
            <textarea
              rows={3}
              value={data.summary}
              onChange={e => updateField('summary', e.target.value)}
              placeholder="Write a concise 2-3 sentence summary highlighting your skills and career focus..."
            />
          </div>

          {/* 3. Required: Education */}
          <div className="builder-card" id="builder-education">
            <div className="section-label-row">
              <h3>3. Education</h3>
              <span className="tag-required">Required</span>
            </div>
            <div className="builder-grid-2">
              <div className="full-col">
                <label>College / University *</label>
                <input
                  value={data.college}
                  onChange={e => updateField('college', e.target.value)}
                  placeholder="e.g. Anna University / SRM Institute"
                />
              </div>
              <div>
                <label>Degree *</label>
                <input
                  value={data.degree}
                  onChange={e => updateField('degree', e.target.value)}
                  placeholder="e.g. BCA, B.Tech"
                />
              </div>
              <div>
                <label>Department *</label>
                <input
                  value={data.department}
                  onChange={e => updateField('department', e.target.value)}
                  placeholder="e.g. Computer Applications"
                />
              </div>
              <div>
                <label>Graduation Year *</label>
                <input
                  value={data.graduationYear}
                  onChange={e => updateField('graduationYear', e.target.value)}
                  placeholder="e.g. 2027"
                />
              </div>
              <div>
                <label>CGPA / % (Optional)</label>
                <input
                  value={data.gpa}
                  onChange={e => updateField('gpa', e.target.value)}
                  placeholder="e.g. 8.6 CGPA"
                />
              </div>
            </div>
          </div>

          {/* 4. Required: Skills */}
          <div className="builder-card" id="builder-skills">
            <div className="section-label-row">
              <h3>4. Technical Skills</h3>
              <span className="tag-required">Required</span>
            </div>
            <div className="inline-add-row">
              <input
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddSkill()
                  }
                }}
                placeholder="Add skill (e.g. TypeScript, SQL)..."
              />
              <button type="button" onClick={handleAddSkill}>
                + Add
              </button>
            </div>
            <div className="builder-tags-wrap">
              {data.skills.map(skill => (
                <span className="builder-tag" key={skill}>
                  {skill}
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'skills',
                        data.skills.filter(s => s !== skill)
                      )
                    }
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* 5. Required: Projects */}
          <div className="builder-card" id="builder-projects">
            <div className="section-label-row">
              <h3>5. Projects</h3>
              <div className="section-right-actions">
                <button
                  type="button"
                  className="mini-ai-btn"
                  onClick={handleAddProject}
                >
                  + Add Project
                </button>
                <span className="tag-required">Required</span>
              </div>
            </div>

            {data.projects.length === 0 ? (
              <p className="empty-sub-hint">
                No projects added yet. Click <strong>+ Add Project</strong> to enter your own project (Example: E-Commerce Web App using React &amp; SQL).
              </p>
            ) : (
              data.projects.map((proj, pIdx) => (
                <div className="sub-entry-box" key={proj.id}>
                  <div className="sub-entry-head">
                    <strong>Project #{pIdx + 1}</strong>
                    <button
                      type="button"
                      className="remove-sub-btn"
                      onClick={() =>
                        updateField(
                          'projects',
                          data.projects.filter(p => p.id !== proj.id)
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>

                  <div className="builder-grid-2">
                    <label className="builder-field-label">Project name
                    <input
                      value={proj.title}
                      onChange={e => {
                        const next = data.projects.map(p =>
                          p.id === proj.id ? { ...p, title: e.target.value } : p
                        )
                        updateField('projects', next)
                      }}
                      placeholder="e.g. Task Manager Web App"
                    />
                    </label>
                    <label className="builder-field-label">Tools and technologies
                    <input
                      value={proj.techStack}
                      onChange={e => {
                        const next = data.projects.map(p =>
                          p.id === proj.id ? { ...p, techStack: e.target.value } : p
                        )
                        updateField('projects', next)
                      }}
                      placeholder="e.g. React, Node.js, SQL"
                    />
                    </label>
                    <label className="builder-field-label">Dates / duration
                      <input
                        value={proj.duration}
                        onChange={e => updateField('projects', data.projects.map(project => project.id === proj.id ? { ...project, duration: e.target.value } : project))}
                        placeholder="e.g. Jan 2026 – Mar 2026"
                      />
                    </label>
                  </div>

                  <label className="bullets-label">
                    Achievement Bullets (1 per line — start with action verbs &amp; metrics):
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Built a responsive task dashboard with React, reducing manual tracking time by 30%."
                    value={proj.bullets.join('\n')}
                    onChange={e => {
                      const next = data.projects.map(p =>
                        p.id === proj.id
                          ? { ...p, bullets: e.target.value.split('\n') }
                          : p
                      )
                      updateField('projects', next)
                    }}
                  />
                  <ul className="impact-coach-notes" aria-label="Impact writing feedback">
                    {proj.bullets.slice(0, 3).map((bullet, index) => <li key={index}>{bulletCoachNote(bullet)}</li>)}
                  </ul>
                </div>
              ))
            )}
          </div>

          {/* Optional Sections Panel */}
          <div className="builder-card optional-master-card">
            <div className="section-label-row">
              <h3>Optional Sections</h3>
              <span className="tag-optional">Optional · Toggle Only What You Need</span>
            </div>
            <p className="optional-note">
              Keep your A4 resume focused on 1 page. Turn on only the optional sections that strengthen your application (for example, Hobbies are usually unnecessary unless directly relevant).
            </p>

            {/* Optional: Portfolio & Social Links */}
            <div className="opt-toggle-block">
              <label className="opt-switch">
                <input
                  type="checkbox"
                  checked={data.enabledOptional.links}
                  onChange={() => toggleOptional('links')}
                />
                <span>GitHub, LinkedIn &amp; Portfolio Links</span>
                <small>Recommended for tech roles</small>
              </label>

              {data.enabledOptional.links && (
                <div className="opt-body builder-grid-2">
                  <input
                    value={data.github}
                    onChange={e => updateField('github', e.target.value)}
                    placeholder="github.com/username"
                  />
                  <input
                    value={data.linkedin}
                    onChange={e => updateField('linkedin', e.target.value)}
                    placeholder="linkedin.com/in/username"
                  />
                  <input
                    className="full-col"
                    value={data.portfolio}
                    onChange={e => updateField('portfolio', e.target.value)}
                    placeholder="yourportfolio.dev"
                  />
                </div>
              )}
            </div>

            {/* Optional: Experience / Internships */}
            <div className="opt-toggle-block">
              <label className="opt-switch">
                <input
                  type="checkbox"
                  checked={data.enabledOptional.experience}
                  onChange={() => {
                    if (!data.enabledOptional.experience && data.experiences.length === 0) {
                      handleAddExperience()
                    } else {
                      toggleOptional('experience')
                    }
                  }}
                />
                <span>Work / Internship Experience</span>
                <small>Optional for freshers</small>
              </label>

              {data.enabledOptional.experience && (
                <div className="opt-body">
                  {data.experiences.map((exp, eIdx) => (
                    <div className="sub-entry-box" key={exp.id}>
                      <div className="sub-entry-head">
                        <strong>Experience #{eIdx + 1}</strong>
                        <button
                          type="button"
                          className="remove-sub-btn"
                          onClick={() =>
                            updateField(
                              'experiences',
                              data.experiences.filter(item => item.id !== exp.id)
                            )
                          }
                        >
                          Remove
                        </button>
                      </div>
                      <div className="builder-grid-2">
                        <input
                          value={exp.role}
                          onChange={e =>
                            updateField(
                              'experiences',
                              data.experiences.map(item =>
                                item.id === exp.id ? { ...item, role: e.target.value } : item
                              )
                            )
                          }
                          placeholder="e.g. Web Developer Intern"
                        />
                        <input
                          value={exp.company}
                          onChange={e =>
                            updateField(
                              'experiences',
                              data.experiences.map(item =>
                                item.id === exp.id
                                  ? { ...item, company: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder="e.g. TechNova Solutions"
                        />
                        <input
                          className="full-col"
                          value={exp.duration}
                          onChange={e =>
                            updateField(
                              'experiences',
                              data.experiences.map(item =>
                                item.id === exp.id
                                  ? { ...item, duration: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder="e.g. May 2026 – Jul 2026"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="e.g. Developed 4 reusable React components and resolved 12 UI issues."
                        value={exp.bullets.join('\n')}
                        onChange={e =>
                          updateField(
                            'experiences',
                            data.experiences.map(item =>
                              item.id === exp.id
                                ? { ...item, bullets: e.target.value.split('\n') }
                                : item
                            )
                          )
                        }
                      />
                      <ul className="impact-coach-notes" aria-label="Impact writing feedback">
                        {exp.bullets.slice(0, 3).map((bullet, index) => <li key={index}>{bulletCoachNote(bullet)}</li>)}
                      </ul>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="mini-ai-btn"
                    onClick={handleAddExperience}
                  >
                    + Add Experience Entry
                  </button>
                </div>
              )}
            </div>

            {/* Optional: Certifications */}
            <div className="opt-toggle-block">
              <label className="opt-switch">
                <input
                  type="checkbox"
                  checked={data.enabledOptional.certifications}
                  onChange={() => toggleOptional('certifications')}
                />
                <span>Certifications &amp; Courses</span>
                <small>Optional</small>
              </label>

              {data.enabledOptional.certifications && (
                <div className="opt-body">
                  <div className="inline-add-row">
                    <input
                      value={certInput}
                      onChange={e => setCertInput(e.target.value)}
                      placeholder="e.g. Meta Frontend Developer Certificate"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addListTag('certifications', certInput, () => setCertInput(''))
                      }
                    >
                      + Add
                    </button>
                  </div>
                  <div className="builder-tags-wrap">
                    {data.certifications.map((item, idx) => (
                      <span className="builder-tag" key={idx}>
                        {item}
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'certifications',
                              data.certifications.filter((_, i) => i !== idx)
                            )
                          }
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Optional: Achievements */}
            <div className="opt-toggle-block">
              <label className="opt-switch">
                <input
                  type="checkbox"
                  checked={data.enabledOptional.achievements}
                  onChange={() => toggleOptional('achievements')}
                />
                <span>Achievements &amp; Awards</span>
                <small>Optional</small>
              </label>

              {data.enabledOptional.achievements && (
                <div className="opt-body">
                  <div className="inline-add-row">
                    <input
                      value={achInput}
                      onChange={e => setAchInput(e.target.value)}
                      placeholder="e.g. Winner — Campus Hackathon 2026"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addListTag('achievements', achInput, () => setAchInput(''))
                      }
                    >
                      + Add
                    </button>
                  </div>
                  <div className="builder-tags-wrap">
                    {data.achievements.map((item, idx) => (
                      <span className="builder-tag" key={idx}>
                        {item}
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'achievements',
                              data.achievements.filter((_, i) => i !== idx)
                            )
                          }
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Optional: Extracurricular */}
            <div className="opt-toggle-block">
              <label className="opt-switch">
                <input
                  type="checkbox"
                  checked={data.enabledOptional.extracurricular}
                  onChange={() => toggleOptional('extracurricular')}
                />
                <span>Extracurricular / Volunteering</span>
                <small>Optional</small>
              </label>

              {data.enabledOptional.extracurricular && (
                <div className="opt-body">
                  <div className="inline-add-row">
                    <input
                      value={extraInput}
                      onChange={e => setExtraInput(e.target.value)}
                      placeholder="e.g. Coding Club Volunteer Lead"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addListTag('extracurricular', extraInput, () => setExtraInput(''))
                      }
                    >
                      + Add
                    </button>
                  </div>
                  <div className="builder-tags-wrap">
                    {data.extracurricular.map((item, idx) => (
                      <span className="builder-tag" key={idx}>
                        {item}
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'extracurricular',
                              data.extracurricular.filter((_, i) => i !== idx)
                            )
                          }
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Optional: Languages */}
            <div className="opt-toggle-block">
              <label className="opt-switch">
                <input
                  type="checkbox"
                  checked={data.enabledOptional.languages}
                  onChange={() => toggleOptional('languages')}
                />
                <span>Languages Known</span>
                <small>Optional</small>
              </label>

              {data.enabledOptional.languages && (
                <div className="opt-body">
                  <div className="inline-add-row">
                    <input
                      value={langInput}
                      onChange={e => setLangInput(e.target.value)}
                      placeholder="e.g. English, Tamil, Hindi"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addListTag('languages', langInput, () => setLangInput(''))
                      }
                    >
                      + Add
                    </button>
                  </div>
                  <div className="builder-tags-wrap">
                    {data.languages.map((item, idx) => (
                      <span className="builder-tag" key={idx}>
                        {item}
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'languages',
                              data.languages.filter((_, i) => i !== idx)
                            )
                          }
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Optional: Hobbies (often unnecessary) */}
            <div className="opt-toggle-block">
              <label className="opt-switch">
                <input
                  type="checkbox"
                  checked={data.enabledOptional.hobbies}
                  onChange={() => toggleOptional('hobbies')}
                />
                <span>Hobbies &amp; Interests</span>
                <small>Usually unnecessary unless job-relevant</small>
              </label>

              {data.enabledOptional.hobbies && (
                <div className="opt-body">
                  <div className="inline-add-row">
                    <input
                      value={hobbyInput}
                      onChange={e => setHobbyInput(e.target.value)}
                      placeholder="e.g. Open-source contributing, Chess"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addListTag('hobbies', hobbyInput, () => setHobbyInput(''))
                      }
                    >
                      + Add
                    </button>
                  </div>
                  <div className="builder-tags-wrap">
                    {data.hobbies.map((item, idx) => (
                      <span className="builder-tag" key={idx}>
                        {item}
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'hobbies',
                              data.hobbies.filter((_, i) => i !== idx)
                            )
                          }
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live A4 Preview Column */}
        <div className="builder-preview-col" id="builder-preview">
          <div className="preview-sticky-header">
            <span>Live A4 Preview (210 × 297 mm)</span>
            <small>Template: {RESUME_TEMPLATES.find(t => t.id === data.template)?.name}</small>
          </div>
          <section className="recruiter-scan-card">
            <div className="recruiter-scan-kicker"><span>10-SECOND RECRUITER SCAN</span><strong>{mappedSkills.length} skills backed by work</strong></div>
            <h2>{data.fullName || 'Your name'} <span>{data.targetTitle || 'Target role'}</span></h2>
            {data.summary && <p>{data.summary.length > 180 ? `${data.summary.slice(0, 177).trim()}…` : data.summary}</p>}
            <div className="scan-skill-list">{mappedSkills.slice(0, 6).map(skill => evidenceLinks[skill] ? <a key={skill} href={/^https?:\/\//i.test(evidenceLinks[skill]) ? evidenceLinks[skill] : `https://${evidenceLinks[skill]}`} target="_blank" rel="noreferrer">✓ {skill} ↗</a> : <span key={skill}>✓ {skill}</span>)}{mappedSkills.length === 0 && <small>Map a skill to a project or experience to show proof here.</small>}</div>
            {scanBullets.length > 0 && <ul>{scanBullets.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul>}
          </section>
          <A4ResumeSheet data={data} />
        </div>
      </div>

      <section className="builder-download-section" id="builder-download">
        <div>
          <span className="builder-badge">FINAL STEP</span>
          <h2>Review complete? Download your resume</h2>
          <p>Check the preview above, then choose the format you want to save or share.</p>
        </div>
        <div className="builder-export-bar">
          <button type="button" className="export-btn primary" onClick={() => exportResumeAsA4Pdf(data)}>⬇ Download A4 PDF</button>
          <button type="button" className="export-btn" onClick={() => exportResumeAsPng(data)}>🖼 Download PNG</button>
          <button type="button" className="export-btn" onClick={() => exportResumeAsTxt(data)}>📄 Download TXT</button>
          <button type="button" className="export-btn" onClick={() => exportResumeAsPortfolio(data)}>↗ Shareable Portfolio HTML</button>
          <button type="button" className="export-btn secondary" onClick={handleSyncToAts}>✓ Save to ATS Checker</button>
        </div>
        <p className="export-hint">The PDF opens your browser's print dialog. Choose Save as PDF, A4 paper, 100% scale, and Background graphics for the closest match to the preview.</p>
      </section>
    </div>
  )
}

export default ResumeBuilder
