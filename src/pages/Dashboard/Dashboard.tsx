import { useNavigate } from 'react-router-dom'
import { useAppContext, useAllEntries } from '../../context/AppContext'
import { countByField, countTropes } from '../../utils/helpers'
import { HERO_ARCHETYPES, HEROINE_ARCHETYPES, TROPES } from '../../data/taxonomy'
import { SETTINGS_META } from '../../data/settingsData'
import BarChart from '../../components/BarChart/BarChart'
import styles from './Dashboard.module.css'

export default function Dashboard() {
  const navigate = useNavigate()
  const { setLibraryFilters } = useAppContext()
  const allEntries = useAllEntries()

  const films = allEntries.filter(e => e.type === 'film')
  const books = allEntries.filter(e => e.type === 'book')
  const heroCounts = countByField('heroArchetype', allEntries)
  const heroineCounts = countByField('heroineArchetype', allEntries)
  const tropeCounts = countTropes(allEntries)

  const audienceCounts = { women: 0, men: 0 }
  allEntries.forEach(e => {
    const a = e.targetAudience === 'men' ? 'men' : 'women'
    audienceCounts[a]++
  })
  const total = allEntries.length || 1

  const settingCounts: Record<string, number> = {}
  allEntries.forEach(e => {
    (e.settings || []).forEach(s => { settingCounts[s] = (settingCounts[s] || 0) + 1 })
  })

  const heroSorted = Object.entries(heroCounts).sort((a, b) => b[1] - a[1])
  const heroineSorted = Object.entries(heroineCounts).sort((a, b) => b[1] - a[1])
  const tropeSorted = Object.entries(tropeCounts).sort((a, b) => b[1] - a[1]).slice(0, 10)
  const settingSorted = Object.entries(settingCounts)
    .filter(([id]) => SETTINGS_META[id])
    .sort((a, b) => b[1] - a[1])

  const heroBarItems = heroSorted
    .filter(([id]) => HERO_ARCHETYPES[id as keyof typeof HERO_ARCHETYPES])
    .map(([id, count]) => {
      const arch = HERO_ARCHETYPES[id as keyof typeof HERO_ARCHETYPES]
      return { id, label: `${arch.icon} ${arch.name}`, count, link: `/archetypes/heroes/${id}` }
    })

  const heroineBarItems = heroineSorted
    .filter(([id]) => HEROINE_ARCHETYPES[id as keyof typeof HEROINE_ARCHETYPES])
    .map(([id, count]) => {
      const arch = HEROINE_ARCHETYPES[id as keyof typeof HEROINE_ARCHETYPES]
      return { id, label: `${arch.icon} ${arch.name}`, count, link: `/archetypes/heroines/${id}` }
    })

  const tropeBarItems = tropeSorted
    .filter(([id]) => TROPES[id as keyof typeof TROPES])
    .map(([id, count]) => {
      const trope = TROPES[id as keyof typeof TROPES]
      return { id, label: `${trope.icon} ${trope.name}`, count, link: `/tropes/${id}` }
    })

  const settingBarItems = settingSorted.map(([id, count]) => {
    const meta = SETTINGS_META[id]
    return { id, label: `${meta.icon} ${meta.name}`, count, link: `/settings` }
  })

  const goToLibrary = (filters: Record<string, string>) => {
    setLibraryFilters({
      search: '',
      type: 'all',
      trope: 'all',
      heroArch: 'all',
      heroineArch: 'all',
      audience: 'all',
      ...filters,
    } as Parameters<typeof setLibraryFilters>[0])
    navigate('/library')
  }

  return (
    <div className="fade-in">
      <div className="section-header">
        <h1 className="section-title">Дашборд</h1>
        <p className="section-subtitle">Аналітика романтичного контенту: {allEntries.length} творів</p>
        <p className="page-desc">
          Загальна статистика по базі даних романтичних творів. Тут зібрано все одразу: розподіл аудиторії, найпопулярніші архетипи героїв і героїнь, топ-10 тропів та розподіл за сеттінгами. Клікайте на будь-яку карточку або бар — перейдете у відфільтровану бібліотеку або відповідну вкладку.
        </p>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard} onClick={() => goToLibrary({})}>
          <div className={styles.statValue}>{allEntries.length}</div>
          <div className={styles.statLabel}>Всього творів</div>
        </div>
        <div className={styles.statCard} onClick={() => goToLibrary({ type: 'film' })}>
          <div className={styles.statValue}>{films.length}</div>
          <div className={styles.statLabel}>Фільмів</div>
        </div>
        <div className={styles.statCard} onClick={() => goToLibrary({ type: 'book' })}>
          <div className={styles.statValue}>{books.length}</div>
          <div className={styles.statLabel}>Книг</div>
        </div>
        <div className={styles.statCard} onClick={() => navigate('/tropes')}>
          <div className={styles.statValue}>{Object.keys(tropeCounts).length}</div>
          <div className={styles.statLabel}>Тропів</div>
        </div>
      </div>

      <div className="section-header">
        <h2 className="section-title">Цільова аудиторія</h2>
      </div>
      <div className={styles.audienceChart}>
        <div className={styles.audienceBar} onClick={() => goToLibrary({ audience: 'women' })}>
          <div className={`${styles.audiencePct} ${styles.women}`}>
            {Math.round(audienceCounts.women / total * 100)}%
          </div>
          <div className={styles.audienceLabel}>Жінки ({audienceCounts.women})</div>
        </div>
        <div className={styles.audienceBar} onClick={() => goToLibrary({ audience: 'men' })}>
          <div className={`${styles.audiencePct} ${styles.men}`}>
            {Math.round(audienceCounts.men / total * 100)}%
          </div>
          <div className={styles.audienceLabel}>Чоловіки ({audienceCounts.men})</div>
        </div>
      </div>

      <div className={styles.twoCols}>
        <div>
          <div className="section-header">
            <h2 className="section-title">Топ архетипів героїв</h2>
          </div>
          <BarChart items={heroBarItems} />
        </div>
        <div>
          <div className="section-header">
            <h2 className="section-title">Топ архетипів героїнь</h2>
          </div>
          <BarChart items={heroineBarItems} />
        </div>
      </div>

      <div className="section-header">
        <h2 className="section-title">Топ-10 тропів</h2>
      </div>
      <BarChart items={tropeBarItems} />

      <div className="section-header">
        <h2 className="section-title">Сеттінги</h2>
        <p className="section-subtitle">Розподіл творів по атмосферах та світах</p>
      </div>
      <BarChart items={settingBarItems} />
    </div>
  )
}
