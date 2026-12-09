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
  exportResumeAsTxt,
  resumeDataToPlainText,
} from './utils/resumeExporter'
import { buildDefaultResumeBuilderData } from './utils/storage'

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

  const plainText = resumeDataToPlainText(data)
  const liveAnalysis = analyzeResumeText(
    plainText,
    `${data.fullName || 'Resume'}.pdf`,
    profile,
    skills
  )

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
          <span className="builder-badge">✦ A4 RESUME BUILDER</span>
          <h1>Build Your Professional A4 Resume</h1>
          <p>
            Auto-filled from your SkillNova profile. Essential sections are marked <strong>Required</strong>; extra sections are <strong>Optional</strong> so you only include what adds value.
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

      {feedback && (
        <div className="builder-feedback">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')}>
            ✕
          </button>
        </div>
      )}

      {/* Template Switcher */}
      <section className="builder-templates-bar">
        <div className="templates-bar-head">
          <h2>Choose A4 Template ({RESUME_TEMPLATES.length} Professional Layouts)</h2>
          <div className="builder-export-bar">
            <button
              type="button"
              className="export-btn primary"
              onClick={() => exportResumeAsA4Pdf(data)}
            >
              ⬇ A4 PDF
            </button>
            <button
              type="button"
              className="export-btn"
              onClick={() => exportResumeAsPng(data)}
            >
              🖼 A4 Image (PNG)
            </button>
            <button
              type="button"
              className="export-btn"
              onClick={() => exportResumeAsTxt(data)}
            >
              📄 .TXT
            </button>
            <button
              type="button"
              className="export-btn secondary"
              onClick={handleSyncToAts}
            >
              ✓ Save to ATS Checker
            </button>
          </div>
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
                className="tpl-swatch"
                style={{ background: tpl.accent }}
              />
              <div>
                <strong>{tpl.name}</strong>
                <small>{tpl.tagline}</small>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Split Editor + Live A4 Preview */}
      <div className="builder-workspace">
        <div className="builder-form-col">
          {/* 1. Required: Contact */}
          <div className="builder-card">
            <div className="section-label-row">
              <h3>1. Contact Header</h3>
              <span className="tag-required">Required</span>
            </div>

            <div className="builder-grid-2">
              <div>
                <label>Full Name *</label>
                <input
                  value={data.fullName}
                  onChange={e => updateField('fullName', e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                />
              </div>
              <div>
                <label>Target Job Title *</label>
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
                <label>Location *</label>
                <input
                  value={data.location}
                  onChange={e => updateField('location', e.target.value)}
                  placeholder="e.g. Chennai, India"
                />
              </div>
            </div>
          </div>

          {/* 2. Required: Summary */}
          <div className="builder-card">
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
          <div className="builder-card">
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
          <div className="builder-card">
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
          <div className="builder-card">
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
        <div className="builder-preview-col">
          <div className="preview-sticky-header">
            <span>Live A4 Preview (210 × 297 mm)</span>
            <small>Template: {RESUME_TEMPLATES.find(t => t.id === data.template)?.name}</small>
          </div>
          <A4ResumeSheet data={data} />
        </div>
      </div>
    </div>
  )
}

export default ResumeBuilder
