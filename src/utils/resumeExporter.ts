import { createElement } from 'react'
import A4ResumeSheet from '../A4ResumeSheet'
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
    name: 'ATS Classic',
    tagline: 'Traditional one-column layout with recruiter-friendly sections',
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
  { id: 'editorial', name: 'Editorial Burgundy', tagline: 'Refined serif header with a confident accent rule', accent: '#753b48' },
  { id: 'emerald', name: 'Emerald Professional', tagline: 'Calm green banner with clear, recruiter-friendly sections', accent: '#136b5b' },
  { id: 'mono', name: 'Monochrome Studio', tagline: 'Crisp grayscale typography with a minimal rule system', accent: '#343a40' },
  { id: 'coral', name: 'Coral Creative', tagline: 'Warm modern header for design and product portfolios', accent: '#c4543e' },
]

export function parseResumeTextToBuilderData(
  rawText: string,
  profile: StudentProfileData,
  skills: Skill[],
  template: ResumeTemplateId = 'classic'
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
    photo: '',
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
    skillEvidence: {},
    skillEvidenceLinks: {},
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

  const proofLinks = data.skills
    .filter(skill => data.skillEvidenceLinks?.[skill]?.trim())
    .map(skill => `${skill}: ${data.skillEvidenceLinks[skill].trim()}`)
  if (proofLinks.length > 0) sections.push(`SKILL PROOF LINKS\n${proofLinks.join('\n')}`)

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

async function getRenderedResumeSheet(data: ResumeBuilderData): Promise<HTMLElement | null> {
  const matches = Array.from(document.querySelectorAll<HTMLElement>('.a4-sheet'))
    .filter(sheet => sheet.classList.contains(`tpl-${data.template}`))
  if (matches.length > 0) return matches[matches.length - 1]

  // Keep exports on the same React resume component even when its live preview is not mounted.
  const { renderToStaticMarkup } = await import('react-dom/server')
  const staticPreview = document.createElement('div')
  staticPreview.innerHTML = renderToStaticMarkup(createElement(A4ResumeSheet, { data }))
  return staticPreview.querySelector<HTMLElement>(`.a4-sheet.tpl-${data.template}`)
}

function collectDocumentCss(): string {
  const rules: string[] = []
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      rules.push(Array.from(sheet.cssRules).map(rule => rule.cssText).join('\n'))
    } catch {
      // Cross-origin stylesheets cannot be read; resume layout styles are bundled locally.
    }
  }
  return rules.join('\n')
}

function printResumeInCurrentTab(): void {
  const printStyles = document.createElement('style')
  printStyles.id = 'skillnova-resume-print-styles'
  printStyles.textContent = `
    @page { size: A4; margin: 0; }
    *, *::before, *::after { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    @media print {
      html, body, #root, .dashboard, .dashboard-main { width: 210mm !important; min-width: 210mm !important; margin: 0 !important; padding: 0 !important; background: #fff !important; overflow: visible !important; }
      body * { visibility: hidden !important; }
      .sidebar, .dashboard-header, .builder-top-bar, .studio-progress-panel, .evidence-studio, .builder-templates-bar, .builder-form-col, .preview-sticky-header, .recruiter-scan-card, .builder-download-section { display: none !important; }
      .builder-page, .builder-workspace, .builder-preview-col { display: block !important; width: 210mm !important; min-width: 210mm !important; max-width: none !important; margin: 0 !important; padding: 0 !important; position: static !important; overflow: visible !important; }
      .a4-preview-frame, .a4-preview-frame * { visibility: visible !important; }
      .a4-preview-frame { position: absolute !important; top: 0 !important; left: 0 !important; width: 210mm !important; min-height: 297mm !important; margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; background: #fff !important; overflow: visible !important; }
      .a4-sheet { width: 210mm !important; max-width: none !important; min-height: 297mm !important; height: auto !important; aspect-ratio: 210 / 297 !important; margin: 0 !important; border-radius: 0 !important; box-shadow: none !important; overflow: visible !important; }
    }
  `
  document.head.appendChild(printStyles)
  const cleanup = () => printStyles.remove()
  window.addEventListener('afterprint', cleanup, { once: true })
  window.print()
  window.setTimeout(cleanup, 1500)
}

function buildPreviewSvg(sheet: HTMLElement): string {
  const clone = sheet.cloneNode(true) as HTMLElement
  clone.style.width = '680px'
  clone.style.maxWidth = 'none'
  clone.style.height = '960px'
  clone.style.minHeight = '960px'
  clone.style.aspectRatio = 'auto'
  clone.style.borderRadius = '0'
  clone.style.boxShadow = 'none'
  const styles = collectDocumentCss().replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const body = `<div xmlns="http://www.w3.org/1999/xhtml"><style>${styles}</style><div class="a4-preview-frame" style="width:680px;height:960px;padding:0;border:0;border-radius:0;background:#fff;overflow:hidden">${clone.outerHTML}</div></div>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="1754" viewBox="0 0 680 960"><foreignObject width="680" height="960">${body}</foreignObject></svg>`
}

function downloadCanvasPng(canvas: HTMLCanvasElement, fullName: string): void {
  const slug = (fullName || 'SkillNova-Resume').trim().replace(/[^a-z0-9]+/gi, '-')
  const anchor = document.createElement('a')
  anchor.href = canvas.toDataURL('image/png')
  anchor.download = `${slug}-A4-Resume.png`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}

export function exportResumeAsPortfolio(data: ResumeBuilderData): void {
  const escape = escapeHtml
  const contacts = [data.email, data.phone, data.location].filter(Boolean)
  const proofFor = (skill: string) => {
    const source = data.skillEvidence?.[skill]
    if (!source) return ''
    const [kind, id] = source.split(':')
    return kind === 'project'
      ? data.projects.find(item => String(item.id) === id)?.title || ''
      : data.experiences.find(item => String(item.id) === id)?.role || ''
  }
  const proofLinkFor = (skill: string) => {
    const raw = data.skillEvidenceLinks?.[skill]?.trim() || ''
    if (!raw) return ''
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  }
  const projects = data.projects.filter(item => item.title || item.bullets.some(Boolean)).map(item =>
    `<article><h3>${escape(item.title || 'Project')}${item.duration ? ` <small>${escape(item.duration)}</small>` : ''}</h3>${item.techStack ? `<p class="meta">${escape(item.techStack)}</p>` : ''}<ul>${item.bullets.filter(Boolean).map(b => `<li>${escape(b)}</li>`).join('')}</ul></article>`
  ).join('')
  const experiences = data.enabledOptional.experience ? data.experiences.filter(item => item.role || item.company).map(item =>
    `<article><h3>${escape(item.role)} · ${escape(item.company)} <small>${escape(item.duration)}</small></h3><ul>${item.bullets.filter(Boolean).map(b => `<li>${escape(b)}</li>`).join('')}</ul></article>`
  ).join('') : ''
  const links = data.enabledOptional.links ? [data.linkedin, data.github, data.portfolio].filter(Boolean) : []
  const portfolioLinks = links.map(link => {
    const href = /^https?:\/\//i.test(link) ? link : `https://${link}`
    return `<a href="${escape(href)}" rel="noreferrer">${escape(link)}</a>`
  }).join('')
  const listSection = (title: string, items: string[]) => items.length
    ? `<section><h2>${escape(title)}</h2><ul>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul></section>`
    : ''
  const additionalSections = [
    data.enabledOptional.certifications ? listSection('Certifications', data.certifications) : '',
    data.enabledOptional.achievements ? listSection('Achievements', data.achievements) : '',
    data.enabledOptional.extracurricular ? listSection('Community & Leadership', data.extracurricular) : '',
    data.enabledOptional.languages ? listSection('Languages', data.languages) : '',
  ].join('')
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(data.fullName || 'Professional Portfolio')}</title><style>body{margin:0;background:#f3f5f8;color:#172033;font:16px/1.6 Arial,sans-serif}.wrap{max-width:860px;margin:40px auto;padding:0 20px}.hero,section{background:#fff;border:1px solid #e1e6ee;border-radius:18px;padding:28px;margin-bottom:18px}.hero{display:flex;align-items:center;gap:24px;border-top:5px solid #4338ca}.hero img{width:110px;height:110px;object-fit:cover;border-radius:50%}h1{margin:0;font-size:34px}h2{font-size:15px;letter-spacing:1px;text-transform:uppercase;color:#4338ca;border-bottom:1px solid #dce2eb;padding-bottom:8px}h3{margin:18px 0 2px}small,.meta,.contact{color:#637087}.skills{display:flex;gap:9px;flex-wrap:wrap}.skill{background:#eef2ff;padding:7px 11px;border-radius:8px;font-size:14px}.skill small{display:block}.skill a{display:block;color:#4338ca;font-size:12px}.links a{margin-right:14px;color:#4338ca}li{margin:5px 0}@media(max-width:560px){.hero{align-items:flex-start;flex-direction:column}.wrap{margin:18px auto}.hero,section{padding:20px}}</style></head><body><main class="wrap"><header class="hero">${data.photo ? `<img src="${escape(data.photo)}" alt="Profile photo">` : ''}<div><h1>${escape(data.fullName || 'Your Name')}</h1><p><strong>${escape(data.targetTitle)}</strong></p><p class="contact">${contacts.map(escape).join(' · ')}</p><nav class="links">${portfolioLinks}</nav></div></header>${data.summary ? `<section><h2>Profile</h2><p>${escape(data.summary)}</p></section>` : ''}${data.skills.length ? `<section><h2>Skills</h2><div class="skills">${data.skills.map(skill => `<span class="skill">${escape(skill)}${proofFor(skill) ? `<small>Evidence: ${escape(proofFor(skill))}</small>` : ''}${proofLinkFor(skill) ? `<a href="${escape(proofLinkFor(skill))}" rel="noreferrer">Open proof ↗</a>` : ''}</span>`).join('')}</div></section>` : ''}${projects ? `<section><h2>Selected Projects</h2>${projects}</section>` : ''}${experiences ? `<section><h2>Experience</h2>${experiences}</section>` : ''}${data.degree || data.college ? `<section><h2>Education</h2><p><strong>${escape([data.degree, data.department].filter(Boolean).join(' · '))}</strong><br>${escape(data.college)} ${escape(data.graduationYear)} ${data.gpa ? `· ${escape(data.gpa)}` : ''}</p></section>` : ''}${additionalSections}</main></body></html>`
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${(data.fullName || 'SkillNova-Portfolio').trim().replace(/[^a-z0-9]+/gi, '-')}-Portfolio.html`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export async function exportResumeAsA4Pdf(data: ResumeBuilderData): Promise<void> {
  const printWin = window.open('', '_blank', 'width=900,height=1100')
  if (!printWin) {
    printResumeInCurrentTab()
    return
  }

  await document.fonts.ready
  const renderedSheet = await getRenderedResumeSheet(data)
  if (renderedSheet) {
    const styles = collectDocumentCss()
    printWin.document.open()
    printWin.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(data.fullName || 'Resume')} - A4 Resume</title><style>${styles}
      @page { size: A4; margin: 0; }
      *, *::before, *::after { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      html, body { margin: 0 !important; padding: 0 !important; width: 210mm; min-height: 297mm; background: #fff !important; }
      .a4-preview-frame { width: 210mm !important; min-height: 297mm !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; background: #fff !important; overflow: visible !important; }
      .a4-sheet { width: 210mm !important; max-width: none !important; min-height: 297mm !important; height: auto !important; aspect-ratio: 210 / 297 !important; margin: 0 !important; border-radius: 0 !important; box-shadow: none !important; overflow: visible !important; break-after: avoid-page !important; }
      @media print { html, body { width: 210mm; min-height: 297mm; } }
    </style></head><body>${renderedSheet.outerHTML}<script>window.onload=function(){Promise.all(Array.from(document.images).map(image=>image.decode().catch(()=>{}))).then(function(){return document.fonts?document.fonts.ready:Promise.resolve()}).then(function(){setTimeout(function(){window.focus();window.print()},250)})}</script></body></html>`)
    printWin.document.close()
    return
  }

  const accentMap: Record<ResumeTemplateId, string> = {
    classic: '#1e3a8a',
    modern: '#4338ca',
    minimal: '#0f766e',
    tech: '#312e81',
    editorial: '#753b48',
    emerald: '#136b5b',
    mono: '#343a40',
    coral: '#c4543e',
  }
  const accent = accentMap[data.template]

  const contactItems = [data.email, data.phone, data.location].filter(Boolean)
  const linkItems = data.enabledOptional.links
    ? [data.linkedin, data.github, data.portfolio].filter(Boolean)
    : []

  const skillsBadges = data.skills
    .map(s => {
      const raw = data.skillEvidenceLinks?.[s]?.trim() || ''
      const href = raw ? (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`) : ''
      return `<span class="skill-pill">${escapeHtml(s)}${href ? ` <a href="${escapeHtml(href)}" target="_blank" rel="noreferrer">↗</a>` : ''}</span>`
    })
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
  const isModern = data.template === 'modern' || data.template === 'emerald' || data.template === 'coral'
  const isMinimal = data.template === 'minimal'

  const headerHtml = `
    <header class="hdr ${data.template}">
      <div class="hdr-main">
        <h1>${escapeHtml(data.fullName || 'Candidate Name')}</h1>
        <p class="role">${escapeHtml(data.targetTitle)}</p>
        <div class="contact">
          ${contactItems.map(c => `<span>${escapeHtml(c)}</span>`).join(' · ')}
          ${linkItems.length > 0 ? `<div class="links">${linkItems.map(l => escapeHtml(l)).join(' · ')}</div>` : ''}
        </div>
      </div>
      ${data.photo ? `<img class="profile-photo" src="${escapeHtml(data.photo)}" alt="Profile photo" />` : ''}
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
    .hdr { margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; gap: 14px; }
    .hdr-main { min-width: 0; flex: 1; }
    .profile-photo { width: 24mm; height: 24mm; object-fit: cover; border-radius: 50%; border: 2px solid #ffffff; flex: 0 0 auto; }
    .hdr.classic { border-bottom: 2px solid ${accent}; padding-bottom: 10px; }
    .hdr.modern, .hdr.emerald, .hdr.coral { background: ${accent}; color: #ffffff; padding: 14mm 16mm 11mm; margin-bottom: 0; }
    .hdr.modern .role, .hdr.emerald .role, .hdr.coral .role { color: #ffffff; }
    .hdr.modern .contact, .hdr.emerald .contact, .hdr.coral .contact { color: #f4f4f5; }
    .hdr.minimal { border-left: 4px solid ${accent}; padding-left: 12px; padding-bottom: 6px; }
    .hdr.editorial { border-left: 5px solid ${accent}; padding: 3mm 0 3mm 5mm; }
    .hdr.editorial h1 { font-family: Georgia, serif; font-size: 27px; }
    .hdr.mono { border-bottom: 1px solid ${accent}; padding-bottom: 4mm; }
    .hdr.mono h1 { font-family: 'Courier New', monospace; letter-spacing: 1px; text-transform: uppercase; }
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
    .skill-pill a { color: inherit; text-decoration: none; }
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
export async function exportResumeAsPng(data: ResumeBuilderData): Promise<void> {
  const renderedSheet = await getRenderedResumeSheet(data)
  if (renderedSheet) {
    const svg = buildPreviewSvg(renderedSheet)
    const svgUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
    const image = new Image()
    let settled = false
    const fallbackTimer = window.setTimeout(() => {
      if (settled) return
      settled = true
      URL.revokeObjectURL(svgUrl)
      exportResumeAsPngFromCanvas(data)
    }, 5000)
    image.onload = () => {
      if (settled) return
      settled = true
      window.clearTimeout(fallbackTimer)
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 1240
        canvas.height = 1754
        const context = canvas.getContext('2d')
        if (!context) {
          URL.revokeObjectURL(svgUrl)
          exportResumeAsPngFromCanvas(data)
          return
        }
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        URL.revokeObjectURL(svgUrl)
        downloadCanvasPng(canvas, data.fullName)
      } catch {
        URL.revokeObjectURL(svgUrl)
        exportResumeAsPngFromCanvas(data)
      }
    }
    image.onerror = () => {
      if (settled) return
      settled = true
      window.clearTimeout(fallbackTimer)
      URL.revokeObjectURL(svgUrl)
      exportResumeAsPngFromCanvas(data)
    }
    image.src = svgUrl
    return
  }
  exportResumeAsPngFromCanvas(data)
}

function exportResumeAsPngFromCanvas(data: ResumeBuilderData): void {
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
    editorial: '#753b48',
    emerald: '#136b5b',
    mono: '#343a40',
    coral: '#c4543e',
  }
  const accent = accentMap[data.template]
  const projectEntries = data.projects.filter(project => project.title.trim())
  const experienceEntries = data.experiences.filter(exp =>
    exp.role.trim() || exp.company.trim() || exp.duration.trim() || exp.bullets.some(bullet => bullet.trim())
  )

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

  const bannerTemplate = ['modern', 'tech', 'emerald', 'coral'].includes(data.template)
  if (bannerTemplate) {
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
    if (data.template === 'minimal' || data.template === 'editorial') {
      ctx.fillStyle = accent
      ctx.fillRect(marginX, 62, data.template === 'minimal' ? 8 : 5, 128)
    }
    const textStart = data.template === 'minimal' || data.template === 'editorial' ? marginX + 26 : marginX
    ctx.fillStyle = '#111827'
    ctx.font = 'bold 44px "Segoe UI", Arial, sans-serif'
    ctx.fillText(data.fullName || 'Candidate Name', textStart, 102, contentW - (data.photo ? 142 : 0))
    ctx.fillStyle = accent
    ctx.font = '600 23px "Segoe UI", Arial, sans-serif'
    ctx.fillText(data.targetTitle, textStart, 140, contentW - (data.photo ? 142 : 0))
    ctx.fillStyle = '#4b5563'
    ctx.font = '19px "Segoe UI", Arial, sans-serif'
    const contactLine = [data.email, data.phone, data.location].filter(Boolean).join('  ·  ')
    ctx.fillText(contactLine, textStart, 174)

    if (data.enabledOptional.links) {
      const linksLine = [data.linkedin, data.github, data.portfolio].filter(Boolean).join('  ·  ')
      if (linksLine) ctx.fillText(linksLine, textStart, 202)
    }
    if (data.template === 'classic' || data.template === 'mono') {
      ctx.fillStyle = accent
      ctx.fillRect(marginX, 220, contentW, data.template === 'mono' ? 2 : 4)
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

    if (data.enabledOptional.experience && experienceEntries.length > 0) {
      drawSectionHeader('EXPERIENCE', mainX, mainW)
      for (const exp of experienceEntries) {
        ctx.fillStyle = '#111827'
        ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif'
        ctx.fillText(`${exp.role} · ${exp.company}`, mainX, y)
        y += 28
        drawBullets(exp.bullets, mainX + 8, mainW - 8)
      }
    }

    if (projectEntries.length > 0) {
      drawSectionHeader('PROJECTS', mainX, mainW)
      for (const p of projectEntries) {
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

    if (
      data.degree.trim() || data.department.trim() || data.college.trim() || data.graduationYear.trim()
    ) {
      const eduText = [
        [data.degree, data.department].filter(Boolean).join(' in '),
        data.college,
      ].filter(Boolean).join(' — ')
      drawSectionHeader('EDUCATION', marginX, contentW)
      ctx.fillStyle = '#111827'
      ctx.font = 'bold 19px "Segoe UI", Arial, sans-serif'
      ctx.fillText(eduText, marginX, y, contentW - 190)
      const educationMeta = [data.graduationYear, data.gpa].filter(Boolean).join(' · ')
      if (educationMeta) {
        ctx.font = '18px "Segoe UI", Arial, sans-serif'
        ctx.fillStyle = '#4b5563'
        ctx.textAlign = 'right'
        ctx.fillText(educationMeta, W - marginX, y)
        ctx.textAlign = 'left'
      }
      y += 36
    }

    if (data.enabledOptional.experience && experienceEntries.length > 0) {
      drawSectionHeader('EXPERIENCE', marginX, contentW)
      for (const exp of experienceEntries) {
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

    if (projectEntries.length > 0) {
      drawSectionHeader('PROJECTS', marginX, contentW)
      for (const proj of projectEntries) {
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

    if (data.skills.length > 0) {
      drawSectionHeader('TECHNICAL SKILLS', marginX, contentW)
      drawParagraph(data.skills.join('  ·  '), marginX, contentW, '600 19px "Segoe UI", Arial, sans-serif')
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

  const downloadPng = () => downloadCanvasPng(canvas, data.fullName)

  if (data.photo) {
    const photo = new Image()
    photo.onload = () => {
      if (data.template === 'classic') {
        const x = W - marginX - 108
        const yPhoto = 48
        ctx.drawImage(photo, x, yPhoto, 96, 108)
        ctx.strokeStyle = '#d1d5db'
        ctx.lineWidth = 2
        ctx.strokeRect(x, yPhoto, 96, 108)
      } else {
        const x = W - marginX - 150
        const yPhoto = bannerTemplate ? 35 : 55
        ctx.save()
        ctx.beginPath()
        ctx.arc(x + 70, yPhoto + 70, 70, 0, Math.PI * 2)
        ctx.clip()
        ctx.drawImage(photo, x, yPhoto, 140, 140)
        ctx.restore()
        ctx.strokeStyle = bannerTemplate ? '#ffffff' : accent
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.arc(x + 70, yPhoto + 70, 70, 0, Math.PI * 2)
        ctx.stroke()
      }
      downloadPng()
    }
    photo.onerror = downloadPng
    photo.src = data.photo
    return
  }
  downloadPng()
}
