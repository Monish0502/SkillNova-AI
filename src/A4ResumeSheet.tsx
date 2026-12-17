import { useEffect, useRef, useState } from 'react'
import './A4ResumeSheet.css'
import type { ResumeBuilderData } from './types'

type A4ResumeSheetProps = {
  data: ResumeBuilderData
}

function A4ResumeSheet({ data }: A4ResumeSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const [hasOverflow, setHasOverflow] = useState(false)

  useEffect(() => {
    const sheet = sheetRef.current
    if (!sheet) return

    let frame = 0
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const exceedsPage = sheet.scrollHeight > sheet.clientHeight + 12
        setHasOverflow(current => current === exceedsPage ? current : exceedsPage)
      })
    }

    measure()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    observer?.observe(sheet)
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
    }
  }, [data])

  const contactItems = [data.email, data.phone, data.location].filter(Boolean)
  const linkItems = data.enabledOptional.links
    ? [data.linkedin, data.github, data.portfolio].filter(Boolean)
    : []

  const isTech = data.template === 'tech'
  const getSkillLink = (skill: string) => data.skillEvidenceLinks?.[skill]?.trim() || ''
  const renderSkill = (skill: string) => {
    const rawLink = getSkillLink(skill)
    const href = rawLink && (/^https?:\/\//i.test(rawLink) ? rawLink : `https://${rawLink}`)
    return (
      <span className="a4-skill-pill" key={skill}>
        {skill}
        {href && <a href={href} target="_blank" rel="noreferrer" aria-label={`Open proof link for ${skill}`}> ↗</a>}
      </span>
    )
  }

  const experienceEntries = data.experiences.filter(exp =>
    exp.role.trim() || exp.company.trim() || exp.duration.trim() || exp.bullets.some(bullet => bullet.trim())
  )
  const projectEntries = data.projects.filter(project => project.title.trim())

  const renderExperienceSection = () =>
    data.enabledOptional.experience && experienceEntries.length > 0 ? (
      <section className="a4-sec">
        <h3>EXPERIENCE</h3>
        {experienceEntries.map(exp => (
          <div className="a4-entry" key={exp.id}>
            <div className="a4-entry-head">
              <strong>
                {[exp.role, exp.company].filter(Boolean).join(' · ')}
              </strong>
              <span>{exp.duration}</span>
            </div>
            <ul>
              {exp.bullets.filter(Boolean).map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    ) : null

  const renderProjectsSection = () =>
    projectEntries.length > 0 ? (
      <section className="a4-sec">
        <h3>PROJECTS</h3>
        {projectEntries.map(proj => (
          <div className="a4-entry" key={proj.id}>
            <div className="a4-entry-head">
              <strong>
                {proj.title}
                {proj.techStack && (
                  <span className="a4-stack"> | {proj.techStack}</span>
                )}
              </strong>
              <span>{proj.duration}</span>
            </div>
            <ul>
              {proj.bullets.filter(Boolean).map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    ) : null

  const hasEducation = Boolean(
    data.degree.trim() ||
      data.department.trim() ||
      data.college.trim() ||
      data.graduationYear.trim()
  )

  const renderEducationSection = () =>
    hasEducation ? (
      <section className="a4-sec">
        <h3>EDUCATION</h3>
        <div className="a4-entry-head">
          <strong>
            {[
              [data.degree, data.department].filter(Boolean).join(' in '),
              data.college,
            ]
              .filter(Boolean)
              .join(' — ')}
          </strong>
          <span>
            {[data.graduationYear, data.gpa].filter(Boolean).join(' · ')}
          </span>
        </div>
      </section>
    ) : null

  return (
    <div className="a4-preview-frame">
      <div ref={sheetRef} className={`a4-sheet tpl-${data.template}`} style={{ '--resume-accent': data.template === 'emerald' ? '#136b5b' : '#c4543e' } as React.CSSProperties}>
        <header className={`a4-header tpl-${data.template}`}>
          {data.photo && <img className="a4-profile-photo" src={data.photo} alt="Profile" />}
          <h1>{data.fullName || 'Your Name'}</h1>
          {data.targetTitle && <p className="a4-role">{data.targetTitle}</p>}
          <div className="a4-contact">
            {contactItems.join(' · ')}
            {linkItems.length > 0 && (
              <div className="a4-links">{linkItems.join(' · ')}</div>
            )}
          </div>
        </header>

        {isTech ? (
          <div className="a4-tech-grid">
            <aside className="a4-tech-sidebar">
              <section className="a4-sec">
                <h3>SKILLS</h3>
                <div className="a4-skills-wrap">
                  {data.skills.map(renderSkill)}
                </div>
              </section>

              {data.enabledOptional.certifications &&
                data.certifications.length > 0 && (
                  <section className="a4-sec">
                    <h3>CERTIFICATIONS</h3>
                    <ul>
                      {data.certifications.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </section>
                )}

              {data.enabledOptional.languages && data.languages.length > 0 && (
                <section className="a4-sec">
                  <h3>LANGUAGES</h3>
                  <p>{data.languages.join(', ')}</p>
                </section>
              )}
            </aside>

            <div className="a4-tech-main">
              {data.summary.trim() && (
                <section className="a4-sec">
                  <h3>PROFESSIONAL SUMMARY</h3>
                  <p>{data.summary}</p>
                </section>
              )}

              {renderEducationSection()}
              {renderExperienceSection()}
              {renderProjectsSection()}

              {data.enabledOptional.achievements &&
                data.achievements.length > 0 && (
                  <section className="a4-sec">
                    <h3>ACHIEVEMENTS</h3>
                    <ul>
                      {data.achievements.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </section>
                )}

              {data.enabledOptional.extracurricular &&
                data.extracurricular.length > 0 && (
                  <section className="a4-sec">
                    <h3>EXTRACURRICULAR</h3>
                    <ul>
                      {data.extracurricular.map((ex, i) => (
                        <li key={i}>{ex}</li>
                      ))}
                    </ul>
                  </section>
                )}

              {data.enabledOptional.hobbies && data.hobbies.length > 0 && (
                <section className="a4-sec">
                  <h3>INTERESTS</h3>
                  <p>{data.hobbies.join(' · ')}</p>
                </section>
              )}
            </div>
          </div>
        ) : (
          <div className="a4-single-body">
            {data.summary.trim() && (
              <section className="a4-sec">
                <h3>PROFESSIONAL SUMMARY</h3>
                <p>{data.summary}</p>
              </section>
            )}

            {renderEducationSection()}
            {renderExperienceSection()}
            {renderProjectsSection()}

            {data.skills.length > 0 && (
              <section className="a4-sec">
                <h3>TECHNICAL SKILLS</h3>
                <div className="a4-skills-wrap">
                  {data.skills.map(renderSkill)}
                </div>
              </section>
            )}

            {data.enabledOptional.certifications &&
              data.certifications.length > 0 && (
                <section className="a4-sec">
                  <h3>CERTIFICATIONS</h3>
                  <ul>
                    {data.certifications.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </section>
              )}

            {data.enabledOptional.achievements &&
              data.achievements.length > 0 && (
                <section className="a4-sec">
                  <h3>ACHIEVEMENTS</h3>
                  <ul>
                    {data.achievements.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </section>
              )}

            {data.enabledOptional.extracurricular &&
              data.extracurricular.length > 0 && (
                <section className="a4-sec">
                  <h3>EXTRACURRICULAR</h3>
                  <ul>
                    {data.extracurricular.map((ex, i) => (
                      <li key={i}>{ex}</li>
                    ))}
                  </ul>
                </section>
              )}

            {data.enabledOptional.languages && data.languages.length > 0 && (
              <section className="a4-sec">
                <h3>LANGUAGES</h3>
                <p>{data.languages.join(' · ')}</p>
              </section>
            )}

            {data.enabledOptional.hobbies && data.hobbies.length > 0 && (
              <section className="a4-sec">
                <h3>INTERESTS</h3>
                <p>{data.hobbies.join(' · ')}</p>
              </section>
            )}
          </div>
        )}
      </div>
      {hasOverflow && (
        <p className="a4-page-fit-warning" role="status">
          Some content extends beyond one A4 page. Shorten a few details or turn off optional sections before exporting.
        </p>
      )}
    </div>
  )
}

export default A4ResumeSheet
