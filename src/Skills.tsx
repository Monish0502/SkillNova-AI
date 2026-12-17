import { useState } from 'react'
import { SUGGESTED_SKILLS } from './data/mockData'
import './Skills.css'
import type { Skill, SkillLevel } from './types'
import { skillLevelToPercent } from './utils/storage'

type SkillsProps = {
  skills: Skill[]
  onUpdateSkills: (skills: Skill[]) => void
}

let skillCounter = 0
function nextSkillId(): number {
  skillCounter += 1
  return Date.now() + skillCounter
}

function Skills({ skills, onUpdateSkills }: SkillsProps) {
  const [skillName, setSkillName] = useState('')
  const [level, setLevel] = useState<SkillLevel>('Intermediate')
  const [filter, setFilter] = useState('')
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  const addSkillByName = (rawName: string, chosenLevel: SkillLevel = level) => {
    const trimmed = rawName.trim()
    setError('')
    setFeedback('')

    if (!trimmed) {
      setError('Please enter a skill name.')
      return false
    }

    const exists = skills.some(s => s.name.toLowerCase() === trimmed.toLowerCase())
    if (exists) {
      setError(`"${trimmed}" is already in your skill list.`)
      return false
    }

    const newSkill: Skill = {
      id: nextSkillId(),
      name: trimmed,
      level: chosenLevel,
    }

    onUpdateSkills([...skills, newSkill])
    setFeedback(`Added "${trimmed}" (${chosenLevel}).`)
    return true
  }

  const submitSkill = () => {
    if (addSkillByName(skillName, level)) {
      setSkillName('')
      setLevel('Intermediate')
    }
  }

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    submitSkill()
  }

  const updateSkillLevel = (id: number, nextLevel: SkillLevel) => {
    const updated = skills.map(skill =>
      skill.id === id ? { ...skill, level: nextLevel } : skill
    )
    onUpdateSkills(updated)
    setFeedback('Skill proficiency updated.')
  }

  const deleteSkill = (id: number) => {
    const target = skills.find(s => s.id === id)
    const updated = skills.filter(skill => skill.id !== id)
    onUpdateSkills(updated)
    if (target) {
      setFeedback(`Removed "${target.name}".`)
    }
  }

  const availableSuggestions = SUGGESTED_SKILLS.filter(
    suggested => !skills.some(s => s.name.toLowerCase() === suggested.toLowerCase())
  )

  const filteredSkills = skills.filter(skill =>
    skill.name.toLowerCase().includes(filter.trim().toLowerCase())
  )

  return (
    <div className="skills-page">
      <div className="skills-heading">
        <h1>My Skills</h1>
        <p>Build your technical profile, adjust proficiency levels, and power AI matching.</p>
      </div>

      <form className="add-skill-card" onSubmit={handleFormSubmit}>
        <h2>Add a New Skill</h2>

        <div className="skill-form">
          <input
            type="text"
            placeholder="Enter skill name (e.g. Python, React, SQL)"
            value={skillName}
            onChange={e => {
              setError('')
              setSkillName(e.target.value)
            }}
          />

          <select
            value={level}
            onChange={e => setLevel(e.target.value as SkillLevel)}
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <button
            type="submit"
            onClick={event => {
              event.preventDefault()
              submitSkill()
            }}
          >
            + Add Skill
          </button>
        </div>

        {error && <p className="skill-error">{error}</p>}
        {feedback && !error && <p className="skill-feedback">{feedback}</p>}

        {availableSuggestions.length > 0 && (
          <div className="suggested-skills-wrap">
            <span>Example skills (click any skill you know to add):</span>
            <div className="suggested-chips">
              {availableSuggestions.slice(0, 12).map(item => (
                <button
                  type="button"
                  key={item}
                  className="suggested-chip"
                  onClick={() => addSkillByName(item, 'Intermediate')}
                >
                  + {item}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>

      <div className="my-skills-card">
        <div className="my-skills-header">
          <h2>My Skill List ({skills.length})</h2>
          {skills.length > 0 && (
            <input
              type="text"
              className="skill-search-input"
              placeholder="Filter your skills..."
              value={filter}
              onChange={e => setFilter(e.target.value)}
            />
          )}
        </div>

        {skills.length === 0 ? (
          <p className="empty-skills">
            No skills added yet. Add a skill above or click any quick-add chip to begin!
          </p>
        ) : filteredSkills.length === 0 ? (
          <p className="empty-skills">No skills match "{filter}".</p>
        ) : (
          <div className="skills-list">
            {filteredSkills.map(skill => {
              const pct = skillLevelToPercent(skill.level)
              return (
                <div className="skill-item-card" key={skill.id}>
                  <div className="skill-item-main">
                    <div>
                      <h3>{skill.name}</h3>
                      <span className="skill-level">
                        {skill.level} · {pct}% Proficiency
                      </span>
                    </div>

                    <div className="skill-item-controls">
                      <select
                        aria-label={`Proficiency for ${skill.name}`}
                        value={skill.level}
                        onChange={e =>
                          updateSkillLevel(skill.id, e.target.value as SkillLevel)
                        }
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>

                      <button
                        type="button"
                        className="delete-skill"
                        onClick={() => deleteSkill(skill.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <div className="skill-progress-track">
                    <div
                      className="skill-progress-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default Skills
