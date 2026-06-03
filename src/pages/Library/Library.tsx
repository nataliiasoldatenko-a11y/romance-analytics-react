import { useAppContext, useAllEntries } from '../../context/AppContext'
import { countTropes, getPopularity } from '../../utils/helpers'

function extractPopularityLabel(pop: string): string | null {
  const match = pop.match(/—\s*([^.]+)\./)
  return match ? match[1].trim() : null
}
import { HERO_ARCHETYPES, HEROINE_ARCHETYPES, TROPES } from '../../data/taxonomy'
import { useDebounce } from '../../hooks/useDebounce'
import BookCoverImg from '../../components/BookCoverImg/BookCoverImg'
import FilmPosterImg from '../../components/FilmPosterImg/FilmPosterImg'
import styles from './Library.module.css'

export default function Library() {
  const { libraryFilters, setLibraryFilters, openModal } = useAppContext()
  const allEntries = useAllEntries()
  const { search, type, trope, heroArch, heroineArch, audience } = libraryFilters

  const debouncedSearch = useDebounce(search, 500)

  const tropeCounts = countTropes(allEntries)
  const tropeSorted = Object.entries(tropeCounts).sort((a, b) => b[1] - a[1])

  let filtered = allEntries
  if (type !== 'all') filtered = filtered.filter(e => e.type === type)
  if (audience !== 'all') filtered = filtered.filter(e => e.targetAudience === audience)
  if (trope !== 'all') filtered = filtered.filter(e => (e.tropes || []).includes(trope))
  if (heroArch !== 'all') filtered = filtered.filter(e => e.heroArchetype === heroArch)
  if (heroineArch !== 'all') filtered = filtered.filter(e => e.heroineArchetype === heroineArch)
  if (debouncedSearch) {
    const q = debouncedSearch.toLowerCase()
    filtered = filtered.filter(e =>
      e.title.toLowerCase().includes(q) ||
      (e.titleUa && e.titleUa.toLowerCase().includes(q)) ||
      (e.heroName && e.heroName.toLowerCase().includes(q)) ||
      (e.heroineName && e.heroineName.toLowerCase().includes(q))
    )
  }

  return (
    <div className="fade-in">
      <div className="section-header">
        <h1 className="section-title">Бібліотека</h1>
        <p className="section-subtitle">Каталог романтичних фільмів та книг</p>
        <p className="page-desc">
          Повний каталог із {allEntries.length} творів — фільми та книги з описами, архетипами, тропами і сеттінгами. Фільтруйте за типом, архетипом героя чи героїні, тропом та цільовою аудиторією. Клікніть на твір — відкриється детальна картка з усіма характеристиками.
        </p>
      </div>

      <div className={styles.filters}>
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Пошук за назвою або персонажем..."
          value={search}
          onChange={e => setLibraryFilters(f => ({ ...f, search: e.target.value }))}
        />
        <select
          className={styles.filterSelect}
          value={type}
          onChange={e => setLibraryFilters(f => ({ ...f, type: e.target.value as typeof f.type }))}
        >
          <option value="all">Всі типи</option>
          <option value="film">Фільми</option>
          <option value="book">Книги</option>
        </select>
        <select
          className={styles.filterSelect}
          value={heroArch}
          onChange={e => setLibraryFilters(f => ({ ...f, heroArch: e.target.value }))}
        >
          <option value="all">Всі герої</option>
          {Object.entries(HERO_ARCHETYPES).map(([id, a]) => (
            <option key={id} value={id}>{(a as { icon: string; name: string }).icon} {(a as { icon: string; name: string }).name}</option>
          ))}
        </select>
        <select
          className={styles.filterSelect}
          value={heroineArch}
          onChange={e => setLibraryFilters(f => ({ ...f, heroineArch: e.target.value }))}
        >
          <option value="all">Всі героїні</option>
          {Object.entries(HEROINE_ARCHETYPES).map(([id, a]) => (
            <option key={id} value={id}>{(a as { icon: string; name: string }).icon} {(a as { icon: string; name: string }).name}</option>
          ))}
        </select>
        <select
          className={styles.filterSelect}
          value={audience}
          onChange={e => setLibraryFilters(f => ({ ...f, audience: e.target.value }))}
        >
          <option value="all">Вся аудиторія</option>
          <option value="women">Жінки</option>
          <option value="men">Чоловіки</option>
        </select>
        <select
          className={styles.filterSelect}
          value={trope}
          onChange={e => setLibraryFilters(f => ({ ...f, trope: e.target.value }))}
        >
          <option value="all">Всі тропи</option>
          {tropeSorted.map(([id]) => {
            const t = TROPES[id as keyof typeof TROPES]
            return t ? <option key={id} value={id}>{t.name}</option> : null
          })}
        </select>
      </div>

      <div className={styles.resultsCount}>Знайдено: {filtered.length} із {allEntries.length}</div>

      <div className={styles.grid}>
        {filtered.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>🔍</div>
            <div className={styles.emptyText}>Нічого не знайдено</div>
          </div>
        ) : (
          filtered.map(e => {
            const ha = (HERO_ARCHETYPES as Record<string, { icon: string; name: string }>)[e.heroArchetype || '']
              || (HEROINE_ARCHETYPES as Record<string, { icon: string; name: string }>)[e.heroArchetype || '']
            const hna = (HEROINE_ARCHETYPES as Record<string, { icon: string; name: string }>)[e.heroineArchetype || '']
              || (HERO_ARCHETYPES as Record<string, { icon: string; name: string }>)[e.heroineArchetype || '']

            return (
              <div key={e.id} className={styles.entryCard} onClick={() => openModal(e.id)}>
                {e.type === 'book' ? (
                  <BookCoverImg id={e.id} title={e.title} />
                ) : (
                  <FilmPosterImg id={e.id} title={e.title} />
                )}
                <div className={styles.entryCardInfo}>
                  <div className={styles.entryTitleRow}>
                    <span className={styles.entryTitle}>{e.title}</span>
                    <span className={styles.entryYear}>{e.year || ''}</span>
                  </div>
                  {(() => {
                    const pop = getPopularity(e.id)
                    const label = pop ? extractPopularityLabel(pop) : null
                    if (!label) return null
                    const colorKey = label.startsWith('Глобальний феномен') ? 'green'
                      : label === 'Масовий хіт' ? 'orange'
                      : label === 'Популярний твір' ? 'red'
                      : label === 'Нішевий хіт' ? 'purple'
                      : 'default'
                    return <span className={`${styles.popularityBadge} ${styles[`pop_${colorKey}`]}`}>⭐ {label}</span>
                  })()}
                  <div className={styles.entryBadges}>
                    <span className={`badge badge-${e.type}`}>{e.type === 'film' ? 'Фільм' : 'Книга'}</span>
                    {ha && <span className="badge badge-hero">{ha.icon} {ha.name}</span>}
                    {hna && <span className="badge badge-hero">{hna.icon} {hna.name}</span>}
                    {(e.tropes || []).slice(0, 2).map(t => {
                      const tr = TROPES[t as keyof typeof TROPES]
                      return tr ? <span key={t} className="badge badge-trope">{tr.name}</span> : null
                    })}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
