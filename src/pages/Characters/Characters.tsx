import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CHARACTER_CARDS, CharacterCard } from '../../data/characterCards'
import styles from './Characters.module.css'

const ARCHETYPE_LABELS: Record<string, string> = {
  // Heroes
  'byronic-hero':        '🌑 Байронічний герой',
  'protector':           '🛡️ Захисник',
  'bad-boy':             '🔥 Поганий хлопець',
  'alpha-leader':        '👑 Альфа-лідер',
  'best-friend':         '💛 Найкращий друг',
  'professor':           '📚 Професор',
  'charmer':             '✨ Чармер',
  'mysterious-stranger': '🌫️ Загадковий незнайомець',
  // Heroines
  'warrior':             '⚔️ Войовниця',
  'free-spirit':         '🦋 Вільний дух',
  'survivor':            '💪 Виживальниця',
  'nurturer':            '🌸 Берегиня',
  'boss-lady':           '💼 Бос-леді',
  'bookworm':            '📖 Книжкова дівчина',
  'ingenue':             '🌷 Наївна',
  'seductress':          '🌹 Спокусниця',
}

const HERO_ARCHETYPES = [
  'byronic-hero', 'protector', 'bad-boy', 'alpha-leader', 'best-friend',
  'professor', 'charmer', 'mysterious-stranger',
]

const HEROINE_ARCHETYPES = [
  'warrior', 'free-spirit', 'survivor', 'nurturer', 'boss-lady',
  'bookworm', 'ingenue', 'seductress',
]

const ALL_ARCHETYPES = [...HERO_ARCHETYPES, ...HEROINE_ARCHETYPES]

export default function Characters() {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<string | null>(null)
  const [typeFilter, setTypeFilter] = useState<'all' | 'hero' | 'heroine'>('all')

  const visibleArchetypes =
    typeFilter === 'hero' ? HERO_ARCHETYPES :
    typeFilter === 'heroine' ? HEROINE_ARCHETYPES :
    ALL_ARCHETYPES

  const handleTypeFilter = (t: 'all' | 'hero' | 'heroine') => {
    setTypeFilter(t)
    setFilter(null) // reset archetype filter when switching type
  }

  const visible = CHARACTER_CARDS.filter(c => {
    if (filter && c.archetypeId !== filter) return false
    if (typeFilter === 'hero' && c.archetypeType !== 'hero') return false
    if (typeFilter === 'heroine' && c.archetypeType !== 'heroine') return false
    return true
  })

  return (
    <div className="fade-in">
      <div className="section-header">
        <h1 className="section-title">Персонажі</h1>
        <p className="section-subtitle">Архетипові типи особистості романтичного жанру</p>
        <p className="page-desc">
          Кожна картка — це не окремий герой, а <em>тип</em>: узагальнений психологічний профіль, якому відповідають десятки відомих персонажів. Як типи за Юнгом — "Дарсі", "Каллен", "Катнісс" — це моделі, з яких будуються живі романтичні персонажі.
        </p>
      </div>

      {/* ── Filters ── */}
      <div className={styles.filters}>
        <div className={styles.filterGroup}>
          <button
            className={`${styles.filterBtn} ${typeFilter === 'all' ? styles.filterActive : ''}`}
            onClick={() => handleTypeFilter('all')}
          >Всі</button>
          <button
            className={`${styles.filterBtn} ${typeFilter === 'hero' ? styles.filterActive : ''}`}
            onClick={() => handleTypeFilter('hero')}
          >Герої</button>
          <button
            className={`${styles.filterBtn} ${typeFilter === 'heroine' ? styles.filterActive : ''}`}
            onClick={() => handleTypeFilter('heroine')}
          >Героїні</button>
        </div>

        <div className={styles.filterGroup}>
          <button
            className={`${styles.filterBtn} ${!filter ? styles.filterActive : ''}`}
            onClick={() => setFilter(null)}
          >Всі архетипи</button>
          {visibleArchetypes.map(id => (
            <button
              key={id}
              className={`${styles.filterBtn} ${filter === id ? styles.filterActive : ''}`}
              onClick={() => setFilter(prev => prev === id ? null : id)}
            >
              {ARCHETYPE_LABELS[id]}
            </button>
          ))}
        </div>
      </div>

      {/* ── Grid ── */}
      <div className={styles.grid}>
        {visible.map(card => (
          <CharacterCardTile
            key={card.id}
            card={card}
            onClick={() => navigate(`/characters/${card.id}`)}
          />
        ))}
      </div>
    </div>
  )
}

function CharacterCardTile({ card, onClick }: { card: CharacterCard; onClick: () => void }) {
  return (
    <div className={styles.card} onClick={onClick}>
      <div className={styles.cardImage}>
        <img
          src={card.image}
          alt={card.name}
          onError={e => { (e.target as HTMLImageElement).src = '' }}
        />
        <div className={styles.cardImageOverlay} />
        <div className={styles.cardBadge}>
          {ARCHETYPE_LABELS[card.archetypeId] ?? card.archetypeId}
        </div>
      </div>
      <div className={styles.cardBody}>
        <div className={styles.cardName}>{card.name}</div>
        <div className={styles.cardTagline}>{card.tagline}</div>
        <div className={styles.cardCarriers}>
          {card.knownCarriers.slice(0, 3).map(k => (
            <span key={k.name} className={styles.carrier}>{k.name}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
