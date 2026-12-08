import { CAREERS_CATALOG, SUGGESTED_SKILLS } from '../data/mockData'
import type { Job, ResumeAnalysis, Skill, StudentProfileData } from '../types'

const ACTION_VERBS = [
  'built',
  'developed',
  'designed',
  'implemented',
  'created',
  'led',
  'managed',
  'optimized',
  'improved',
  'automated',
  'analyzed',
  'deployed',
  'integrated',
  'collaborated',
  'engineered',
  'architected',
  'launched',
  'tested',
  'resolved',
]

const EXTRA_SKILL_KEYWORDS = [
  ...SUGGESTED_SKILLS,
  'MongoDB',
  'PostgreSQL',
  'MySQL',
  'REST API',
  'GraphQL',
  'Redux',
  'Next.js',
  'C++',
  'C#',
  'Linux',
  'Statistics',
  'Wireframing',
  'Prototyping',
  'Agile',
]

export const STRENGTH_AREAS = [
  'Frontend & UI Engineering',
  'Backend & API Development',
  'Data & Analytics',
  'Problem Solving & Automation',
  'Team Collaboration & Delivery',
] as const

export type StrengthArea = (typeof STRENGTH_AREAS)[number]

/**
 * Extracts readable text from a PDF file in the browser using stream decompression
 * when available and falling back to literal PDF text operators.
 */
export async function extractTextFromPdf(file: File): Promise<string> {
  try {
    const buffer = await file.arrayBuffer()
    const bytes = new Uint8Array(buffer)
    const latin1 = new TextDecoder('latin1').decode(bytes)

    const chunks: string[] = []

    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g
    let match: RegExpExecArray | null
    while ((match = streamRegex.exec(latin1)) !== null) {
      const streamStart = match.index + match[0].indexOf(match[1])
      const streamLength = match[1].length
      const slice = bytes.slice(streamStart, streamStart + streamLength)

      const headerContext = latin1.slice(Math.max(0, match.index - 220), match.index)
      const isFlate = /\/FlateDecode/.test(headerContext)

      if (isFlate && typeof DecompressionStream !== 'undefined') {
        try {
          const ds = new DecompressionStream('deflate')
          const writer = ds.writable.getWriter()
          void writer.write(slice)
          void writer.close()
          const decompressed = await new Response(ds.readable).arrayBuffer()
          const textContent = new TextDecoder('latin1').decode(decompressed)
          const parsed = extractPdfTextOperators(textContent)
          if (parsed) chunks.push(parsed)
          continue
        } catch {
          // Fall through to raw text parsing
        }
      }

      const rawParsed = extractPdfTextOperators(match[1])
      if (rawParsed) chunks.push(rawParsed)
    }

    const joined = chunks.join(' ').replace(/\s+/g, ' ').trim()
    if (joined.length >= 25) {
      return joined
    }

    const fallbackMatches = latin1.match(/[A-Za-z][A-Za-z0-9+.#@/-]{2,}/g) ?? []
    const filtered = fallbackMatches.filter(
      token =>
        !/^(obj|endobj|stream|endstream|xref|trailer|startxref|FlateDecode|Type|Font|Page|Pages|Catalog|Length|Filter|Subtype|BaseFont|Encoding|MediaBox|Resources|ProcSet|PDF)$/i.test(
          token
        )
    )
    return filtered.slice(0, 400).join(' ').trim()
  } catch {
    return ''
  }
}

function extractPdfTextOperators(content: string): string {
  const parts: string[] = []
  const tjMatches = content.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g) ?? []
  for (const item of tjMatches) {
    const inner = item.replace(/\)\s*Tj$/, '').slice(1)
    const cleaned = decodePdfEscapes(inner)
    if (cleaned) parts.push(cleaned)
  }

  const tjArrayMatches = content.match(/\[([\s\S]*?)\]\s*TJ/g) ?? []
  for (const arr of tjArrayMatches) {
    const innerStrings = arr.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g) ?? []
    const segment = innerStrings
      .map(str => decodePdfEscapes(str.slice(1, -1)))
      .join('')
    if (segment) parts.push(segment)
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

function decodePdfEscapes(str: string): string {
  return str
    .replace(/\\n/g, ' ')
    .replace(/\\r/g, ' ')
    .replace(/\\t/g, ' ')
    .replace(/\\([()\\])/g, '$1')
    .replace(/[^\x20-\x7E]/g, ' ')
    .trim()
}

export function analyzeResumeText(
  text: string,
  fileName: string,
  profile: StudentProfileData,
  userSkills: Skill[],
  targetJob?: Job | null
): ResumeAnalysis {
  const normalizedText = text.toLowerCase()
  const words = text.trim() ? text.trim().split(/\s+/) : []
  const wordCount = words.length

  // 1. Contact & Profile (max 20)
  let contactScore = 0
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text)
  const hasPhone = /(\+?\d[\d\s-]{7,}\d)/.test(text)
  const hasLinks = /(github|linkedin|portfolio|vercel|netlify|http)/i.test(text)
  const hasHeaderName = Boolean(profile.name.trim() && normalizedText.includes(profile.name.trim().toLowerCase())) || wordCount >= 18

  if (hasEmail) contactScore += 6
  else if (profile.email) contactScore += 2
  if (hasPhone) contactScore += 5
  else if (profile.phone) contactScore += 2
  if (hasLinks) contactScore += 5
  if (hasHeaderName) contactScore += 4

  // 2. Skills Alignment (max 25)
  const skillPool = Array.from(
    new Set([
      ...EXTRA_SKILL_KEYWORDS,
      ...(targetJob?.skills ?? []),
      ...userSkills.map(s => s.name),
    ])
  )

  const detectedSkills = skillPool.filter(skill => {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i')
    return regex.test(normalizedText)
  })

  const uniqueDetected = Array.from(new Set(detectedSkills))
  const targetRoleLower = profile.jobRole.trim().toLowerCase()
  const matchedCareer =
    CAREERS_CATALOG.find(c =>
      targetRoleLower
        ? c.title.toLowerCase().includes(targetRoleLower) ||
          targetRoleLower.includes(c.title.toLowerCase().split(' ')[0])
        : false
    ) ?? CAREERS_CATALOG[0]

  const benchmarkSkills =
    targetJob && targetJob.skills.length > 0 ? targetJob.skills : matchedCareer.skills

  const matchedBenchmarkCount = benchmarkSkills.filter(req =>
    uniqueDetected.some(d => d.toLowerCase() === req.toLowerCase())
  ).length

  const benchmarkRatio =
    benchmarkSkills.length > 0 ? matchedBenchmarkCount / benchmarkSkills.length : 0

  let skillsScore = Math.min(
    25,
    Math.round(uniqueDetected.length * 2.5 + benchmarkRatio * 12)
  )
  if (wordCount < 15 && userSkills.length > 0) {
    skillsScore = Math.min(12, userSkills.length * 2)
  }

  const missingKeywords = benchmarkSkills.filter(
    req => !uniqueDetected.some(d => d.toLowerCase() === req.toLowerCase())
  )

  // 3. Impact & Action Verbs (max 20)
  const matchedVerbs = ACTION_VERBS.filter(verb =>
    new RegExp(`\\b${verb}\\b`, 'i').test(normalizedText)
  )
  const impactScore = Math.min(20, matchedVerbs.length * 4 + (wordCount >= 80 ? 4 : 0))

  // 4. Measurable Metrics (max 15)
  const metricMatches =
    text.match(/\b\d+(%|\+|x|k|ms|s|users|projects|months|years|modules|endpoints)?\b/gi) ??
    []
  const metricsScore = Math.min(15, metricMatches.length * 3)

  // 5. Structure & Sections (max 20)
  const sections = [
    'education',
    'skills',
    'project',
    'experience',
    'summary',
    'objective',
    'internship',
    'certificate',
  ]
  const foundSections = sections.filter(sec => normalizedText.includes(sec))
  let structureScore = Math.min(20, foundSections.length * 4)
  if (wordCount >= 120 && wordCount <= 800) {
    structureScore = Math.min(20, structureScore + 4)
  } else if (wordCount > 25) {
    structureScore = Math.min(20, structureScore + 2)
  }

  const rawTotal = contactScore + skillsScore + impactScore + metricsScore + structureScore
  const score = Math.max(wordCount < 15 ? 28 : 25, Math.min(100, rawTotal))

  const atsCompatibility: ResumeAnalysis['atsCompatibility'] =
    score >= 75 ? 'Excellent' : score >= 55 ? 'Good' : 'Needs Improvement'

  const strengths: string[] = []
  if (uniqueDetected.length >= 3) {
    strengths.push(
      `Identified ${uniqueDetected.length} technical skills in your resume (${uniqueDetected
        .slice(0, 5)
        .join(', ')}).`
    )
  }
  if (matchedVerbs.length >= 2) {
    strengths.push(
      `Uses strong ATS action verbs (${matchedVerbs.slice(0, 4).join(', ')}).`
    )
  }
  if (hasEmail && hasPhone) {
    strengths.push('Email and phone contact info are clearly parseable by ATS.')
  }
  if (hasLinks) {
    strengths.push('Includes portfolio, GitHub, or LinkedIn links.')
  }
  if (foundSections.length >= 3) {
    strengths.push('Clear standard sections detected (Summary, Skills, Projects, Education).')
  }
  if (strengths.length === 0) {
    strengths.push(`File "${fileName}" uploaded and ready for ATS optimization.`)
  }

  const suggestions: string[] = []
  if (wordCount < 60) {
    suggestions.push(
      'Low readable word count detected. Use the ATS Score Booster below to add your summary, skills, and project bullets.'
    )
  }
  if (!hasEmail || !hasPhone || !hasLinks) {
    suggestions.push(
      'Include your email, phone number, and GitHub/LinkedIn link directly in your resume header.'
    )
  }
  if (matchedVerbs.length < 3) {
    suggestions.push(
      'Add action-oriented bullets starting with verbs like "Engineered", "Built", "Optimized", or "Analyzed".'
    )
  }
  if (metricMatches.length < 2) {
    suggestions.push(
      'Quantify achievements with numbers (e.g., "Improved load speed by 30%", "Built 4 modules").'
    )
  }
  if (missingKeywords.length > 0) {
    const targetLabel = targetJob ? `${targetJob.title} at ${targetJob.company}` : matchedCareer.title
    suggestions.push(
      `Add missing keywords for ${targetLabel}: ${missingKeywords.slice(0, 4).join(', ')}.`
    )
  }
  if (!foundSections.includes('project')) {
    suggestions.push('Add a dedicated "Projects" section highlighting 2–3 hands-on builds.')
  }

  return {
    score,
    atsCompatibility,
    wordCount,
    detectedSkills: uniqueDetected,
    missingKeywords,
    strengths,
    suggestions,
    breakdown: {
      contactAndProfile: contactScore,
      skillsAlignment: skillsScore,
      impactAndActionVerbs: impactScore,
      measurableMetrics: metricsScore,
      structureAndSections: structureScore,
    },
    analyzedAt: new Date().toISOString(),
  }
}

export function generateStrengthBullet(
  strength: StrengthArea,
  primarySkill: string,
  targetRole: string
): string {
  const skill = primarySkill || 'modern web technologies'
  const roleFocus = targetRole || 'software engineering'

  switch (strength) {
    case 'Frontend & UI Engineering':
      return `• Built responsive ${skill} interfaces for ${roleFocus} workflows across 5+ reusable components, improving mobile usability and reducing render latency by 30%.`
    case 'Backend & API Development':
      return `• Engineered secure REST APIs and database integrations using ${skill}, handling 1,000+ test requests with 99% reliability and 25% faster response times.`
    case 'Data & Analytics':
      return `• Analyzed multi-table datasets using ${skill} to build interactive dashboards and automated reports, uncovering 4+ actionable performance insights.`
    case 'Problem Solving & Automation':
      return `• Automated repetitive testing and data validation tasks using ${skill}, saving 5+ hours weekly and eliminating 40% of manual workflow errors.`
    case 'Team Collaboration & Delivery':
      return `• Collaborated with cross-functional peers using ${skill} and Git workflows to ship 3+ sprint milestones on schedule and resolve 15+ tracked issues.`
  }
}

export function generateTailoredSummary(
  profile: StudentProfileData,
  userSkills: Skill[],
  strength: StrengthArea,
  targetJob?: Job | null
): string {
  const degreePart = [profile.degree, profile.department].filter(Boolean).join(' in ')
  const collegePart = profile.college ? ` at ${profile.college}` : ''
  const expPart = profile.experience || 'Fresher'
  const topSkills =
    userSkills.length > 0
      ? userSkills
          .slice(0, 5)
          .map(s => s.name)
          .join(', ')
      : targetJob?.skills.slice(0, 4).join(', ') || 'HTML, CSS, JavaScript, React'
  const targetTitle = targetJob?.title || profile.jobRole || 'Software Developer'
  const companySuffix = targetJob ? ` targeting opportunities like ${targetJob.title} at ${targetJob.company}` : ''

  return `Summary: Motivated ${expPart} ${degreePart || 'computer science'} candidate${collegePart} specializing in ${strength}, ${companySuffix ? companySuffix.trim() : `focused on ${targetTitle} roles`}. Skilled in ${topSkills}, with hands-on project experience building measurable, user-focused solutions.`
}

export function insertContactHeaderIntoResume(
  currentText: string,
  profile: StudentProfileData
): string {
  const headerParts = [
    profile.name.trim() || 'Candidate Name',
    profile.email.trim() || 'candidate@email.com',
    profile.phone.trim() || '+91 98765 43210',
    profile.location.trim() || 'Remote / India',
    'github.com/your-profile | linkedin.com/in/your-profile',
  ]
  const headerBlock = `${headerParts.join(' | ')}\n\n`
  if (!currentText.trim()) {
    return `${headerBlock}Education: ${profile.degree} ${profile.department}, ${
      profile.college || 'University'
    } (${profile.graduation})`
  }
  return `${headerBlock}${currentText.trim()}`
}

export function appendSkillsToResumeText(currentText: string, skillsToAdd: string[]): string {
  if (skillsToAdd.length === 0) return currentText
  const cleaned = skillsToAdd.join(', ')
  if (/skills\s*:/i.test(currentText)) {
    return currentText.replace(/(skills\s*:[^\n]*)/i, `$1, ${cleaned}`)
  }
  const prefix = currentText.trim() ? `${currentText.trim()}\n\n` : ''
  return `${prefix}Skills: ${cleaned}`
}

export function appendBulletToResumeText(currentText: string, bullet: string): string {
  if (/projects\s*:|experience\s*:/i.test(currentText)) {
    return `${currentText.trim()}\n${bullet}`
  }
  const prefix = currentText.trim() ? `${currentText.trim()}\n\n` : ''
  return `${prefix}Projects & Experience:\n${bullet}`
}

export function insertSummaryIntoResumeText(currentText: string, summary: string): string {
  if (/summary\s*:/i.test(currentText)) {
    return currentText.replace(/summary\s*:[^\n]*/i, summary)
  }
  const suffix = currentText.trim() ? `\n\n${currentText.trim()}` : ''
  return `${summary}${suffix}`
}
