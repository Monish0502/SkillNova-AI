import { useState } from 'react'
import './CareerGuide.css'
import { CAREERS_CATALOG } from './data/mockData'
import type { Skill, StoredResume, StudentProfileData } from './types'
import {
  computeSkillMatch,
  getRoadmapProgress,
  saveRoadmapProgress,
} from './utils/storage'

type CareerGuideProps = {
  skills: Skill[]
  profile: StudentProfileData
  resume: StoredResume | null
  onAddSkill: (skillName: string) => void
  onFindJobs: (searchTerm: string) => void
}

const ADVISOR_PROMPTS = [
  'What should I learn next?',
  'How ready am I for applications?',
  'Compare my top 2 career matches',
  'How can I improve my resume score?',
]

function CareerGuide({
  skills,
  profile,
  resume,
  onAddSkill,
  onFindJobs,
}: CareerGuideProps) {
  const [selectedCareer, setSelectedCareer] = useState('')
  const [roadmapProgress, setRoadmapProgress] = useState<Record<string, string[]>>(() =>
    getRoadmapProgress()
  )
  const [question, setQuestion] = useState('')
  const [advisorAnswer, setAdvisorAnswer] = useState<string>('')

  const recommendations = CAREERS_CATALOG.map(career => {
    const { score, matched, missing } = computeSkillMatch(career.skills, skills)
    return {
      ...career,
      matchedSkills: matched,
      missingSkills: missing,
      score,
    }
  }).sort((a, b) => b.score - a.score)

  const topCareer = recommendations[0]
  const activeCareer =
    recommendations.find(career => career.title === selectedCareer) ?? null

  const toggleRoadmapStep = (careerTitle: string, step: string) => {
    const currentSteps = roadmapProgress[careerTitle] ?? []
    const exists = currentSteps.includes(step)
    const nextSteps = exists
      ? currentSteps.filter(item => item !== step)
      : [...currentSteps, step]

    const updated = { ...roadmapProgress, [careerTitle]: nextSteps }
    setRoadmapProgress(updated)
    saveRoadmapProgress(updated)
  }

  const generateAdvisorResponse = (rawPrompt: string): string => {
    const q = rawPrompt.trim().toLowerCase()
    const targetName = profile.jobRole.trim() || topCareer?.title || 'your target role'

    if (q.includes('resume')) {
      if (!resume) {
        return `You haven't uploaded a resume yet. Upload a PDF or paste your resume text in "My Resume" to get an ATS score. Based on your ${skills.length} skills, highlighting projects using ${
          skills.slice(0, 3).map(s => s.name).join(', ') || 'your core stack'
        } will make your resume stand out.`
      }
      const topTip = resume.analysis.suggestions[0] ?? 'Keep quantifying your project impact with numbers.'
      return `Your current resume score is ${resume.analysis.score}/100 (${resume.analysis.atsCompatibility}). Detected ${resume.analysis.detectedSkills.length} skills. Priority tip: ${topTip}`
    }

    if (q.includes('compare') || q.includes('top 2')) {
      const first = recommendations[0]
      const second = recommendations[1]
      return `Your #1 match is ${first.title} (${first.score}% match, ${first.avgSalary}) and #2 is ${second.title} (${second.score}% match, ${second.avgSalary}). ${
        first.missingSkills.length > 0
          ? `To lock in ${first.title}, focus on ${first.missingSkills.slice(0, 2).join(' and ')}.`
          : `You already cover all core skills for ${first.title}!`
      }`
    }

    if (q.includes('ready') || q.includes('application') || q.includes('job')) {
      const readyScore = Math.round(
        (topCareer ? topCareer.score * 0.5 : 0) +
          (resume ? resume.analysis.score * 0.35 : 0) +
          (profile.college && profile.jobRole ? 15 : 5)
      )
      return `Your overall readiness index for ${targetName} is ${Math.min(
        100,
        readyScore
      )}%. ${
        skills.length < 4
          ? 'Add at least 4 core skills to boost your job match visibility. '
          : ''
      }${
        !resume
          ? 'Upload your resume for ATS scoring before applying. '
          : `Your resume scores ${resume.analysis.score}/100. `
      }You can start applying to matched internships in Find Jobs today!`
    }

    // Default / "What should I learn next?"
    const targetCareer =
      recommendations.find(c =>
        profile.jobRole
          ? c.title.toLowerCase().includes(profile.jobRole.toLowerCase())
          : false
      ) ?? topCareer

    if (skills.length === 0) {
      return `Start by adding your current skills in "My Skills" (e.g., HTML, CSS, JavaScript, or Python). Once added, I can calculate exact skill gaps for ${targetName}.`
    }

    if (targetCareer.missingSkills.length === 0) {
      return `Awesome work! You already have all core skills for ${targetCareer.title}. Next step: complete the roadmap projects, polish your portfolio, and apply to ${targetCareer.title} roles in Find Jobs.`
    }

    return `For ${targetCareer.title} (${targetCareer.score}% current match), your highest-impact next skills to learn are ${targetCareer.missingSkills
      .slice(0, 3)
      .join(', ')}. Click any missing skill tag in the career detail panel below to add it to your learning tracker.`
  }

  const handleAskAdvisor = (e: React.FormEvent) => {
    e.preventDefault()
    if (!question.trim()) return
    setAdvisorAnswer(generateAdvisorResponse(question))
  }

  return (
    <div className="career-guide-page">
      <div className="career-guide-heading">
        <span className="career-badge">✦ SMART CAREER ASSISTANT</span>
        <h1>AI Career Guidance</h1>
        <p>
          Discover career opportunities tailored to your skills, track learning roadmaps,
          and ask the AI advisor for next steps.
        </p>
      </div>

      <div className="career-summary">
        <div>
          <span>Your Skills</span>
          <h2>{skills.length}</h2>
        </div>

        <div>
          <span>Top Career Match</span>
          <h2>{skills.length > 0 && topCareer ? `${topCareer.title} (${topCareer.score}%)` : 'Add Skills'}</h2>
        </div>

        <div>
          <span>Career Paths</span>
          <h2>{CAREERS_CATALOG.length}</h2>
        </div>
      </div>

      {/* Interactive AI Advisor */}
      <section className="advisor-box">
        <div className="advisor-header">
          <div>
            <h3>✦ Ask SkillNova Career Advisor</h3>
            <p>Instant guidance powered by your profile, skills, and resume score.</p>
          </div>
        </div>

        <div className="advisor-prompts">
          {ADVISOR_PROMPTS.map(prompt => (
            <button
              type="button"
              key={prompt}
              className="advisor-prompt-chip"
              onClick={() => {
                setQuestion(prompt)
                setAdvisorAnswer(generateAdvisorResponse(prompt))
              }}
            >
              {prompt}
            </button>
          ))}
        </div>

        <form className="advisor-form" onSubmit={handleAskAdvisor}>
          <input
            type="text"
            placeholder="Ask about skills to learn, career fit, or resume readiness..."
            value={question}
            onChange={e => setQuestion(e.target.value)}
          />
          <button type="submit">Ask AI</button>
        </form>

        {advisorAnswer && (
          <div className="advisor-reply">
            <strong>SkillNova AI:</strong>
            <p>{advisorAnswer}</p>
          </div>
        )}
      </section>

      <section className="career-section">
        <h2>Recommended Career Paths</h2>
        <p className="section-description">
          Match scores combine required skill overlap and your proficiency level.
        </p>

        {skills.length === 0 && (
          <div className="career-notice">
            You haven&apos;t added any skills yet. Add skills in My Skills or click quick-add tags inside any career below.
          </div>
        )}

        <div className="career-cards">
          {recommendations.map(career => {
            const completedCount = (roadmapProgress[career.title] ?? []).length
            return (
              <div
                className={`career-card ${selectedCareer === career.title ? 'selected' : ''}`}
                key={career.title}
              >
                <div className="career-card-top">
                  <h3>{career.title}</h3>
                  <span>{career.score}% Match</span>
                </div>

                <p>{career.description}</p>

                <div className="career-meta-pills">
                  <span>💰 {career.avgSalary}</span>
                  <span>📈 Demand: {career.demand}</span>
                  <span>
                    ✓ {completedCount}/{career.roadmap.length} Roadmap
                  </span>
                </div>

                <div className="match-track">
                  <div className="match-fill" style={{ width: `${career.score}%` }} />
                </div>

                <p className="match-details">
                  {career.matchedSkills.length} of {career.skills.length} required skills matched
                </p>

                <div className="career-card-actions">
                  <button
                    type="button"
                    onClick={() => setSelectedCareer(career.title)}
                  >
                    {selectedCareer === career.title ? 'Viewing Roadmap' : 'Explore Roadmap →'}
                  </button>

                  <button
                    type="button"
                    className="career-jobs-btn"
                    onClick={() => onFindJobs(career.title.split(' ')[0])}
                  >
                    Matching Jobs
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {activeCareer && (
        <section className="career-details">
          <div className="career-details-heading">
            <div>
              <h2>{activeCareer.title}</h2>
              <small>
                {activeCareer.avgSalary} · Demand: {activeCareer.demand}
              </small>
            </div>
            <button type="button" onClick={() => setSelectedCareer('')}>
              ✕ Close
            </button>
          </div>

          <div className="career-detail-grid">
            <div className="career-detail-box">
              <h3>✓ Your Matching Skills</h3>

              {activeCareer.matchedSkills.length > 0 ? (
                activeCareer.matchedSkills.map(skill => (
                  <span className="career-skill-tag" key={skill}>
                    {skill}
                  </span>
                ))
              ) : (
                <p>No matching skills yet.</p>
              )}
            </div>

            <div className="career-detail-box">
              <h3>◎ Skills to Add / Learn (click to add)</h3>

              {activeCareer.missingSkills.length > 0 ? (
                activeCareer.missingSkills.map(skill => (
                  <button
                    type="button"
                    className="career-missing-tag-btn"
                    key={skill}
                    onClick={() => onAddSkill(skill)}
                  >
                    + {skill}
                  </button>
                ))
              ) : (
                <p>You already have every required skill for this role!</p>
              )}
            </div>
          </div>

          <div className="roadmap-box">
            <div className="roadmap-header-row">
              <h3>✦ Interactive Learning Roadmap</h3>
              <span>
                {(roadmapProgress[activeCareer.title] ?? []).length} of{' '}
                {activeCareer.roadmap.length} steps completed
              </span>
            </div>

            {activeCareer.roadmap.map((step, index) => {
              const isDone = (roadmapProgress[activeCareer.title] ?? []).includes(step)
              return (
                <button
                  type="button"
                  className={`roadmap-step ${isDone ? 'completed' : ''}`}
                  key={step}
                  onClick={() => toggleRoadmapStep(activeCareer.title, step)}
                >
                  <span className="roadmap-step-num">{isDone ? '✓' : index + 1}</span>
                  <p>{step}</p>
                  <small>{isDone ? 'Completed' : 'Mark done'}</small>
                </button>
              )
            })}
          </div>
        </section>
      )}

      <div className="career-footer-note">
        <strong>SkillNova AI Insight</strong>
        <p>
          Career match scores factor in your current skills and proficiency levels. Check off roadmap milestones as you build projects to track your career readiness.
        </p>
      </div>
    </div>
  )
}

export default CareerGuide
