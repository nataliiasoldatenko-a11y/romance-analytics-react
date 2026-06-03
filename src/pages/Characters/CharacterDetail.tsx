import { useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAppContext, useAllEntries } from '../../context/AppContext'
import { getCharacterById } from '../../data/characterCards'
import styles from './CharacterDetail.module.css'

const ALLY_TAG_LABELS: Record<string, string> = {
  'soul-twin':         'Духовна рідня',
  'mentor':            'Наставник',
  'believer':          'Вірянин',
  'chosen-family':     'Обрана сімʼя',
  'truth-teller':      'Голос правди',
  'protector':         'Захисник',
  'romantic-interest': 'Романтичний інтерес',
  'unexpected':        'Несподіваний союзник',
  'mirror':            'Дзеркало',
}

const ANTAGONIST_TAG_LABELS: Record<string, string> = {
  'inner-self':       'Внутрішній ворог',
  'past':             'Минуле',
  'system':           'Система',
  'manipulator':      'Маніпулятор',
  'family':           'Сімʼя',
  'rival':            'Суперник',
  'dark-mirror':      'Темне дзеркало',
  'external-threat':  'Зовнішня загроза',
  'betrayed-lover':   'Зрадженний коханець',
  'perfect-match':    'Ідеальна пара',
  'arrogant-beauty':  'Зарозумілий красень',
  'dark-seducer':     'Темний спокусник',
}

const ARCHETYPE_LABELS: Record<string, { label: string; tab: string }> = {
  // Heroes
  'byronic-hero':        { label: 'Байронічний герой',        tab: 'heroes' },
  'protector':           { label: 'Захисник',                  tab: 'heroes' },
  'bad-boy':             { label: 'Поганий хлопець',           tab: 'heroes' },
  'alpha-leader':        { label: 'Альфа-лідер',               tab: 'heroes' },
  'best-friend':         { label: 'Найкращий друг',            tab: 'heroes' },
  'professor':           { label: 'Професор',                  tab: 'heroes' },
  'charmer':             { label: 'Чармер',                    tab: 'heroes' },
  'mysterious-stranger': { label: 'Загадковий незнайомець',    tab: 'heroes' },
  // Heroines
  'warrior':             { label: 'Войовниця',                 tab: 'heroines' },
  'free-spirit':         { label: 'Вільний дух',               tab: 'heroines' },
  'survivor':            { label: 'Виживальниця',              tab: 'heroines' },
  'nurturer':            { label: 'Берегиня',                  tab: 'heroines' },
  'boss-lady':           { label: 'Бос-леді',                  tab: 'heroines' },
  'bookworm':            { label: 'Книжкова дівчина',          tab: 'heroines' },
  'ingenue':             { label: 'Наївна',                    tab: 'heroines' },
  'seductress':          { label: 'Спокусниця',                tab: 'heroines' },
}

export default function CharacterDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { openModal } = useAppContext()
  const allEntries = useAllEntries()

  useEffect(() => { window.scrollTo(0, 0) }, [id])

  const card = getCharacterById(id ?? '')

  if (!card) {
    return (
      <div className="fade-in">
        <p style={{ padding: '40px', color: 'var(--text-muted)' }}>Персонажа не знайдено.</p>
      </div>
    )
  }

  const archInfo = ARCHETYPE_LABELS[card.archetypeId]
  const archetypeLink = archInfo
    ? `/archetypes/${archInfo.tab}/${card.archetypeId}`
    : `/archetypes/${card.archetypeType === 'hero' ? 'heroes' : 'heroines'}`

  return (
    <div className="fade-in">
      {/* ── Back ── */}
      <button className="back-btn" onClick={() => navigate('/characters')}>← Всі персонажі</button>

      {/* ── Hero block ── */}
      <div className={styles.hero}>
        <div className={styles.heroImage}>
          <img
            src={card.image}
            alt={card.name}
            onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        </div>
        <div className={styles.heroInfo}>
          <div className={styles.heroMeta}>
            <Link to={archetypeLink} className={styles.archetypeLink}>
              {archInfo?.label ?? card.archetypeId}
            </Link>
            <span className={styles.heroType}>
              {card.archetypeType === 'hero' ? '👤 Герой' : '👤 Героїня'}
            </span>
          </div>
          <h1 className={styles.heroName}>{card.fullName}</h1>
          <p className={styles.heroTagline}>«{card.tagline}»</p>

          {/* Source works */}
          {card.sourceWorks.length > 0 && (
            <div className={styles.sourceWorks}>
              <div className={styles.carriersLabel}>Звідки він/вона:</div>
              <div className={styles.sourceList}>
                {card.sourceWorks.map((sw, i) => {
                  const entry = sw.entryId
                    ? allEntries.find(e => e.id === sw.entryId)
                    : allEntries.find(e =>
                        e.title.toLowerCase().includes(sw.title.toLowerCase().slice(0, 10)) &&
                        (sw.type === 'film' ? e.type === 'film' : e.type === 'book')
                      )
                  const typeLabel =
                    sw.type === 'book' ? 'Книга' :
                    sw.type === 'film' ? 'Фільм' : 'Серіал'
                  return (
                    <button
                      key={i}
                      className={`${styles.sourceItem} ${entry ? styles.sourceItemLinked : ''}`}
                      onClick={() => entry ? openModal(entry.id) : undefined}
                    >
                      <span className={`${styles.sourceTypeBadge} ${styles[`sourceType_${sw.type}`]}`}>{typeLabel}</span>
                      <span className={styles.sourceTitle}>{sw.title}</span>
                      {sw.year && <span className={styles.sourceYear}>{sw.year}</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Known carriers */}
          <div className={styles.carriers}>
            <div className={styles.carriersLabel}>Інші носії типу:</div>
            <div className={styles.carriersList}>
              {card.knownCarriers.map(k => (
                <button
                  key={k.name}
                  className={`${styles.carrierTag} ${k.characterId ? styles.carrierTagLinked : ''}`}
                  onClick={() => k.characterId ? navigate(`/characters/${k.characterId}`) : undefined}
                  title={k.work}
                >
                  {k.name}
                  <span className={styles.carrierWork}> — {k.work}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Content grid ── */}
      <div className={styles.content}>

        {/* Left column */}
        <div className={styles.mainCol}>

          <Section title="Зовнішність">
            <p className={styles.bodyText}>{card.appearance}</p>
          </Section>

          <Section title="Походження">
            <p className={styles.bodyText}>{card.origin}</p>
          </Section>

          <Section title="Психологічний профіль">
            <div className={styles.profileGrid}>
              <ProfileCard icon="🩹" label="Рана" text={card.psychProfile.wound} color="wound" />
              <ProfileCard icon="🌟" label="Бажання" text={card.psychProfile.desire} color="desire" />
              <ProfileCard icon="🌑" label="Страх" text={card.psychProfile.fear} color="fear" />
            </div>
          </Section>

          <Section title="Внутрішній конфлікт">
            <p className={styles.bodyText}>{card.internalConflict}</p>
          </Section>

          <Section title="Методологія поведінки">
            <p className={styles.bodyText}>{card.behaviorMethodology}</p>
          </Section>

          <Section title="Дуга персонажа">
            <div className={styles.arcBox}>
              <p className={styles.bodyText}>{card.arc}</p>
            </div>
          </Section>

        </div>

        {/* Right column */}
        <div className={styles.sideCol}>

          <Section title="Потенційні союзники">
            <p className={styles.bodyText}>{card.potentialAllies}</p>
            {card.allyTags && card.allyTags.length > 0 && (
              <div className={styles.tagRow}>
                {card.allyTags.map(tag => (
                  <span key={tag} className={`${styles.tag} ${styles.tagAlly}`}>{ALLY_TAG_LABELS[tag] ?? tag}</span>
                ))}
              </div>
            )}
          </Section>

          <Section title="Потенційні антагоністи">
            <p className={styles.bodyText}>{card.potentialAntagonists}</p>
            {card.antagonistTags && card.antagonistTags.length > 0 && (
              <div className={styles.tagRow}>
                {card.antagonistTags.map(tag => (
                  <span key={tag} className={`${styles.tag} ${styles.tagAntagonist}`}>{ANTAGONIST_TAG_LABELS[tag] ?? tag}</span>
                ))}
              </div>
            )}
          </Section>

          <Section title="Чому він/вона живий персонаж">
            <div className={styles.aliveBox}>
              <p className={styles.bodyText}>{card.whyAlive}</p>
            </div>
          </Section>

          <div className={styles.archetypeCard}>
            <div className={styles.archetypeCardLabel}>Архетип</div>
            <Link to={archetypeLink} className={styles.archetypeCardLink}>
              {archInfo?.label ?? card.archetypeId} →
            </Link>
          </div>

        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={styles.section}>
      <div className={styles.sectionTitle}>{title}</div>
      {children}
    </div>
  )
}

function ProfileCard({ icon, label, text, color }: { icon: string; label: string; text: string; color: string }) {
  return (
    <div className={`${styles.profileCard} ${styles[`profile_${color}`]}`}>
      <div className={styles.profileLabel}>{icon} {label}</div>
      <p className={styles.profileText}>{text}</p>
    </div>
  )
}
