import { SUGGESTED_SKILLS } from '../data/mockData'
import type { Job, LiveJobsMeta } from '../types'

const SKILL_MATCH_POOL = [
  ...SUGGESTED_SKILLS,
  'MongoDB',
  'PostgreSQL',
  'MySQL',
  'REST API',
  'GraphQL',
  'Next.js',
  'Vue',
  'Angular',
  'Kubernetes',
  'C++',
  'Go',
  'Rust',
  'Linux',
  'Testing',
  'Agile',
]

function stripHtml(raw: string): string {
  return raw
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|li|div|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function classifyJobType(title: string, rawTypes: string[] = []): 'Internship' | 'Full Time' {
  const combined = `${title} ${rawTypes.join(' ')}`.toLowerCase()
  if (/\b(intern|internship|trainee|apprentice|co-op|praktikum)\b/i.test(combined)) {
    return 'Internship'
  }
  return 'Full Time'
}

function extractJobSkills(title: string, description: string, apiTags: string[] = []): string[] {
  const text = `${title} ${description}`.toLowerCase()
  const found = new Set<string>()

  for (const skill of SKILL_MATCH_POOL) {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i')
    if (regex.test(text)) {
      found.add(skill)
    }
  }

  for (const tag of apiTags) {
    const cleaned = tag.trim()
    if (cleaned && cleaned.length >= 2 && cleaned.length <= 24 && found.size < 8) {
      const alreadyHas = Array.from(found).some(
        existing => existing.toLowerCase() === cleaned.toLowerCase()
      )
      if (!alreadyHas) {
        found.add(cleaned)
      }
    }
  }

  return Array.from(found).slice(0, 6)
}

function hashId(seed: string): number {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  }
  return 100000 + Math.abs(hash)
}

type RemotiveJob = {
  id: number
  url: string
  title: string
  company_name: string
  tags?: string[]
  job_type?: string
  publication_date?: string
  candidate_required_location?: string
  salary?: string
  description?: string
}

type ArbeitnowJob = {
  slug: string
  url: string
  title: string
  company_name: string
  tags?: string[]
  job_types?: string[]
  location?: string
  remote?: boolean
  created_at?: number
  description?: string
}

type JobicyJob = {
  id: number
  url: string
  jobTitle: string
  companyName: string
  jobGeo?: string
  jobType?: string[]
  pubDate?: string
  annualSalaryMin?: string
  annualSalaryMax?: string
  salaryCurrency?: string
  jobDescription?: string
  jobExcerpt?: string
  jobIndustry?: string[]
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 9000)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    return (await response.json()) as T
  } finally {
    clearTimeout(timeout)
  }
}

export async function fetchLiveJobs(searchQuery = ''): Promise<{
  jobs: Job[]
  meta: LiveJobsMeta
}> {
  const encodedQuery = encodeURIComponent(searchQuery.trim())
  const remotiveUrl = encodedQuery
    ? `https://remotive.com/api/remote-jobs?search=${encodedQuery}&limit=20`
    : 'https://remotive.com/api/remote-jobs?category=software-dev&limit=20'
  const remotiveInternUrl = 'https://remotive.com/api/remote-jobs?search=intern&limit=15'
  const arbeitnowUrl = 'https://www.arbeitnow.com/api/job-board-api'
  const jobicyUrl = encodedQuery
    ? `https://jobicy.com/api/v2/remote-jobs?count=20&tag=${encodedQuery}`
    : 'https://jobicy.com/api/v2/remote-jobs?count=20'

  const [remotiveRes, remotiveInternRes, arbeitnowRes, jobicyRes] = await Promise.allSettled([
    fetchJsonWithTimeout<{ jobs?: RemotiveJob[] }>(remotiveUrl),
    fetchJsonWithTimeout<{ jobs?: RemotiveJob[] }>(remotiveInternUrl),
    fetchJsonWithTimeout<{ data?: ArbeitnowJob[] }>(arbeitnowUrl),
    fetchJsonWithTimeout<{ jobs?: JobicyJob[] }>(jobicyUrl),
  ])

  const collected: Job[] = []
  const sourcesActive: string[] = []
  const seenUrls = new Set<string>()

  const pushRemotive = (list: RemotiveJob[]) => {
    for (const item of list) {
      if (!item.url || seenUrls.has(item.url)) continue
      seenUrls.add(item.url)
      const cleanDesc = stripHtml(item.description || '')
      const skills = extractJobSkills(item.title, cleanDesc, item.tags || [])
      collected.push({
        id: 200000 + item.id,
        title: item.title,
        company: item.company_name,
        location: item.candidate_required_location || 'Remote',
        type: classifyJobType(item.title, item.job_type ? [item.job_type] : []),
        salary: item.salary?.trim() || 'Not disclosed',
        description:
          cleanDesc.slice(0, 650) + (cleanDesc.length > 650 ? '...' : '') ||
          'View full role details on the employer portal.',
        skills: skills.length > 0 ? skills : ['Remote', 'Tech'],
        postedAt: item.publication_date,
        externalUrl: item.url,
        source: 'Remotive',
        isLive: true,
      })
    }
  }

  if (remotiveRes.status === 'fulfilled' && Array.isArray(remotiveRes.value.jobs)) {
    pushRemotive(remotiveRes.value.jobs)
    sourcesActive.push('Remotive')
  }

  if (remotiveInternRes.status === 'fulfilled' && Array.isArray(remotiveInternRes.value.jobs)) {
    pushRemotive(remotiveInternRes.value.jobs)
    if (!sourcesActive.includes('Remotive')) sourcesActive.push('Remotive')
  }

  if (arbeitnowRes.status === 'fulfilled' && Array.isArray(arbeitnowRes.value.data)) {
    const items = arbeitnowRes.value.data
    // Prioritize internships and English/tech roles first, cap to 25
    const prioritized = [
      ...items.filter(j =>
        /\b(intern|internship|junior|developer|engineer|analyst|design|react|python)\b/i.test(
          `${j.title} ${(j.job_types || []).join(' ')}`
        )
      ),
      ...items,
    ]
    let added = 0
    for (const item of prioritized) {
      if (added >= 22) break
      if (!item.url || seenUrls.has(item.url)) continue
      seenUrls.add(item.url)
      const cleanDesc = stripHtml(item.description || '')
      const skills = extractJobSkills(item.title, cleanDesc, item.tags || [])
      collected.push({
        id: hashId(`arbeitnow-${item.slug}`),
        title: item.title,
        company: item.company_name,
        location: item.remote ? `Remote (${item.location || 'Global'})` : item.location || 'Europe / Remote',
        type: classifyJobType(item.title, item.job_types || []),
        salary: 'Competitive',
        description:
          cleanDesc.slice(0, 650) + (cleanDesc.length > 650 ? '...' : '') ||
          'Open role via Arbeitnow live board.',
        skills: skills.length > 0 ? skills : ['Software', 'Tech'],
        postedAt: item.created_at ? new Date(item.created_at * 1000).toISOString() : undefined,
        externalUrl: item.url,
        source: 'Arbeitnow',
        isLive: true,
      })
      added += 1
    }
    if (added > 0) sourcesActive.push('Arbeitnow')
  }

  if (jobicyRes.status === 'fulfilled' && Array.isArray(jobicyRes.value.jobs)) {
    let added = 0
    for (const item of jobicyRes.value.jobs) {
      if (!item.url || seenUrls.has(item.url)) continue
      seenUrls.add(item.url)
      const cleanDesc = stripHtml(item.jobDescription || item.jobExcerpt || '')
      const skills = extractJobSkills(item.jobTitle, cleanDesc, item.jobIndustry || [])
      const salary =
        item.annualSalaryMin && item.annualSalaryMax
          ? `${item.salaryCurrency || '$'}${item.annualSalaryMin}–${item.annualSalaryMax}`
          : 'Competitive'
      collected.push({
        id: 500000 + item.id,
        title: item.jobTitle,
        company: item.companyName,
        location: item.jobGeo || 'Remote',
        type: classifyJobType(item.jobTitle, item.jobType || []),
        salary,
        description:
          cleanDesc.slice(0, 650) + (cleanDesc.length > 650 ? '...' : '') ||
          'Live remote opportunity via Jobicy.',
        skills: skills.length > 0 ? skills : ['Remote', 'Digital'],
        postedAt: item.pubDate,
        externalUrl: item.url,
        source: 'Jobicy',
        isLive: true,
      })
      added += 1
    }
    if (added > 0) sourcesActive.push('Jobicy')
  }

  return {
    jobs: collected,
    meta: {
      lastSyncedAt: new Date().toISOString(),
      sourcesActive,
      totalLiveCount: collected.length,
      error:
        sourcesActive.length === 0
          ? 'Could not reach external job feeds right now. Showing curated & cached opportunities.'
          : undefined,
    },
  }
}
