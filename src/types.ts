export type UserRole = 'Student' | 'Recruiter'

export type PageRoute =
  | 'home'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'profile'
  | 'skills'
  | 'resume'
  | 'builder'
  | 'career'
  | 'jobs'
  | 'settings'

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced'

export type Skill = {
  id: number
  name: string
  level: SkillLevel
}

export type UserAccount = {
  id: string
  name: string
  email: string
  phone: string
  password: string
  role: UserRole
  createdAt: string
}

export type SessionUser = {
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
}

export type StudentProfileData = {
  name: string
  email: string
  phone: string
  dob: string
  location: string
  college: string
  degree: string
  department: string
  graduation: string
  objective: string
  jobRole: string
  experience: string
  languages: string
}

export type ResumeBreakdown = {
  contactAndProfile: number
  skillsAlignment: number
  impactAndActionVerbs: number
  measurableMetrics: number
  structureAndSections: number
}

export type ResumeAnalysis = {
  score: number
  atsCompatibility: 'Excellent' | 'Good' | 'Needs Improvement'
  wordCount: number
  detectedSkills: string[]
  missingKeywords: string[]
  strengths: string[]
  suggestions: string[]
  breakdown: ResumeBreakdown
  analyzedAt: string
}

export type StoredResume = {
  fileName: string
  fileSize: number
  uploadedAt: string
  extractedText: string
  analysis: ResumeAnalysis
}

export type CareerPath = {
  title: string
  description: string
  avgSalary: string
  demand: 'Very High' | 'High' | 'Growing'
  skills: string[]
  roadmap: string[]
}

export type Job = {
  id: number
  title: string
  company: string
  location: string
  type: 'Internship' | 'Full Time'
  salary: string
  description: string
  skills: string[]
  postedBy?: string
  postedAt?: string
  externalUrl?: string
  source?: 'Remotive' | 'Arbeitnow' | 'Jobicy' | 'SkillNova' | 'Recruiter'
  isLive?: boolean
}

export type LiveJobsMeta = {
  lastSyncedAt: string | null
  sourcesActive: string[]
  totalLiveCount: number
  error?: string
}

export type ResumeTemplateId =
  | 'classic'
  | 'modern'
  | 'minimal'
  | 'tech'
  | 'editorial'
  | 'emerald'
  | 'mono'
  | 'coral'

export type ResumeProjectItem = {
  id: number
  title: string
  techStack: string
  duration: string
  bullets: string[]
}

export type ResumeExperienceItem = {
  id: number
  role: string
  company: string
  duration: string
  bullets: string[]
}

export type OptionalResumeSections = {
  links: boolean
  experience: boolean
  certifications: boolean
  achievements: boolean
  extracurricular: boolean
  languages: boolean
  hobbies: boolean
}

export type ResumeBuilderData = {
  template: ResumeTemplateId
  photo: string
  fullName: string
  targetTitle: string
  email: string
  phone: string
  location: string
  summary: string
  college: string
  degree: string
  department: string
  graduationYear: string
  gpa: string
  skills: string[]
  skillEvidence: Record<string, string>
  skillEvidenceLinks: Record<string, string>
  projects: ResumeProjectItem[]
  linkedin: string
  github: string
  portfolio: string
  experiences: ResumeExperienceItem[]
  certifications: string[]
  achievements: string[]
  extracurricular: string[]
  languages: string[]
  hobbies: string[]
  enabledOptional: OptionalResumeSections
}

export type JobApplication = {
  jobId: number
  appliedAt: string
  status: 'Submitted' | 'Under Review' | 'Shortlisted'
  note?: string
}

export type AppSettings = {
  emailAlerts: boolean
  jobMatchAlerts: boolean
  weeklyDigest: boolean
}

export type AppNotification = {
  id: string
  title: string
  detail: string
  type: 'info' | 'success' | 'warning'
  targetPage?: PageRoute
}
