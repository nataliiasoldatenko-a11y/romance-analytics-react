import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppContext, useAllEntries } from '../../context/AppContext'
import { getPopularity } from '../../utils/helpers'
import { HERO_ARCHETYPES, HEROINE_ARCHETYPES, TROPES } from '../../data/taxonomy'
import { SETTINGS_META } from '../../data/settingsData'
import styles from './Modal.module.css'

const audienceLabels: Record<string, string> = { women: 'Жінки', men: 'Чоловіки' }
const romanceLabels: Record<string, string> = { mf: 'М/Ж', mm: 'М/М', ff: 'Ж/Ж' }

function extractPopularityLabel(popularity: string): string | null {
  const match = popularity.match(/—\s*([^.]+)\./)
  return match ? match[1].trim() : null
}

export default function Modal() {
  const { modalEntryId, closeModal } = useAppContext()
  const allEntries = useAllEntries()
  const navigate = useNavigate()

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeModal() }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [closeModal])

  if (!modalEntryId) return null

  const entry = allEntries.find(e => e.id === modalEntryId)
  if (!entry) return null

  const heroArch = (HERO_ARCHETYPES as Record<string, { icon: string; name: string; subclasses: Record<string, { name: string }> }>)[entry.heroArchetype || '']
    || (HEROINE_ARCHETYPES as Record<string, { icon: string; name: string; subclasses: Record<string, { name: string }> }>)[entry.heroArchetype || '']
  const heroineArch = (HEROINE_ARCHETYPES as Record<string, { icon: string; name: string; subclasses: Record<string, { name: string }> }>)[entry.heroineArchetype || '']
    || (HERO_ARCHETYPES as Record<string, { icon: string; name: string; subclasses: Record<string, { name: string }> }>)[entry.heroineArchetype || '']
  const heroSub = heroArch?.subclasses[entry.heroSubclass || '']
  const heroineSub = heroineArch?.subclasses[entry.heroineSubclass || '']

  const heroArchetypeMap = HERO_ARCHETYPES as Record<string, unknown>
  const heroineArchetypeMap = HEROINE_ARCHETYPES as Record<string, unknown>
  const heroLink = heroArchetypeMap[entry.heroArchetype || '']
    ? `/archetypes/heroes/${entry.heroArchetype}`
    : `/archetypes/heroines/${entry.heroArchetype}`
  const heroineLink = heroineArchetypeMap[entry.heroineArchetype || '']
    ? `/archetypes/heroines/${entry.heroineArchetype}`
    : `/archetypes/heroes/${entry.heroineArchetype}`

  const heroLabel = entry.romanceType === 'ff' ? 'Героїня 1' : 'Герой'
  const heroineLabel = entry.romanceType === 'mm' ? 'Герой 2' : entry.romanceType === 'ff' ? 'Героїня 2' : 'Героїня'
  const popularity = getPopularity(entry.id)

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) closeModal()
  }

  return (
    <div className={styles.overlay} onClick={handleOverlayClick}>
      <div className={styles.modal}>
        <button className={styles.closeBtn} onClick={closeModal}>&times;</button>

        <div className={styles.title}>{entry.title}</div>
        {entry.titleUa && <div className={styles.titleUa}>{entry.titleUa}</div>}

        <div className={styles.meta}>
          <span className={`badge badge-${entry.type}`}>{entry.type === 'film' ? 'Фільм' : 'Книга'}</span>
          {entry.year && <span className="badge badge-audience">{entry.year}</span>}
          <span className="badge badge-audience">{audienceLabels[entry.targetAudience || ''] || entry.targetAudience}</span>
          {entry.romanceType && entry.romanceType !== 'mf' && (
            <span className="badge badge-trope">{romanceLabels[entry.romanceType]}</span>
          )}
          {popularity && extractPopularityLabel(popularity) && (
            <span className={styles.badgePopularity}>⭐ {extractPopularityLabel(popularity)}</span>
          )}
        </div>

        {entry.description && <p className={styles.desc}>{entry.description}</p>}

        {popularity && (
          <div className={styles.popularity}>
            <div className={styles.popularityTitle}>Чому це популярно</div>
            <span dangerouslySetInnerHTML={{ __html: popularity }} />
          </div>
        )}

        <div className={styles.section}>
          <div className={styles.sectionTitle}>{heroLabel}</div>
          <div className={styles.character}>
            <span className={styles.charName}>{entry.heroName || '—'}</span>
            {heroArch && (
              <span
                className={styles.charArch}
                onClick={() => { closeModal(); navigate(heroLink) }}
              >
                {heroArch.icon} {heroArch.name}{heroSub ? ` → ${heroSub.name}` : ''}
              </span>
            )}
          </div>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionTitle}>{heroineLabel}</div>
          <div className={styles.character}>
            <span className={styles.charName}>{entry.heroineName || '—'}</span>
            {heroineArch && (
              <span
                className={styles.charArch}
                onClick={() => { closeModal(); navigate(heroineLink) }}
              >
                {heroineArch.icon} {heroineArch.name}{heroineSub ? ` → ${heroineSub.name}` : ''}
              </span>
            )}
          </div>
        </div>

        {entry.tropes && entry.tropes.length > 0 && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>Тропи</div>
            <div className={styles.tropes}>
              {entry.tropes.map(t => {
                const tr = TROPES[t as keyof typeof TROPES]
                if (!tr) return null
                return (
                  <button
                    key={t}
                    className={styles.tropeTag}
                    onClick={() => { closeModal(); navigate('/tropes', { state: { selectedTrope: t } }) }}
                  >
                    {tr.icon} {tr.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {entry.settings && entry.settings.length > 0 && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>Сеттінг</div>
            <div className={styles.tropes}>
              {entry.settings.map(s => {
                const meta = SETTINGS_META[s]
                if (!meta) return null
                return (
                  <button
                    key={s}
                    className={styles.settingTag}
                    onClick={() => { closeModal(); navigate('/settings', { state: { selectedSetting: s } }) }}
                  >
                    {meta.icon} {meta.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
