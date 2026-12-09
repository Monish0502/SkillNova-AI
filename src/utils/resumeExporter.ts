import type {
  ResumeBuilderData,
  ResumeTemplateId,
  Skill,
  StudentProfileData,
} from '../types'

export const RESUME_TEMPLATES: Array<{
  id: ResumeTemplateId
  name: string
  tagline: string
  accent: string
}> = [
  {
    id: 'classic',
    name: 'Classic Executive',
    tagline: 'ATS-first single column with crisp navy dividers',
    accent: '#1e3a8a',
  },
  {
    id: 'modern',
    name: 'Modern Indigo',
    tagline: 'Bold header banner & structured visual hierarchy',
    accent: '#4f46e5',
  },
  {
    id: 'minimal',
    name: 'Minimalist Clean',
    tagline: 'Refined editorial typography with subtle accent bar',
    accent: '#0f766e',
  },
  {
    id: 'tech',
    name: 'Tech Two-Column',
    tagline: 'Sidebar for skills & credentials, main column for projects',
    accent: '#312e81',
  },
]

export function parseResumeTextToBuilderData(
  rawText: string,
  profile: StudentProfileData,
  skills: Skill[],
  template: ResumeTemplateId = 'modern'
): ResumeBuilderData {
  const lines = rawText
    .split(/\n+/)
    .map(l => l.trim())
    .filter(Boolean)

  // Extract email & phone from text if present
  const emailMatch = rawText.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i)
  const phoneMatch = rawText.match(/\+?\d[\d\s-]{7,}\d/)
  const githubMatch = rawText.match(/github\.com\/[a-z0-9_-]+/i)
  const linkedinMatch = rawText.match(/linkedin\.com\/in\/[a-z0-9_-]+/i)

  // Summary extraction
  const summaryLine = lines.find(l => /^summary\s*:/i.test(l) || /^objective\s*:/i.test(l))
  const summary = summaryLine
    ? summaryLine.replace(/^(summary|objective)\s*:\s*/i, '').trim()
    : profile.objective.trim()

  // Skills extraction
  const skillsLine = lines.find(l => /^skills\s*:/i.test(l))
  const parsedSkills = skillsLine
    ? skillsLine
        .replace(/^skills\s*:\s*/i, '')
        .split(/[,|•]+/)
        .map(s => s.trim())
        .filter(Boolean)
    : []

  const mergedSkills = Array.from(
    new Set([...parsedSkills, ...skills.map(s => s.name)])
  )

  // Education line extraction
  const eduLine = lines.find(l => /^education\s*:/i.test(l))
  const parsedCollege = eduLine
    ? eduLine.replace(/^education\s*:\s*/i, '').trim()
    : profile.college.trim()

  // Bullets extraction
  const bullets = lines
    .filter(l => l.startsWith('•') || l.startsWith('-') || l.startsWith('*'))
    .map(l => l.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean)

  const fallbackBullets =
    bullets.length > 0
      ? bullets
      : lines
          .filter(
            l =>
              !/^(summary|objective|skills|education|projects|experience)\s*:/i.test(l) &&
              !l.includes('@') &&
              l.length > 30
          )
          .slice(0, 4)

  const parsedLanguages = profile.languages
    .split(/[,|]+/)
    .map(l => l.trim())
    .filter(Boolean)

  return {
    template,
    fullName: profile.name.trim(),
    targetTitle: profile.jobRole.trim(),
    email: emailMatch?.[0] || profile.email.trim(),
    phone: phoneMatch?.[0]?.trim() || profile.phone.trim(),
    location: profile.location.trim(),
    summary,
    college: parsedCollege,
    degree: profile.degree.trim(),
    department: profile.department.trim(),
    graduationYear: profile.graduation.trim(),
    gpa: '',
    skills: mergedSkills,
    projects:
      fallbackBullets.length > 0
        ? [
            {
              id: 1,
              title: profile.jobRole.trim()
                ? `${profile.jobRole.trim()} Highlights`
                : 'Project Highlights',
              techStack: mergedSkills.slice(0, 4).join(', '),
              duration: profile.graduation.trim(),
              bullets: fallbackBullets,
            },
          ]
        : [],
    linkedin: linkedinMatch?.[0] || '',
    github: githubMatch?.[0] || '',
    portfolio: '',
    experiences: [],
    certifications: [],
    achievements: [],
    extracurricular: [],
    languages: parsedLanguages,
    hobbies: [],
    enabledOptional: {
      links: Boolean(githubMatch || linkedinMatch),
      experience: false,
      certifications: false,
      achievements: false,
      extracurricular: false,
      languages: false,
      hobbies: false,
    },
  }
}

export function resumeDataToPlainText(data: ResumeBuilderData): string {
  const sections: string[] = []

  const contactItems = [data.email, data.phone, data.location].filter(Boolean)
  const linkItems = data.enabledOptional.links
    ? [data.linkedin, data.github, data.portfolio].filter(Boolean)
    : []

  sections.push(
    [
      data.fullName.toUpperCase(),
      data.targetTitle,
      [...contactItems, ...linkItems].join(' | '),
    ]
      .filter(Boolean)
      .join('\n')
  )

  if (data.summary.trim()) {
    sections.push(`SUMMARY\n${data.summary.trim()}`)
  }

  if (data.skills.length > 0) {
    sections.push(`SKILLS\n${data.skills.join(', ')}`)
  }

  if (data.enabledOptional.experience && data.experiences.length > 0) {
    const expText = data.experiences
      .map(exp => {
        const header = `${exp.role} — ${exp.company}${exp.duration ? ` (${exp.duration})` : ''}`
        const bs = exp.bullets.filter(Boolean).map(b => `• ${b}`).join('\n')
        return [header, bs].filter(Boolean).join('\n')
      })
      .join('\n\n')
    sections.push(`EXPERIENCE\n${expText}`)
  }

  if (data.projects.length > 0) {
    const projText = data.projects
      .map(proj => {
        const header = `${proj.title}${proj.techStack ? ` | ${proj.techStack}` : ''}${
          proj.duration ? ` (${proj.duration})` : ''
        }`
        const bs = proj.bullets.filter(Boolean).map(b => `• ${b}`).join('\n')
        return [header, bs].filter(Boolean).join('\n')
      })
      .join('\n\n')
    sections.push(`PROJECTS\n${projText}`)
  }

  if (
    data.degree.trim() ||
    data.department.trim() ||
    data.college.trim() ||
    data.graduationYear.trim()
  ) {
    const eduTitle = [
      [data.degree, data.department].filter(Boolean).join(' in '),
      data.college,
    ]
      .filter(Boolean)
      .join(' — ')
    sections.push(
      `EDUCATION\n${eduTitle}${data.graduationYear ? ` (${data.graduationYear})` : ''}${
        data.gpa ? ` · CGPA/Score: ${data.gpa}` : ''
      }`
    )
  }

  if (data.enabledOptional.certifications && data.certifications.length > 0) {
    sections.push(
      `CERTIFICATIONS\n${data.certifications.map(c => `• ${c}`).join('\n')}`
    )
  }

  if (data.enabledOptional.achievements && data.achievements.length > 0) {
    sections.push(
      `ACHIEVEMENTS\n${data.achievements.map(a => `• ${a}`).join('\n')}`
    )
  }

  if (data.enabledOptional.extracurricular && data.extracurricular.length > 0) {
    sections.push(
      `EXTRACURRICULAR\n${data.extracurricular.map(e => `• ${e}`).join('\n')}`
    )
  }

  if (data.enabledOptional.languages && data.languages.length > 0) {
    sections.push(`LANGUAGES\n${data.languages.join(', ')}`)
  }

  if (data.enabledOptional.hobbies && data.hobbies.length > 0) {
    sections.push(`INTERESTS\n${data.hobbies.join(', ')}`)
  }

  return sections.join('\n\n')
}

export function exportResumeAsTxt(data: ResumeBuilderData): void {
  const content = resumeDataToPlainText(data)
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const slug = (data.fullName || 'SkillNova-Resume')
    .trim()
    .replace(/[^a-z0-9]+/gi, '-')
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${slug}-A4-Resume.txt`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function exportResumeAsA4Pdf(data: ResumeBuilderData): void {
  const printWin = window.open('', '_blank', 'width=900,height=1100')
  if (!printWin) return

  const accentMap: Record<ResumeTemplateId, string> = {
    classic: '#1e3a8a',
    modern: '#4338ca',
    minimal: '#0f766e',
    tech: '#312e81',
  }
  const accent = accentMap[data.template]

  const contactItems = [data.email, data.phone, data.location].filter(Boolean)
  const linkItems = data.enabledOptional.links
    ? [data.linkedin, data.github, data.portfolio].filter(Boolean)
    : []

  const skillsBadges = data.skills
    .map(s => `<span class="skill-pill">${escapeHtml(s)}</span>`)
    .join('')

  const expHtml =
    data.enabledOptional.experience && data.experiences.length > 0
      ? `<section class="sec">
          <h2>EXPERIENCE</h2>
          ${data.experiences
            .map(
              exp => `<div class="entry">
                <div class="entry-head">
                  <strong>${escapeHtml(exp.role)} · ${escapeHtml(exp.company)}</strong>
                  <span>${escapeHtml(exp.duration)}</span>
                </div>
                <ul>${exp.bullets
                  .filter(Boolean)
                  .map(b => `<li>${escapeHtml(b)}</li>`)
                  .join('')}</ul>
              </div>`
            )
            .join('')}
        </section>`
      : ''

  const projHtml =
    data.projects.length > 0
      ? `<section class="sec">
          <h2>PROJECTS</h2>
          ${data.projects
            .map(
              proj => `<div class="entry">
                <div class="entry-head">
                  <strong>${escapeHtml(proj.title)}${
                    proj.techStack ? ` <em class="stack">| ${escapeHtml(proj.techStack)}</em>` : ''
                  }</strong>
                  <span>${escapeHtml(proj.duration)}</span>
                </div>
                <ul>${proj.bullets
                  .filter(Boolean)
                  .map(b => `<li>${escapeHtml(b)}</li>`)
                  .join('')}</ul>
              </div>`
            )
            .join('')}
        </section>`
      : ''

  const optionalBlocks = [
    data.enabledOptional.certifications && data.certifications.length > 0
      ? `<section class="sec"><h2>CERTIFICATIONS</h2><ul>${data.certifications
          .map(c => `<li>${escapeHtml(c)}</li>`)
          .join('')}</ul></section>`
      : '',
    data.enabledOptional.achievements && data.achievements.length > 0
      ? `<section class="sec"><h2>ACHIEVEMENTS</h2><ul>${data.achievements
          .map(a => `<li>${escapeHtml(a)}</li>`)
          .join('')}</ul></section>`
      : '',
    data.enabledOptional.extracurricular && data.extracurricular.length > 0
      ? `<section class="sec"><h2>EXTRACURRICULAR</h2><ul>${data.extracurricular
          .map(e => `<li>${escapeHtml(e)}</li>`)
          .join('')}</ul></section>`
      : '',
    data.enabledOptional.languages && data.languages.length > 0
      ? `<section class="sec"><h2>LANGUAGES</h2><p>${escapeHtml(
          data.languages.join(' · ')
        )}</p></section>`
      : '',
    data.enabledOptional.hobbies && data.hobbies.length > 0
      ? `<section class="sec"><h2>INTERESTS</h2><p>${escapeHtml(
          data.hobbies.join(' · ')
        )}</p></section>`
      : '',
  ].join('')

  const isTech = data.template === 'tech'
  const isModern = data.template === 'modern'
  const isMinimal = data.template === 'minimal'

  const headerHtml = `
    <header class="hdr ${data.template}">
      <div>
        <h1>${escapeHtml(data.fullName || 'Candidate Name')}</h1>
        <p class="role">${escapeHtml(data.targetTitle)}</p>
      </div>
      <div class="contact">
        ${contactItems.map(c => `<span>${escapeHtml(c)}</span>`).join(' · ')}
        ${
          linkItems.length > 0
            ? `<div class="links">${linkItems.map(l => escapeHtml(l)).join(' · ')}</div>`
            : ''
        }
      </div>
    </header>
  `

  const hasEducation = Boolean(
    data.degree.trim() ||
      data.department.trim() ||
      data.college.trim() ||
      data.graduationYear.trim()
  )
  const eduTitle = [
    [data.degree, data.department].filter(Boolean).join(' in '),
    data.college,
  ]
    .filter(Boolean)
    .join(' — ')
  const eduMeta = [data.graduationYear, data.gpa].filter(Boolean).join(' · ')

  const educationHtml = hasEducation
    ? `
    <section class="sec">
      <h2>EDUCATION</h2>
      <div class="entry-head">
        <strong>${escapeHtml(eduTitle)}</strong>
        <span>${escapeHtml(eduMeta)}</span>
      </div>
    </section>
  `
    : ''

  const bodyHtml = isTech
    ? `<div class="tech-grid">
        <aside class="tech-side">
          <section class="sec">
            <h2>CONTACT</h2>
            ${contactItems.map(c => `<p class="side-line">${escapeHtml(c)}</p>`).join('')}
            ${linkItems.map(l => `<p class="side-line">${escapeHtml(l)}</p>`).join('')}
          </section>
          <section class="sec">
            <h2>SKILLS</h2>
            <div class="skills-wrap">${skillsBadges}</div>
          </section>
          ${
            data.enabledOptional.certifications && data.certifications.length > 0
              ? `<section class="sec"><h2>CERTIFICATIONS</h2><ul>${data.certifications
                  .map(c => `<li>${escapeHtml(c)}</li>`)
                  .join('')}</ul></section>`
              : ''
          }
          ${
            data.enabledOptional.languages && data.languages.length > 0
              ? `<section class="sec"><h2>LANGUAGES</h2><p>${escapeHtml(
                  data.languages.join(', ')
                )}</p></section>`
              : ''
          }
        </aside>
        <div class="tech-main">
          ${
            data.summary.trim()
              ? `<section class="sec"><h2>PROFESSIONAL SUMMARY</h2><p>${escapeHtml(
                  data.summary
                )}</p></section>`
              : ''
          }
          ${expHtml}
          ${projHtml}
          ${educationHtml}
          ${
            data.enabledOptional.achievements && data.achievements.length > 0
              ? `<section class="sec"><h2>ACHIEVEMENTS</h2><ul>${data.achievements
                  .map(a => `<li>${escapeHtml(a)}</li>`)
                  .join('')}</ul></section>`
              : ''
          }
          ${
            data.enabledOptional.extracurricular && data.extracurricular.length > 0
              ? `<section class="sec"><h2>EXTRACURRICULAR</h2><ul>${data.extracurricular
                  .map(e => `<li>${escapeHtml(e)}</li>`)
                  .join('')}</ul></section>`
              : ''
          }
          ${
            data.enabledOptional.hobbies && data.hobbies.length > 0
              ? `<section class="sec"><h2>INTERESTS</h2><p>${escapeHtml(
                  data.hobbies.join(' · ')
                )}</p></section>`
              : ''
          }
        </div>
      </div>`
    : `<div class="single-body">
        ${
          data.summary.trim()
            ? `<section class="sec"><h2>PROFESSIONAL SUMMARY</h2><p>${escapeHtml(
                data.summary
              )}</p></section>`
            : ''
        }
        <section class="sec">
          <h2>TECHNICAL SKILLS</h2>
          <div class="skills-wrap">${skillsBadges}</div>
        </section>
        ${expHtml}
        ${projHtml}
        ${educationHtml}
        ${optionalBlocks}
      </div>`

  printWin.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(data.fullName || 'Resume')} - A4 Resume</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #e5e7eb; color: #111827; display: flex; justify-content: center; }
    .a4-page { width: 210mm; min-height: 297mm; background: #ffffff; padding: ${isModern || isTech ? '0' : '15mm 16mm'}; }
    .hdr { margin-bottom: 14px; }
    .hdr.classic { border-bottom: 2px solid ${accent}; padding-bottom: 10px; }
    .hdr.modern { background: ${accent}; color: #ffffff; padding: 14mm 16mm 11mm; margin-bottom: 0; }
    .hdr.modern .role { color: #e0e7ff; }
    .hdr.modern .contact { color: #e0e7ff; }
    .hdr.minimal { border-left: 4px solid ${accent}; padding-left: 12px; padding-bottom: 6px; }
    .hdr.tech { background: ${accent}; color: #ffffff; padding: 12mm 15mm 10mm; margin-bottom: 0; }
    .hdr.tech .role, .hdr.tech .contact { color: #e0e7ff; }
    h1 { font-size: 24px; letter-spacing: 0.4px; margin-bottom: 3px; }
    .role { font-size: 13px; font-weight: 600; color: ${accent}; margin-bottom: 6px; }
    .contact { font-size: 11px; color: #4b5563; line-height: 1.5; }
    .links { margin-top: 2px; }
    .single-body { padding: ${isModern ? '10mm 16mm 14mm' : isMinimal ? '4px 0 0' : '4px 0 0'}; }
    .tech-grid { display: grid; grid-template-columns: 32% 68%; min-height: 252mm; }
    .tech-side { background: #f3f4f6; padding: 10mm 8mm; border-right: 1px solid #e5e7eb; }
    .tech-main { padding: 10mm 13mm; }
    .side-line { font-size: 10.5px; color: #374151; margin-bottom: 5px; word-break: break-word; }
    .sec { margin-bottom: 14px; }
    .sec h2 { font-size: 11.5px; letter-spacing: 1px; color: ${accent}; border-bottom: 1px solid #d1d5db; padding-bottom: 3px; margin-bottom: 8px; }
    .sec p { font-size: 11.5px; line-height: 1.55; color: #1f2937; }
    .skills-wrap { display: flex; flex-wrap: wrap; gap: 5px; }
    .skill-pill { background: #eef2ff; color: #1e1b4b; border: 1px solid #c7d2fe; padding: 3px 8px; border-radius: 4px; font-size: 10.5px; font-weight: 600; }
    .entry { margin-bottom: 10px; }
    .entry-head { display: flex; justify-content: space-between; gap: 10px; font-size: 11.5px; margin-bottom: 4px; }
    .entry-head span { color: #4b5563; font-size: 10.5px; white-space: nowrap; }
    .stack { font-style: normal; font-weight: 500; color: #4b5563; }
    ul { padding-left: 16px; }
    li { font-size: 11.2px; line-height: 1.5; color: #1f2937; margin-bottom: 3px; }
    @media print { body { background: #ffffff; } .a4-page { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="a4-page">
    ${headerHtml}
    ${bodyHtml}
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
</body>
</html>`)
  printWin.document.close()
}

/**
 * Renders the A4 resume at 1240 x 1754 px (150 DPI exact A4 ratio) onto an HTML5 canvas
 * and downloads it as a crisp PNG image.
 */
export function exportResumeAsPng(data: ResumeBuilderData): void {
  const W = 1240
  const H = 1754
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const accentMap: Record<ResumeTemplateId, string> = {
    classic: '#1e3a8a',
    modern: '#4338ca',
    minimal: '#0f766e',
    tech: '#312e81',
  }
  const accent = accentMap[data.template]

  // White A4 background
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  const wrapLines = (text: string, maxWidth: number, font: string): string[] => {
    ctx.font = font
    const words = text.split(/\s+/)
    const lines: string[] = []
    let current = ''
    for (const word of words) {
      const test = current ? `${current} ${word}` : word
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current)
        current = word
      } else {
        current = test
      }
    }
    if (current) lines.push(current)
    return lines
  }

  let y = 76
  const marginX = 76
  const contentW = W - marginX * 2

  if (data.template === 'modern' || data.template === 'tech') {
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, W, 220)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 46px "Segoe UI", Arial, sans-serif'
    ctx.fillText(data.fullName || 'Candidate Name', marginX, 92)
    ctx.fillStyle = '#e0e7ff'
    ctx.font = '600 24px "Segoe UI", Arial, sans-serif'
    ctx.fillText(data.targetTitle, marginX, 132)

    const contactLine = [data.email, data.phone, data.location].filter(Boolean).join('  ·  ')
    ctx.font = '19px "Segoe UI", Arial, sans-serif'
    ctx.fillText(contactLine, marginX, 174)

    if (data.enabledOptional.links) {
      const linksLine = [data.linkedin, data.github, data.portfolio].filter(Boolean).join('  ·  ')
      if (linksLine) ctx.fillText(linksLine, marginX, 200)
    }
    y = 265
  } else {
    if (data.template === 'minimal') {
      ctx.fillStyle = accent
      ctx.fillRect(marginX, 62, 8, 128)
    }
    const textStart = data.template === 'minimal' ? marginX + 26 : marginX
    ctx.fillStyle = '#111827'
    ctx.font = 'bold 44px "Segoe UI", Arial, sans-serif'
    ctx.fillText(data.fullName || 'Candidate Name', textStart, 102)
    ctx.fillStyle = accent
    ctx.font = '600 23px "Segoe UI", Arial, sans-serif'
    ctx.fillText(data.targetTitle, textStart, 140)
    ctx.fillStyle = '#4b5563'
    ctx.font = '19px "Segoe UI", Arial, sans-serif'
    const contactLine = [data.email, data.phone, data.location].filter(Boolean).join('  ·  ')
    ctx.fillText(contactLine, textStart, 174)

    if (data.enabledOptional.links) {
      const linksLine = [data.linkedin, data.github, data.portfolio].filter(Boolean).join('  ·  ')
      if (linksLine) ctx.fillText(linksLine, textStart, 202)
    }
    if (data.template === 'classic') {
      ctx.fillStyle = accent
      ctx.fillRect(marginX, 220, contentW, 4)
    }
    y = 265
  }

  const drawSectionHeader = (title: string, x: number, width: number) => {
    if (y > H - 100) return
    ctx.fillStyle = accent
    ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif'
    ctx.fillText(title, x, y)
    y += 10
    ctx.fillStyle = '#d1d5db'
    ctx.fillRect(x, y, width, 2)
    y += 28
  }

  const drawParagraph = (text: string, x: number, width: number, font = '20px "Segoe UI", Arial, sans-serif') => {
    ctx.fillStyle = '#1f2937'
    const lines = wrapLines(text, width, font)
    ctx.font = font
    for (const line of lines) {
      if (y > H - 60) break
      ctx.fillText(line, x, y)
      y += 29
    }
    y += 14
  }

  const drawBullets = (bullets: string[], x: number, width: number) => {
    ctx.fillStyle = '#1f2937'
    const font = '19px "Segoe UI", Arial, sans-serif'
    for (const b of bullets.filter(Boolean)) {
      const lines = wrapLines(`• ${b}`, width, font)
      ctx.font = font
      for (const line of lines) {
        if (y > H - 60) break
        ctx.fillText(line, x, y)
        y += 27
      }
    }
    y += 10
  }

  if (data.template === 'tech') {
    const sideW = 340
    const mainX = marginX + sideW + 38
    const mainW = W - mainX - marginX

    ctx.fillStyle = '#f3f4f6'
    ctx.fillRect(0, 220, marginX + sideW + 14, H - 220)

    let sy = 265
    const drawSideHeader = (t: string) => {
      ctx.fillStyle = accent
      ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif'
      ctx.fillText(t, marginX, sy)
      sy += 10
      ctx.fillStyle = '#d1d5db'
      ctx.fillRect(marginX, sy, sideW - 12, 2)
      sy += 28
    }

    drawSideHeader('SKILLS')
    ctx.fillStyle = '#1f2937'
    for (const sk of data.skills) {
      if (sy > H - 90) break
      ctx.font = '600 18px "Segoe UI", Arial, sans-serif'
      ctx.fillText(`• ${sk}`, marginX, sy)
      sy += 27
    }
    sy += 20

    if (data.enabledOptional.certifications && data.certifications.length > 0) {
      drawSideHeader('CERTIFICATIONS')
      for (const c of data.certifications) {
        const ls = wrapLines(`• ${c}`, sideW - 12, '18px "Segoe UI", Arial, sans-serif')
        ctx.fillStyle = '#1f2937'
        ctx.font = '18px "Segoe UI", Arial, sans-serif'
        for (const l of ls) {
          ctx.fillText(l, marginX, sy)
          sy += 25
        }
      }
      sy += 16
    }

    if (data.enabledOptional.languages && data.languages.length > 0) {
      drawSideHeader('LANGUAGES')
      ctx.fillStyle = '#1f2937'
      ctx.font = '18px "Segoe UI", Arial, sans-serif'
      ctx.fillText(data.languages.join(', '), marginX, sy)
    }

    // Main column
    if (data.summary.trim()) {
      drawSectionHeader('PROFESSIONAL SUMMARY', mainX, mainW)
      drawParagraph(data.summary.trim(), mainX, mainW)
    }

    if (data.enabledOptional.experience && data.experiences.length > 0) {
      drawSectionHeader('EXPERIENCE', mainX, mainW)
      for (const exp of data.experiences) {
        ctx.fillStyle = '#111827'
        ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif'
        ctx.fillText(`${exp.role} · ${exp.company}`, mainX, y)
        y += 28
        drawBullets(exp.bullets, mainX + 8, mainW - 8)
      }
    }

    if (data.projects.length > 0) {
      drawSectionHeader('PROJECTS', mainX, mainW)
      for (const p of data.projects) {
        ctx.fillStyle = '#111827'
        ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif'
        ctx.fillText(
          `${p.title}${p.techStack ? ` | ${p.techStack}` : ''}`,
          mainX,
          y
        )
        y += 28
        drawBullets(p.bullets, mainX + 8, mainW - 8)
      }
    }

    if (
      data.degree.trim() ||
      data.department.trim() ||
      data.college.trim() ||
      data.graduationYear.trim()
    ) {
      const eduText = [
        [data.degree, data.department].filter(Boolean).join(' in '),
        data.college,
      ]
        .filter(Boolean)
        .join(' — ')
      drawSectionHeader('EDUCATION', mainX, mainW)
      drawParagraph(
        `${eduText}${data.graduationYear ? ` (${data.graduationYear})` : ''}${
          data.gpa ? ` · ${data.gpa}` : ''
        }`,
        mainX,
        mainW
      )
    }
  } else {
    if (data.summary.trim()) {
      drawSectionHeader('PROFESSIONAL SUMMARY', marginX, contentW)
      drawParagraph(data.summary.trim(), marginX, contentW)
    }

    if (data.skills.length > 0) {
      drawSectionHeader('TECHNICAL SKILLS', marginX, contentW)
      drawParagraph(data.skills.join('  ·  '), marginX, contentW, '600 19px "Segoe UI", Arial, sans-serif')
    }

    if (data.enabledOptional.experience && data.experiences.length > 0) {
      drawSectionHeader('EXPERIENCE', marginX, contentW)
      for (const exp of data.experiences) {
        ctx.fillStyle = '#111827'
        ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif'
        ctx.fillText(
          `${exp.role} — ${exp.company}${exp.duration ? ` (${exp.duration})` : ''}`,
          marginX,
          y
        )
        y += 29
        drawBullets(exp.bullets, marginX + 10, contentW - 10)
      }
    }

    if (data.projects.length > 0) {
      drawSectionHeader('PROJECTS', marginX, contentW)
      for (const proj of data.projects) {
        ctx.fillStyle = '#111827'
        ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif'
        ctx.fillText(
          `${proj.title}${proj.techStack ? ` | ${proj.techStack}` : ''}${
            proj.duration ? ` (${proj.duration})` : ''
          }`,
          marginX,
          y
        )
        y += 29
        drawBullets(proj.bullets, marginX + 10, contentW - 10)
      }
    }

    if (
      data.degree.trim() ||
      data.department.trim() ||
      data.college.trim() ||
      data.graduationYear.trim()
    ) {
      const eduText = [
        [data.degree, data.department].filter(Boolean).join(' in '),
        data.college,
      ]
        .filter(Boolean)
        .join(' — ')
      drawSectionHeader('EDUCATION', marginX, contentW)
      drawParagraph(
        `${eduText}${data.graduationYear ? ` (${data.graduationYear})` : ''}${
          data.gpa ? ` · CGPA/Score: ${data.gpa}` : ''
        }`,
        marginX,
        contentW
      )
    }

    if (data.enabledOptional.certifications && data.certifications.length > 0) {
      drawSectionHeader('CERTIFICATIONS', marginX, contentW)
      drawBullets(data.certifications, marginX + 10, contentW - 10)
    }

    if (data.enabledOptional.achievements && data.achievements.length > 0) {
      drawSectionHeader('ACHIEVEMENTS', marginX, contentW)
      drawBullets(data.achievements, marginX + 10, contentW - 10)
    }

    if (data.enabledOptional.extracurricular && data.extracurricular.length > 0) {
      drawSectionHeader('EXTRACURRICULAR', marginX, contentW)
      drawBullets(data.extracurricular, marginX + 10, contentW - 10)
    }

    if (data.enabledOptional.languages && data.languages.length > 0) {
      drawSectionHeader('LANGUAGES', marginX, contentW)
      drawParagraph(data.languages.join(' · '), marginX, contentW)
    }

    if (data.enabledOptional.hobbies && data.hobbies.length > 0) {
      drawSectionHeader('INTERESTS', marginX, contentW)
      drawParagraph(data.hobbies.join(' · '), marginX, contentW)
    }
  }

  const slug = (data.fullName || 'SkillNova-Resume')
    .trim()
    .replace(/[^a-z0-9]+/gi, '-')
  const dataUrl = canvas.toDataURL('image/png')
  const anchor = document.createElement('a')
  anchor.href = dataUrl
  anchor.download = `${slug}-A4-Resume.png`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}
