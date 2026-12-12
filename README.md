# SkillNova AI

**Build Your Skills. Shape Your Future.**

🌐 **Live App:** https://monish0502.github.io/SkillNova-AI/

SkillNova AI is an AI-powered career development web application for students and recruiters, built with React, TypeScript, and Vite.

## Key Features

- **Account Access**: Register and sign in with email and password. Accounts and profile data are stored in that browser.
- **100% User-Entered Profile & Data**: Users enter their own phone number, academic details, languages, skills, interested job roles, projects, and certifications (placeholders show examples only).
- **Interactive Student Dashboard**: Live KPI tracking (Profile Completion %, Skills Added, ATS Resume Score, Job Matches), skill proficiency bars, recommended opportunities, and activity notifications.
- **My Skills Tracker**: Add skills, adjust proficiency levels (`Beginner`, `Intermediate`, `Advanced`), filter skills, and quick-add popular tech skills.
- **ATS Resume Checker & Score Booster**:
  - Upload PDF resumes (persisted in IndexedDB) or paste resume text.
  - Benchmark ATS scores (0–100) against real-time job and internship opportunities.
  - Guided **ATS Score Booster** to inject missing skills, convert strengths into measurable action-verb bullets, and generate opportunity-tailored summaries.
  - Export boosted resumes in **A4** format (**PDF**, **PNG Image**, or **`.TXT`**).
- **A4 Resume Builder (`Build Resume`)**:
  - Auto-populates from your logged-in profile and skills.
  - Choose from **8 professional A4 templates** (*Classic Executive*, *Modern Indigo*, *Minimalist Clean*, *Tech Two-Column*, *Editorial Burgundy*, *Emerald Professional*, *Monochrome Studio*, *Coral Creative*).
  - Clearly distinguishes **Required** sections from toggleable **Optional** sections (Links, Experience, Certifications, Achievements, Extracurricular, Languages, Hobbies).
  - Evidence-first tools map skills to projects or work, coach impact bullets without inventing metrics, and compare existing skills with a pasted job description.
  - Recruiter 10-second scan preview, live A4 preview, real-time ATS score, and export to **PDF**, **PNG**, **TXT**, or a standalone shareable **HTML portfolio**.
- **AI Career Guide**: Weighted career matching across 8 tech/design/data career paths, interactive milestone roadmaps, salary & demand insights, and an interactive Career Advisor Q&A assistant.
- **Real-Time Internships & Jobs**: Live job & internship feed synced from **Remotive**, **Arbeitnow**, and **Jobicy** with skill-match % scoring, bookmarking, application tracking, and a Recruiter Studio for posting roles.

## Tech Stack

- React 19 + TypeScript 6
- Vite 8
- Browser `localStorage` & `IndexedDB` persistence + HTML5 Canvas A4 PNG & print-to-PDF export

## Local Development

```bash
npm install
npm run dev
```

On Windows PowerShell (if `npm` execution policy restricts `npm.ps1`):

```powershell
npm.cmd install
npm.cmd run dev
```

## Production Build & Lint

```bash
npm run build
npm run lint
```

