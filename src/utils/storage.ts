import { CAREERS_CATALOG, DEFAULT_JOBS } from '../data/mockData'
import type {
  AppNotification,
  AppSettings,
  Job,
  JobApplication,
  ResumeBuilderData,
  SessionUser,
  Skill,
  SkillLevel,
  StoredResume,
  StudentProfileData,
  UserAccount,
} from '../types'

export const STORAGE_KEYS = {
  USERS: 'skillnova_users',
  SESSION: 'skillnova_session',
  PROFILE: 'skillnova_profile',
  SKILLS: 'skillnova_skills',
  RESUME: 'skillnova_resume',
  APPLICATIONS: 'skillnova_applications',
  SAVED_JOBS: 'skillnova_saved_jobs',
  CUSTOM_JOBS: 'skillnova_custom_jobs',
  LIVE_JOBS_CACHE: 'skillnova_live_jobs_cache',
  ROADMAP: 'skillnova_roadmap_progress',
  RESUME_BUILDER: 'skillnova_resume_builder',
  SETTINGS: 'skillnova_settings',
} as const

export const DEFAULT_PROFILE: StudentProfileData = {
  name: '',
  email: '',
  phone: '',
  dob: '',
  location: '',
  college: '',
  degree: 'BCA',
  department: 'Computer Applications',
  graduation: '2027',
  objective: '',
  jobRole: '',
  experience: 'Fresher',
}

export const DEFAULT_SETTINGS: AppSettings = {
  emailAlerts: true,
  jobMatchAlerts: true,
  weeklyDigest: false,
}

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function getUsers(): UserAccount[] {
  return readStorage<UserAccount[]>(STORAGE_KEYS.USERS, [])
}

export function saveUsers(users: UserAccount[]): void {
  writeStorage(STORAGE_KEYS.USERS, users)
}

export function getSession(): SessionUser | null {
  return readStorage<SessionUser | null>(STORAGE_KEYS.SESSION, null)
}

export function saveSession(session: SessionUser | null): void {
  if (!session) {
    localStorage.removeItem(STORAGE_KEYS.SESSION)
    return
  }
  writeStorage(STORAGE_KEYS.SESSION, session)
}

export function getProfile(): StudentProfileData {
  const saved = readStorage<Partial<StudentProfileData>>(STORAGE_KEYS.PROFILE, {})
  return { ...DEFAULT_PROFILE, ...saved }
}

export function saveProfile(profile: StudentProfileData): void {
  writeStorage(STORAGE_KEYS.PROFILE, profile)
}

export function calculateProfileCompletion(profile: StudentProfileData): {
  percent: number
  missingFields: string[]
} {
  const checks: Array<{ label: string; filled: boolean }> = [
    { label: 'Full Name', filled: Boolean(profile.name.trim()) },
    { label: 'Email Address', filled: Boolean(profile.email.trim()) },
    { label: 'Phone Number', filled: Boolean(profile.phone.trim()) },
    { label: 'Date of Birth', filled: Boolean(profile.dob.trim()) },
    { label: 'Location', filled: Boolean(profile.location.trim()) },
    { label: 'College Name', filled: Boolean(profile.college.trim()) },
    { label: 'Degree', filled: Boolean(profile.degree.trim()) },
    { label: 'Department', filled: Boolean(profile.department.trim()) },
    { label: 'Graduation Year', filled: Boolean(profile.graduation.trim()) },
    { label: 'Preferred Job Role', filled: Boolean(profile.jobRole.trim()) },
    { label: 'Career Objective', filled: Boolean(profile.objective.trim()) },
  ]

  const filledCount = checks.filter(item => item.filled).length
  const percent = Math.round((filledCount / checks.length) * 100)
  const missingFields = checks.filter(item => !item.filled).map(item => item.label)
  return { percent, missingFields }
}

export function getSkills(): Skill[] {
  const raw = readStorage<Skill[]>(STORAGE_KEYS.SKILLS, [])
  return Array.isArray(raw) ? raw : []
}

export function saveSkills(skills: Skill[]): void {
  writeStorage(STORAGE_KEYS.SKILLS, skills)
}

export function skillLevelToPercent(level: SkillLevel | string): number {
  if (level === 'Advanced') return 90
  if (level === 'Intermediate') return 65
  return 35
}

export function getStoredResume(): StoredResume | null {
  return readStorage<StoredResume | null>(STORAGE_KEYS.RESUME, null)
}

export function saveStoredResume(resume: StoredResume | null): void {
  if (!resume) {
    localStorage.removeItem(STORAGE_KEYS.RESUME)
    return
  }
  writeStorage(STORAGE_KEYS.RESUME, resume)
}

export function getLiveJobsCache(): Job[] {
  return readStorage<Job[]>(STORAGE_KEYS.LIVE_JOBS_CACHE, [])
}

export function saveLiveJobsCache(jobs: Job[]): void {
  writeStorage(STORAGE_KEYS.LIVE_JOBS_CACHE, jobs)
}

export function getStoredResumeBuilder(): ResumeBuilderData | null {
  return readStorage<ResumeBuilderData | null>(STORAGE_KEYS.RESUME_BUILDER, null)
}

export function saveResumeBuilder(data: ResumeBuilderData): void {
  writeStorage(STORAGE_KEYS.RESUME_BUILDER, data)
}

export function buildDefaultResumeBuilderData(
  profile: StudentProfileData,
  skills: Skill[],
  storedResume?: StoredResume | null
): ResumeBuilderData {
  const skillNames = Array.from(
    new Set([
      ...skills.map(s => s.name),
      ...(storedResume?.analysis.detectedSkills ?? []),
    ])
  )

  const extractedLines = (storedResume?.extractedText ?? '')
    .split(/\n+/)
    .map(l => l.trim())
    .filter(Boolean)

  const bulletLines = extractedLines
    .filter(l => l.startsWith('•') || l.startsWith('-'))
    .map(l => l.replace(/^[•-]\s*/, '').trim())
    .filter(Boolean)

  const summaryLine = extractedLines.find(l => /^summary\s*:/i.test(l))
  const parsedSummary = summaryLine
    ? summaryLine.replace(/^summary\s*:\s*/i, '').trim()
    : profile.objective.trim()

  const defaultSummary =
    parsedSummary ||
    `Motivated ${profile.experience || 'Fresher'} ${profile.degree} ${
      profile.department
    } candidate${profile.college ? ` at ${profile.college}` : ''} targeting ${
      profile.jobRole || 'Software Developer'
    } roles.${
      skillNames.length > 0
        ? ` Proficient in ${skillNames.slice(0, 5).join(', ')}.`
        : ''
    }`

  return {
    template: 'modern',
    fullName: profile.name.trim() || 'Your Full Name',
    targetTitle: profile.jobRole.trim() || 'Software Developer',
    email: profile.email.trim() || 'you@example.com',
    phone: profile.phone.trim() || '+91 98765 43210',
    location: profile.location.trim() || 'India',
    summary: defaultSummary,
    college: profile.college.trim() || 'Your College / University',
    degree: profile.degree || 'BCA',
    department: profile.department || 'Computer Applications',
    graduationYear: profile.graduation || '2027',
    gpa: '',
    skills: skillNames.length > 0 ? skillNames : ['HTML', 'CSS', 'JavaScript', 'React'],
    projects: [
      {
        id: 1,
        title: 'SkillNova Portfolio & Career Tracker',
        techStack: skillNames.slice(0, 4).join(', ') || 'React, TypeScript, CSS',
        duration: '2026',
        bullets:
          bulletLines.length > 0
            ? bulletLines.slice(0, 3)
            : [
                'Built a responsive web application with structured components and clean state management.',
                'Implemented interactive skill tracking and automated feedback workflows improving usability by 30%.',
              ],
      },
    ],
    linkedin: '',
    github: '',
    portfolio: '',
    experiences: [],
    certifications: [],
    achievements: [],
    extracurricular: [],
    languages: ['English'],
    hobbies: [],
    enabledOptional: {
      links: false,
      experience: false,
      certifications: false,
      achievements: false,
      extracurricular: false,
      languages: false,
      hobbies: false,
    },
  }
}

export function getAllJobs(): Job[] {
  const customJobs = readStorage<Job[]>(STORAGE_KEYS.CUSTOM_JOBS, [])
  const liveJobs = getLiveJobsCache()
  return [...customJobs, ...liveJobs, ...DEFAULT_JOBS]
}

export function getCustomJobs(): Job[] {
  return readStorage<Job[]>(STORAGE_KEYS.CUSTOM_JOBS, [])
}

export function saveCustomJobs(jobs: Job[]): void {
  writeStorage(STORAGE_KEYS.CUSTOM_JOBS, jobs)
}

export function getApplications(): JobApplication[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.APPLICATIONS)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []

    // Support migrating legacy number[] format seamlessly
    return parsed
      .map((item): JobApplication | null => {
        if (typeof item === 'number') {
          return {
            jobId: item,
            appliedAt: new Date().toISOString(),
            status: 'Submitted',
          }
        }
        if (item && typeof item === 'object' && 'jobId' in item) {
          return item as JobApplication
        }
        return null
      })
      .filter((item): item is JobApplication => item !== null)
  } catch {
    return []
  }
}

export function saveApplications(apps: JobApplication[]): void {
  writeStorage(STORAGE_KEYS.APPLICATIONS, apps)
}

export function getSavedJobs(): number[] {
  return readStorage<number[]>(STORAGE_KEYS.SAVED_JOBS, [])
}

export function saveSavedJobs(jobIds: number[]): void {
  writeStorage(STORAGE_KEYS.SAVED_JOBS, jobIds)
}

export function getRoadmapProgress(): Record<string, string[]> {
  return readStorage<Record<string, string[]>>(STORAGE_KEYS.ROADMAP, {})
}

export function saveRoadmapProgress(progress: Record<string, string[]>): void {
  writeStorage(STORAGE_KEYS.ROADMAP, progress)
}

export function getSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...readStorage<Partial<AppSettings>>(STORAGE_KEYS.SETTINGS, {}) }
}

export function saveSettings(settings: AppSettings): void {
  writeStorage(STORAGE_KEYS.SETTINGS, settings)
}

export function computeSkillMatch(requiredSkills: string[], userSkills: Skill[]): {
  score: number
  matched: string[]
  missing: string[]
} {
  if (requiredSkills.length === 0) {
    return { score: 0, matched: [], missing: [] }
  }

  const normalizedMap = new Map<string, Skill>()
  for (const s of userSkills) {
    normalizedMap.set(s.name.trim().toLowerCase(), s)
  }

  const matched: string[] = []
  const missing: string[] = []
  let weightedSum = 0

  for (const req of requiredSkills) {
    const found = normalizedMap.get(req.toLowerCase())
    if (found) {
      matched.push(req)
      const weight =
        found.level === 'Advanced' ? 1 : found.level === 'Intermediate' ? 0.85 : 0.65
      weightedSum += weight
    } else {
      missing.push(req)
    }
  }

  const score = Math.round((weightedSum / requiredSkills.length) * 100)
  return { score, matched, missing }
}

export function getJobMatchesCount(userSkills: Skill[]): number {
  if (userSkills.length === 0) return 0
  return getAllJobs().filter(job => computeSkillMatch(job.skills, userSkills).score >= 25).length
}

export function getTopCareerMatch(userSkills: Skill[]): {
  title: string
  score: number
} | null {
  if (userSkills.length === 0) return null
  const scored = CAREERS_CATALOG.map(career => ({
    title: career.title,
    score: computeSkillMatch(career.skills, userSkills).score,
  })).sort((a, b) => b.score - a.score)

  return scored[0] ?? null
}

export function buildNotifications(
  profile: StudentProfileData,
  skills: Skill[],
  resume: StoredResume | null,
  applications: JobApplication[]
): AppNotification[] {
  const list: AppNotification[] = []
  const { percent, missingFields } = calculateProfileCompletion(profile)

  if (percent < 100) {
    list.push({
      id: 'profile-incomplete',
      title: `Profile ${percent}% complete`,
      detail: `Add ${missingFields.slice(0, 2).join(', ')} to improve job recommendations.`,
      type: 'warning',
      targetPage: 'profile',
    })
  } else {
    list.push({
      id: 'profile-complete',
      title: 'Profile 100% complete',
      detail: 'Your academic and career details are ready for recruiters.',
      type: 'success',
      targetPage: 'profile',
    })
  }

  if (skills.length < 3) {
    list.push({
      id: 'add-skills',
      title: 'Add more skills for AI matching',
      detail: 'Add at least 3 technical skills to unlock personalized career and job scores.',
      type: 'info',
      targetPage: 'skills',
    })
  }

  if (!resume) {
    list.push({
      id: 'upload-resume',
      title: 'Resume analysis pending',
      detail: 'Upload your PDF resume to get an instant ATS score and keyword audit.',
      type: 'info',
      targetPage: 'resume',
    })
  } else {
    list.push({
      id: 'resume-ready',
      title: `Resume Score: ${resume.analysis.score}/100`,
      detail: `${resume.analysis.atsCompatibility} ATS match · ${resume.analysis.suggestions.length} tips ready.`,
      type: 'success',
      targetPage: 'resume',
    })
  }

  if (applications.length > 0) {
    list.push({
      id: 'apps-active',
      title: `${applications.length} active application${applications.length > 1 ? 's' : ''}`,
      detail: 'Track your application status in Find Jobs.',
      type: 'info',
      targetPage: 'jobs',
    })
  }

  return list
}

// IndexedDB storage for uploaded PDF File blobs so preview & download survive navigation/reloads
const DB_NAME = 'skillnova_files_db'
const STORE_NAME = 'resumes'
const RESUME_BLOB_KEY = 'current_resume_pdf'

function openFilesDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function saveResumeBlob(file: File): Promise<void> {
  try {
    const db = await openFilesDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(file, RESUME_BLOB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    // Fallback silently if IndexedDB is unavailable
  }
}

export async function loadResumeBlob(): Promise<Blob | null> {
  try {
    const db = await openFilesDB()
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(RESUME_BLOB_KEY)
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null)
      req.onerror = () => reject(req.error)
    })
    db.close()
    return blob
  } catch {
    return null
  }
}

export async function deleteResumeBlob(): Promise<void> {
  try {
    const db = await openFilesDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(RESUME_BLOB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    // Ignore
  }
}

export function clearAllUserData(): void {
  Object.values(STORAGE_KEYS).forEach(key => {
    localStorage.removeItem(key)
  })
  void deleteResumeBlob()
}
