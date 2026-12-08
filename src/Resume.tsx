import { useEffect, useState } from 'react'
import A4ResumeSheet from './A4ResumeSheet'
import './Resume.css'
import type {
  Job,
  ResumeBuilderData,
  ResumeTemplateId,
  Skill,
  StoredResume,
  StudentProfileData,
} from './types'
import {
  STRENGTH_AREAS,
  type StrengthArea,
  analyzeResumeText,
  appendBulletToResumeText,
  appendSkillsToResumeText,
  extractTextFromPdf,
  generateStrengthBullet,
  generateTailoredSummary,
  insertContactHeaderIntoResume,
  insertSummaryIntoResumeText,
} from './utils/resumeAnalyzer'
import {
  RESUME_TEMPLATES,
  exportResumeAsA4Pdf,
  exportResumeAsPng,
  exportResumeAsTxt,
  parseResumeTextToBuilderData,
} from './utils/resumeExporter'
import { deleteResumeBlob, loadResumeBlob, saveResumeBlob } from './utils/storage'

type ResumeProps = {
  resume: StoredResume | null
  profile: StudentProfileData
  skills: Skill[]
  jobs: Job[]
  onUpdateResume: (resume: StoredResume | null) => void
  onAddDetectedSkills: (skillNames: string[]) => number
  onOpenInBuilder: (data: ResumeBuilderData) => void
}

function Resume({
  resume,
  profile,
  skills,
  jobs,
  onUpdateResume,
  onAddDetectedSkills,
  onOpenInBuilder,
}: ResumeProps) {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [hasStoredPdf, setHasStoredPdf] = useState(false)
  const [editableText, setEditableText] = useState(resume?.extractedText ?? '')
  const [previewTemplate, setPreviewTemplate] = useState<ResumeTemplateId>('modern')

  // Opportunity benchmarking & ATS Booster state
  const [targetJobId, setTargetJobId] = useState<string>(jobs[0] ? String(jobs[0].id) : '')
  const [selectedStrength, setSelectedStrength] = useState<StrengthArea>(STRENGTH_AREAS[0])
  const [selectedBoosterSkill, setSelectedBoosterSkill] = useState<string>(
    skills[0]?.name || jobs[0]?.skills[0] || 'React'
  )

  useEffect(() => {
    let active = true
    void loadResumeBlob().then(blob => {
      if (active) setHasStoredPdf(Boolean(blob))
    })
    return () => {
      active = false
    }
  }, [resume?.fileName])

  const targetJob = jobs.find(j => String(j.id) === targetJobId) ?? null

  const runAndSaveAnalysis = (
    nextText: string,
    fileName = resume?.fileName ?? 'SkillNova_Tailored_Resume.pdf',
    fileSize = resume?.fileSize ?? Math.max(1024, nextText.length),
    feedbackMsg?: string
  ) => {
    const analysis = analyzeResumeText(nextText, fileName, profile, skills, targetJob)
    const updated: StoredResume = {
      fileName,
      fileSize,
      uploadedAt: resume?.uploadedAt ?? new Date().toISOString(),
      extractedText: nextText,
      analysis,
    }
    setEditableText(nextText)
    onUpdateResume(updated)
    if (feedbackMsg) setMessage(feedbackMsg)
  }

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    setMessage('')
    setError('')

    if (!file) return

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF file only.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be below 5 MB.')
      return
    }

    setIsAnalyzing(true)
    try {
      await saveResumeBlob(file)
      setHasStoredPdf(true)
      const extracted = await extractTextFromPdf(file)
      runAndSaveAnalysis(
        extracted,
        file.name,
        file.size,
        `"${file.name}" uploaded and scored! Check your ATS breakdown below.`
      )
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleReanalyzeText = () => {
    setError('')
    setMessage('')
    const text = editableText.trim()
    if (!text) {
      setError('Please paste or build your resume text before checking ATS score.')
      return
    }

    runAndSaveAnalysis(
      text,
      resume?.fileName ?? 'Resume_Draft.pdf',
      resume?.fileSize ?? text.length,
      'ATS score recalculated against your updated resume and target opportunity!'
    )
  }

  const handleTargetJobChange = (nextJobId: string) => {
    setTargetJobId(nextJobId)
    const chosenJob = jobs.find(j => String(j.id) === nextJobId) ?? null
    if (editableText.trim()) {
      const analysis = analyzeResumeText(
        editableText,
        resume?.fileName ?? 'Resume_Draft.pdf',
        profile,
        skills,
        chosenJob
      )
      onUpdateResume({
        fileName: resume?.fileName ?? 'Resume_Draft.pdf',
        fileSize: resume?.fileSize ?? editableText.length,
        uploadedAt: resume?.uploadedAt ?? new Date().toISOString(),
        extractedText: editableText,
        analysis,
      })
      setMessage(
        chosenJob
          ? `ATS score benchmarked against "${chosenJob.title}" at ${chosenJob.company}.`
          : 'ATS score updated.'
      )
    }
  }

  const handleDelete = async () => {
    await deleteResumeBlob()
    setHasStoredPdf(false)
    onUpdateResume(null)
    setEditableText('')
    setMessage('Resume removed.')
    setError('')
  }

  const handlePreview = async () => {
    const blob = await loadResumeBlob()
    if (!blob) {
      setError('Original PDF binary is not available for preview. Re-upload the PDF if needed.')
      return
    }
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank', 'noopener,noreferrer')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  const handleDownloadOriginal = async () => {
    const blob = await loadResumeBlob()
    if (!blob || !resume) {
      setError('Original PDF binary is not available for download.')
      return
    }
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = resume.fileName
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const handleSyncSkills = () => {
    if (!resume) return
    const addedCount = onAddDetectedSkills(resume.analysis.detectedSkills)
    if (addedCount > 0) {
      setMessage(`Synced ${addedCount} new skill${addedCount > 1 ? 's' : ''} to My Skills!`)
    } else {
      setMessage('All detected skills are already in your My Skills list.')
    }
  }

  const newDetectedSkills =
    resume?.analysis.detectedSkills.filter(
      det => !skills.some(s => s.name.toLowerCase() === det.toLowerCase())
    ) ?? []

  // Skills the user has in My Skills or in Target Job that aren't in the resume text yet
  const skillsInUserProfileMissingFromResume = skills
    .map(s => s.name)
    .filter(name => !editableText.toLowerCase().includes(name.toLowerCase()))

  const opportunityMissingSkills =
    targetJob?.skills.filter(
      req => !editableText.toLowerCase().includes(req.toLowerCase())
    ) ?? []

  const previewBullet = generateStrengthBullet(
    selectedStrength,
    selectedBoosterSkill,
    targetJob?.title || profile.jobRole || 'Software Developer'
  )

  const previewSummary = generateTailoredSummary(
    profile,
    skills,
    selectedStrength,
    targetJob
  )

  const a4FormattedBoosted = parseResumeTextToBuilderData(
    editableText,
    profile,
    skills,
    previewTemplate
  )

  const isLowAts = Boolean(resume && resume.analysis.score < 75)

  return (
    <div className="resume-page">
      <div className="resume-heading">
        <h1>Resume ATS Checker &amp; Score Booster</h1>
        <p>
          Check your ATS score against real-time opportunities. If your score is low, boost it immediately using your skills, strengths, and target jobs.
        </p>
      </div>

      {/* Upload + Target Opportunity Benchmark */}
      <div className="resume-top-grid">
        <div className="resume-upload-card">
          <div className="upload-icon">📄</div>

          <h2>{resume ? 'Replace Resume PDF' : 'Upload Your Resume PDF'}</h2>

          <p>PDF format up to 5 MB — extracts text &amp; calculates instant ATS score.</p>

          <label className="upload-button">
            {isAnalyzing ? 'Checking ATS Score...' : 'Choose PDF File'}
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleUpload}
              disabled={isAnalyzing}
              hidden
            />
          </label>
        </div>

        <div className="benchmark-card">
          <span className="benchmark-badge">OPPORTUNITY BENCHMARK</span>
          <h2>Target Job / Internship</h2>
          <p>
            Select any real-time or curated opportunity to benchmark your ATS keyword match against it.
          </p>

          <select
            aria-label="Target opportunity for ATS benchmark"
            value={targetJobId}
            onChange={e => handleTargetJobChange(e.target.value)}
          >
            {jobs.map(job => (
              <option key={job.id} value={String(job.id)}>
                {job.title} — {job.company} ({job.type})
              </option>
            ))}
          </select>

          {targetJob && (
            <div className="benchmark-skills">
              <small>Target Skills:</small>
              <div className="keyword-tags">
                {targetJob.skills.map(skill => {
                  const covered = editableText.toLowerCase().includes(skill.toLowerCase())
                  return (
                    <span
                      key={skill}
                      className={covered ? 'tag-detected' : 'tag-missing'}
                    >
                      {covered ? `✓ ${skill}` : `+ ${skill}`}
                    </span>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {message && <p className="upload-message-banner">{message}</p>}
      {error && <p className="upload-error-banner">{error}</p>}

      {resume && (
        <div className="uploaded-resume-card">
          <div className="resume-file-icon">📑</div>

          <div className="resume-file-info">
            <h3>{resume.fileName}</h3>
            <p>
              {(resume.fileSize / 1024).toFixed(1)} KB · Analyzed{' '}
              {new Date(resume.analysis.analyzedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>

          <div className="resume-actions">
            {hasStoredPdf && (
              <>
                <button type="button" onClick={handlePreview}>
                  Preview PDF
                </button>
                <button type="button" onClick={handleDownloadOriginal}>
                  Download PDF
                </button>
              </>
            )}

            <button type="button" className="remove-button" onClick={handleDelete}>
              Remove
            </button>
          </div>
        </div>
      )}

      {resume && (
        <div className="resume-analysis-card">
          <div className="analysis-header-row">
            <div>
              <h2>✦ ATS Score Report</h2>
              <p>
                ATS Status:{' '}
                <strong className={isLowAts ? 'ats-label-low' : 'ats-label'}>
                  {resume.analysis.atsCompatibility}
                </strong>{' '}
                · {resume.analysis.wordCount} words scanned
                {targetJob ? ` · Compared with ${targetJob.title}` : ''}
              </p>
            </div>

            <div className={`score-badge ${isLowAts ? 'low' : 'high'}`}>
              <span>{resume.analysis.score}</span>
              <small>/ 100</small>
            </div>
          </div>

          {isLowAts && (
            <div className="low-ats-alert">
              <div>
                <strong>Your ATS score ({resume.analysis.score}/100) is below the 75+ shortlist threshold.</strong>
                <p>
                  Use the interactive <strong>ATS Score Booster</strong> below to inject your skills, strength-based impact bullets, and target opportunity keywords right into your resume!
                </p>
              </div>
            </div>
          )}

          <div className="breakdown-grid">
            <div className="breakdown-item">
              <div className="breakdown-label">
                <span>Contact &amp; Profile</span>
                <strong>{resume.analysis.breakdown.contactAndProfile} / 20</strong>
              </div>
              <div className="breakdown-track">
                <div
                  style={{
                    width: `${(resume.analysis.breakdown.contactAndProfile / 20) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <span>Skills &amp; Opportunity Match</span>
                <strong>{resume.analysis.breakdown.skillsAlignment} / 25</strong>
              </div>
              <div className="breakdown-track">
                <div
                  style={{
                    width: `${(resume.analysis.breakdown.skillsAlignment / 25) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <span>Action Verbs &amp; Impact</span>
                <strong>{resume.analysis.breakdown.impactAndActionVerbs} / 20</strong>
              </div>
              <div className="breakdown-track">
                <div
                  style={{
                    width: `${(resume.analysis.breakdown.impactAndActionVerbs / 20) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <span>Measurable Metrics</span>
                <strong>{resume.analysis.breakdown.measurableMetrics} / 15</strong>
              </div>
              <div className="breakdown-track">
                <div
                  style={{
                    width: `${(resume.analysis.breakdown.measurableMetrics / 15) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <span>Structure &amp; Sections</span>
                <strong>{resume.analysis.breakdown.structureAndSections} / 20</strong>
              </div>
              <div className="breakdown-track">
                <div
                  style={{
                    width: `${(resume.analysis.breakdown.structureAndSections / 20) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="analysis-columns">
            <div className="analysis-box">
              <h3>✓ Strengths</h3>
              <ul>
                {resume.analysis.strengths.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="analysis-box">
              <h3>◎ How to Raise Your Score</h3>
              <ul>
                {resume.analysis.suggestions.length > 0 ? (
                  resume.analysis.suggestions.map(item => <li key={item}>{item}</li>)
                ) : (
                  <li>Excellent! Your resume meets all core ATS benchmarks.</li>
                )}
              </ul>
            </div>
          </div>

          <div className="analysis-keywords-row">
            <div className="analysis-box">
              <div className="box-title-row">
                <h3>Detected Skills ({resume.analysis.detectedSkills.length})</h3>
                {newDetectedSkills.length > 0 && (
                  <button
                    type="button"
                    className="sync-skills-btn"
                    onClick={handleSyncSkills}
                  >
                    + Sync {newDetectedSkills.length} to My Skills
                  </button>
                )}
              </div>
              <div className="keyword-tags">
                {resume.analysis.detectedSkills.length > 0 ? (
                  resume.analysis.detectedSkills.map(skill => (
                    <span className="tag-detected" key={skill}>
                      {skill}
                    </span>
                  ))
                ) : (
                  <p>No standard technical keywords detected yet.</p>
                )}
              </div>
            </div>

            <div className="analysis-box">
              <h3>Missing Opportunity Keywords</h3>
              <div className="keyword-tags">
                {resume.analysis.missingKeywords.length > 0 ? (
                  resume.analysis.missingKeywords.map(skill => (
                    <span className="tag-missing" key={skill}>
                      + {skill}
                    </span>
                  ))
                ) : (
                  <p>All target opportunity keywords are covered!</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive ATS Score Booster */}
      <section className="ats-booster-card">
        <div className="booster-heading">
          <div>
            <span className="benchmark-badge">✦ ATS SCORE BOOSTER</span>
            <h2>Increase Your ATS Score Using Skills, Strengths &amp; Opportunities</h2>
            <p>
              Apply guided improvements below — each change updates your resume draft and recalculates your ATS score live.
            </p>
          </div>
        </div>

        <div className="booster-steps-grid">
          {/* Step 1: Skills & Contact */}
          <div className="booster-panel">
            <h3>1. Add Missing Skills &amp; Header</h3>
            <p>
              Insert skills from your profile or target opportunity that are missing from your resume text.
            </p>

            <div className="booster-action-group">
              <button
                type="button"
                className="booster-btn"
                onClick={() => {
                  const next = insertContactHeaderIntoResume(editableText, profile)
                  runAndSaveAnalysis(
                    next,
                    undefined,
                    undefined,
                    'Added contact & education header to boost Contact & Structure score!'
                  )
                }}
              >
                + Insert Contact &amp; Education Header
              </button>

              {skillsInUserProfileMissingFromResume.length > 0 && (
                <button
                  type="button"
                  className="booster-btn primary"
                  onClick={() => {
                    const next = appendSkillsToResumeText(
                      editableText,
                      skillsInUserProfileMissingFromResume
                    )
                    runAndSaveAnalysis(
                      next,
                      undefined,
                      undefined,
                      `Inserted ${skillsInUserProfileMissingFromResume.length} profile skills into resume!`
                    )
                  }}
                >
                  + Insert My Skills ({skillsInUserProfileMissingFromResume.join(', ')})
                </button>
              )}

              {opportunityMissingSkills.length > 0 && (
                <div className="booster-chip-row">
                  <small>Click opportunity skills you know to add:</small>
                  <div className="keyword-tags">
                    {opportunityMissingSkills.map(skill => (
                      <button
                        type="button"
                        key={skill}
                        className="booster-skill-chip"
                        onClick={() => {
                          const next = appendSkillsToResumeText(editableText, [skill])
                          runAndSaveAnalysis(
                            next,
                            undefined,
                            undefined,
                            `Added "${skill}" from ${targetJob?.title || 'target opportunity'}!`
                          )
                        }}
                      >
                        + {skill}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Strengths -> Impact Bullets */}
          <div className="booster-panel">
            <h3>2. Turn Strengths into Measurable Bullets</h3>
            <p>
              Select your core strength and a skill to generate an ATS-friendly impact bullet with action verbs &amp; metrics.
            </p>

            <div className="booster-selects">
              <select
                aria-label="Select strength area"
                value={selectedStrength}
                onChange={e => setSelectedStrength(e.target.value as StrengthArea)}
              >
                {STRENGTH_AREAS.map(area => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>

              <input
                type="text"
                aria-label="Primary skill for bullet"
                placeholder="Skill (e.g. React, Python)"
                value={selectedBoosterSkill}
                onChange={e => setSelectedBoosterSkill(e.target.value)}
              />
            </div>

            <div className="booster-preview-box">{previewBullet}</div>

            <button
              type="button"
              className="booster-btn primary"
              onClick={() => {
                const next = appendBulletToResumeText(editableText, previewBullet)
                runAndSaveAnalysis(
                  next,
                  undefined,
                  undefined,
                  'Added strength-based achievement bullet to your resume!'
                )
              }}
            >
              + Add Strength Bullet to Resume
            </button>
          </div>
        </div>

        {/* Step 3: Opportunity-Tailored Summary */}
        <div className="booster-panel full-span">
          <h3>3. Tailor Summary for Selected Opportunity</h3>
          <p>
            Automatically combines your {profile.degree || 'academic'} background, verified skills, strength in{' '}
            <strong>{selectedStrength}</strong>, and target role ({targetJob?.title || profile.jobRole || 'Software Developer'}).
          </p>

          <div className="booster-preview-box">{previewSummary}</div>

          <button
            type="button"
            className="booster-btn primary"
            onClick={() => {
              const next = insertSummaryIntoResumeText(editableText, previewSummary)
              runAndSaveAnalysis(
                next,
                undefined,
                undefined,
                'Applied opportunity-tailored summary and recalculated ATS score!'
              )
            }}
          >
            + Apply Tailored Summary to Resume
          </button>
        </div>
      </section>

      {/* Editable Resume Draft + Export */}
      <div className="resume-text-card">
        <div className="resume-text-header">
          <div>
            <h2>Resume Draft &amp; Live ATS Checker</h2>
            <p>
              Paste your resume text or edit the boosted draft below, then click Check ATS Score or export your formatted A4 resume below.
            </p>
          </div>
        </div>

        <textarea
          rows={8}
          value={editableText}
          onChange={e => setEditableText(e.target.value)}
          placeholder="Paste your resume content here (or upload a PDF above) to check its ATS score..."
        />

        <div className="resume-text-actions">
          <button type="button" onClick={handleReanalyzeText}>
            Check ATS Score
          </button>
        </div>
      </div>

      {/* Professional A4 Formatted Output for Boosted Resume */}
      {editableText.trim() && (
        <section className="a4-boosted-output-card">
          <div className="a4-boosted-header">
            <div>
              <span className="benchmark-badge">A4 PROFESSIONAL OUTPUT</span>
              <h2>Formatted A4 Resume Preview &amp; Download</h2>
              <p>
                Your boosted resume rendered in standard A4 proportions — download as PDF, PNG Image, or TXT, or customize optional sections in the Resume Builder.
              </p>
            </div>

            <div className="a4-boosted-controls">
              <select
                aria-label="Choose A4 resume template"
                value={previewTemplate}
                onChange={e =>
                  setPreviewTemplate(e.target.value as ResumeTemplateId)
                }
              >
                {RESUME_TEMPLATES.map(tpl => (
                  <option key={tpl.id} value={tpl.id}>
                    Template: {tpl.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="a4-export-btn primary"
                onClick={() => exportResumeAsA4Pdf(a4FormattedBoosted)}
              >
                ⬇ Download A4 PDF
              </button>
              <button
                type="button"
                className="a4-export-btn"
                onClick={() => exportResumeAsPng(a4FormattedBoosted)}
              >
                🖼 Download A4 Image (PNG)
              </button>
              <button
                type="button"
                className="a4-export-btn"
                onClick={() => exportResumeAsTxt(a4FormattedBoosted)}
              >
                📄 Download .TXT
              </button>
              <button
                type="button"
                className="a4-export-btn builder-link"
                onClick={() => onOpenInBuilder(a4FormattedBoosted)}
              >
                ✎ Customize in Resume Builder →
              </button>
            </div>
          </div>

          <A4ResumeSheet data={a4FormattedBoosted} />
        </section>
      )}
    </div>
  )
}

export default Resume
