import { useRef, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppContext, useAllEntries } from '../../context/AppContext'
import { countTropes, getMatchPercentage, getPopularity } from '../../utils/helpers'
import { HERO_ARCHETYPES, HEROINE_ARCHETYPES, TROPES } from '../../data/taxonomy'
import { SETTINGS_META } from '../../data/settingsData'
import { HERO_PROFILES, HEROINE_PROFILES } from '../../data/characterProfiles'
import { getCharactersByArchetype, getCharacterById } from '../../data/characterCards'
import { ANTAGONIST_ARCHETYPES, ALLY_ARCHETYPES } from '../../data/antagonistAllyArchetypes'
import { Archetype, Trope, SoulState } from '../../types'
import { exportBriefing } from '../../utils/exportBriefing'
import { generateSynopsisPrompt } from '../../utils/generateSynopsisPrompt'
import PairMatrix from '../../components/PairMatrix/PairMatrix'
import BeatSheet from '../../components/BeatSheet/BeatSheet'
import styles from './Constructor.module.css'

export default function Constructor() {
  const { constructorState, setConstructorState, openModal } = useAppContext()
  const navigate = useNavigate()
  const allEntries = useAllEntries()
  const [openPickerKey, setOpenPickerKey] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'matrix' | 'manual'>('matrix')
  const {
    hero, heroine,
    heroCharacterId, heroineCharacterId,
    trope, setting, customSetting,
    referenceId, showBriefing,
    heroAllies = [],
    heroAntagonists = [],
    heroineAllies = [],
    heroineAntagonists = [],
    soul,
  } = constructorState

  const setSoul = (field: keyof SoulState, value: string) => {
    setConstructorState(prev => ({
      ...prev,
      soul: { ...prev.soul, [field]: value },
    }))
  }
  const briefingRef = useRef<HTMLDivElement>(null)

  const tropeCounts = countTropes(allEntries)
  const tropeSorted = Object.entries(tropeCounts).sort((a, b) => b[1] - a[1])

  // ── Compatibility sets ────────────────────────────────────────────────────
  const compat = useMemo(() => {
    const heroSet     = new Set<string>()
    const heroineSet  = new Set<string>()
    const tropeSet    = new Set<string>()
    const settingSet  = new Set<string>()

    allEntries.forEach(e => {
      const mHero    = !hero    || e.heroArchetype    === hero
      const mHeroine = !heroine || e.heroineArchetype === heroine
      const mTrope   = !trope   || (e.tropes   || []).includes(trope)
      const mSetting = !setting || setting === '__custom__' || (e.settings || []).includes(setting)

      if (e.heroArchetype    && mHeroine && mTrope && mSetting) heroSet.add(e.heroArchetype)
      if (e.heroineArchetype && mHero    && mTrope && mSetting) heroineSet.add(e.heroineArchetype)
      if (mHero && mHeroine && mSetting) (e.tropes   || []).forEach(t => tropeSet.add(t))
      if (mHero && mHeroine && mTrope)   (e.settings || []).forEach(s => settingSet.add(s))
    })

    return { heroSet, heroineSet, tropeSet, settingSet }
  }, [hero, heroine, trope, setting, allEntries])

  const anyActive = !!(hero || heroine || trope || (setting && setting !== '__custom__'))

  // ── Results ───────────────────────────────────────────────────────────────
  let results = allEntries
  let activeFilters = 0
  if (hero)    { results = results.filter(e => e.heroArchetype    === hero);               activeFilters++ }
  if (heroine) { results = results.filter(e => e.heroineArchetype === heroine);            activeFilters++ }
  if (trope)   { results = results.filter(e => (e.tropes   || []).includes(trope));        activeFilters++ }
  if (setting && setting !== '__custom__') {
    results = results.filter(e => (e.settings || []).includes(setting)); activeFilters++
  }

  let partialResults = [] as typeof allEntries
  if (activeFilters >= 2 && results.length < 5) {
    const exact = new Set(results.map(e => e.id))
    allEntries.forEach(e => {
      if (exact.has(e.id)) return
      let score = 0
      if (hero    && e.heroArchetype    === hero)              score++
      if (heroine && e.heroineArchetype === heroine)           score++
      if (trope   && (e.tropes   || []).includes(trope))       score++
      if (setting && setting !== '__custom__' && (e.settings || []).includes(setting)) score++
      if (score >= 2) partialResults.push(e)
    })
  }

  const canConfirm = !!(hero && heroine)

  // ── Setters ───────────────────────────────────────────────────────────────
  const setField = (field: 'hero' | 'heroine' | 'trope' | 'setting', value: string) => {
    setConstructorState(prev => ({
      ...prev,
      [field]: prev[field] === value ? null : value,
      ...(field === 'hero'    ? { heroCharacterId:    null } : {}),
      ...(field === 'heroine' ? { heroineCharacterId: null } : {}),
      showBriefing: false,
    }))
  }

  const setCharacter = (side: 'hero' | 'heroine', id: string) => {
    const key = side === 'hero' ? 'heroCharacterId' : 'heroineCharacterId'
    setConstructorState(prev => ({
      ...prev,
      [key]: prev[key] === id ? null : id,
      showBriefing: false,
    }))
  }

  const handleConfirm = () => {
    if (!canConfirm) return
    setConstructorState(prev => ({ ...prev, showBriefing: true }))
    setTimeout(() => {
      briefingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }

  const handleMatrixSelect = (heroId: string, heroineId: string) => {
    setConstructorState(prev => ({
      ...prev,
      hero: heroId,
      heroine: heroineId,
      heroCharacterId: null,
      heroineCharacterId: null,
      showBriefing: false,
    }))
    setViewMode('manual')
  }

  const toggleReference = (id: string) => {
    setConstructorState(prev => ({
      ...prev,
      referenceId: prev.referenceId === id ? null : id,
    }))
  }

  type SlotField = 'heroAllies' | 'heroAntagonists' | 'heroineAllies' | 'heroineAntagonists'

  const addSlot = (field: SlotField, id: string) => {
    setConstructorState(prev => ({
      ...prev,
      [field]: [...(prev[field] ?? []), id].slice(0, 3),
      showBriefing: false,
    }))
    setOpenPickerKey(null)
  }

  const removeSlot = (field: SlotField, index: number) => {
    setConstructorState(prev => ({
      ...prev,
      [field]: (prev[field] ?? []).filter((_, i) => i !== index),
      showBriefing: false,
    }))
  }

  const togglePicker = (key: string | null) => {
    setOpenPickerKey(prev => (prev === key ? null : key))
  }

  // ── Derived values ────────────────────────────────────────────────────────
  const heroArch      = hero    ? (HERO_ARCHETYPES    as Record<string, Archetype>)[hero]    : null
  const heroineArch   = heroine ? (HEROINE_ARCHETYPES as Record<string, Archetype>)[heroine] : null
  const tropeObj      = trope   ? (TROPES             as Record<string, Trope>)[trope]       : null
  const settingObj    = setting && setting !== '__custom__' ? SETTINGS_META[setting] : null
  const refEntry      = referenceId ? allEntries.find(e => e.id === referenceId) ?? null : null
  const matchPct      = hero && heroine ? getMatchPercentage(hero, heroine, allEntries) : 0
  const heroProfile   = hero    ? (HERO_PROFILES[hero]    ?? null) : null
  const heroineProfile = heroine ? (HEROINE_PROFILES[heroine] ?? null) : null
  const heroCharacter  = heroCharacterId  ? (getCharacterById(heroCharacterId)  ?? null) : null
  const heroineCharacter = heroineCharacterId ? (getCharacterById(heroineCharacterId) ?? null) : null

  const heroChars    = hero    ? getCharactersByArchetype(hero)    : []
  const heroineChars = heroine ? getCharactersByArchetype(heroine) : []

  return (
    <div className="fade-in">
      <div className={styles.topRow}>
        <div>
          <h1 className="section-title">Конструктор історії</h1>
          <p className="section-subtitle">Зберіть пару архетипів, конфлікт і сеттінг — отримайте бриф із референсами</p>
          <p className="page-desc">
            Інструмент для сценаристів і авторів: допомагає сформулювати жанрову основу романтичної лінії ще до написання. Оберіть архетипи героїв, додайте конфлікт і атмосферу — система підбере реальні фільми та книги як референси і згенерує структурований бриф, який можна зберегти у DOCX.
          </p>
        </div>
      </div>

      {/* ── View toggle ── */}
      <div className={styles.viewToggleRow}>
        <div className={styles.viewToggle}>
          <button
            className={`${styles.viewToggleBtn} ${viewMode === 'matrix' ? styles.viewToggleBtnActive : ''}`}
            onClick={() => setViewMode('matrix')}
          >
            📊 Матриця
          </button>
          <button
            className={`${styles.viewToggleBtn} ${viewMode === 'manual' ? styles.viewToggleBtnActive : ''}`}
            onClick={() => setViewMode('manual')}
          >
            ✏️ Вручну
          </button>
        </div>

        <button
          className={styles.confirmBtn}
          disabled={!canConfirm}
          onClick={handleConfirm}
          title={!canConfirm ? (!hero ? 'Оберіть героя' : 'Оберіть героїню') : 'Створити бриф'}
        >
          {!canConfirm
            ? (!hero ? '👤 Оберіть героя' : '👤 Оберіть героїню')
            : '✨ Створити бриф'}
        </button>
      </div>

      {viewMode === 'matrix' && (
        <PairMatrix
          selectedHero={hero}
          selectedHeroine={heroine}
          onSelect={handleMatrixSelect}
        />
      )}

      {/* ── Main layout ── */}
      <div className={styles.layout}>

        {/* ── LEFT: flow ── */}
        <div className={styles.mainFlow}>

          {/* ── Manual: story section ── */}
          {viewMode === 'manual' && <div className={styles.storySection}>

            {/* Hero's compound column: allies + antagonists stacked */}
            <div className={styles.sideDouble}>
              <SideSlots
                pickerKey="heroAllies"
                isAlly={true}
                slots={heroAllies}
                archetypes={ALLY_ARCHETYPES as Record<string, Archetype>}
                openPickerKey={openPickerKey}
                onAdd={id => addSlot('heroAllies', id)}
                onRemove={i => removeSlot('heroAllies', i)}
                onTogglePicker={togglePicker}
              />
              <SideSlots
                pickerKey="heroAntagonists"
                isAlly={false}
                slots={heroAntagonists}
                archetypes={ANTAGONIST_ARCHETYPES as Record<string, Archetype>}
                openPickerKey={openPickerKey}
                onAdd={id => addSlot('heroAntagonists', id)}
                onRemove={i => removeSlot('heroAntagonists', i)}
                onTogglePicker={togglePicker}
              />
            </div>

            {/* Hero block */}
            <div className={styles.characterBlock}>
              <div className={styles.blockLabel}>👤 Герой</div>
              <div className={styles.archetypeChips}>
                {Object.entries(HERO_ARCHETYPES as Record<string, Archetype>).map(([id, a]) => {
                  const dimmed = anyActive && !compat.heroSet.has(id) && hero !== id
                  return (
                    <button
                      key={id}
                      className={`${styles.archChip} ${hero === id ? styles.archChipSelected : ''} ${dimmed ? styles.archChipDimmed : ''}`}
                      onClick={() => setField('hero', id)}
                    >
                      {a.icon} {a.name}
                    </button>
                  )
                })}
              </div>
              {heroChars.length > 0 && (
                <div className={styles.charSelector}>
                  <div className={styles.charSelectorLabel}>Конкретний персонаж (опціонально)</div>
                  <div className={styles.charList}>
                    {heroChars.map(c => (
                      <button
                        key={c.id}
                        className={`${styles.charCard} ${heroCharacterId === c.id ? styles.charCardSelected : ''}`}
                        onClick={() => setCharacter('hero', c.id)}
                        onDoubleClick={() => navigate(`/characters/${c.id}`)}
                        title={`${c.name} — подвійний клік для перегляду`}
                      >
                        <div className={styles.charCardImg}>
                          <img src={c.image} alt={c.name}
                            onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                        </div>
                        <div className={styles.charCardName}>{c.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Heroine block */}
            <div className={styles.characterBlock}>
              <div className={styles.blockLabel}>👤 Героїня</div>
              <div className={styles.archetypeChips}>
                {Object.entries(HEROINE_ARCHETYPES as Record<string, Archetype>).map(([id, a]) => {
                  const dimmed = anyActive && !compat.heroineSet.has(id) && heroine !== id
                  return (
                    <button
                      key={id}
                      className={`${styles.archChip} ${heroine === id ? styles.archChipSelected : ''} ${dimmed ? styles.archChipDimmed : ''}`}
                      onClick={() => setField('heroine', id)}
                    >
                      {a.icon} {a.name}
                    </button>
                  )
                })}
              </div>
              {heroineChars.length > 0 && (
                <div className={styles.charSelector}>
                  <div className={styles.charSelectorLabel}>Конкретний персонаж (опціонально)</div>
                  <div className={styles.charList}>
                    {heroineChars.map(c => (
                      <button
                        key={c.id}
                        className={`${styles.charCard} ${heroineCharacterId === c.id ? styles.charCardSelected : ''}`}
                        onClick={() => setCharacter('heroine', c.id)}
                        onDoubleClick={() => navigate(`/characters/${c.id}`)}
                        title={`${c.name} — подвійний клік для перегляду`}
                      >
                        <div className={styles.charCardImg}>
                          <img src={c.image} alt={c.name}
                            onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                        </div>
                        <div className={styles.charCardName}>{c.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Heroine's compound column: allies + antagonists stacked */}
            <div className={styles.sideDouble}>
              <SideSlots
                pickerKey="heroineAllies"
                isAlly={true}
                slots={heroineAllies}
                archetypes={ALLY_ARCHETYPES as Record<string, Archetype>}
                openPickerKey={openPickerKey}
                onAdd={id => addSlot('heroineAllies', id)}
                onRemove={i => removeSlot('heroineAllies', i)}
                onTogglePicker={togglePicker}
              />
              <SideSlots
                pickerKey="heroineAntagonists"
                isAlly={false}
                slots={heroineAntagonists}
                archetypes={ANTAGONIST_ARCHETYPES as Record<string, Archetype>}
                openPickerKey={openPickerKey}
                onAdd={id => addSlot('heroineAntagonists', id)}
                onRemove={i => removeSlot('heroineAntagonists', i)}
                onTogglePicker={togglePicker}
              />
            </div>

          </div>}
          {/* end storySection */}

          {/* ── Arrow connector ── */}
          <div className={styles.arrowConnector}>
            <div className={styles.arrowLeft} />
            <div className={styles.arrowRight} />
          </div>

          {/* ── Conflict block ── */}
          <div className={styles.flowBlock}>
            <div className={styles.blockLabel}>⚡ Конфлікт</div>
            <div className={styles.tropeList}>
              {tropeSorted.map(([id, cnt]) => {
                const t = (TROPES as Record<string, Trope>)[id]
                if (!t) return null
                const total = tropeSorted.reduce((s, [, c]) => s + c, 0)
                const pct = total > 0 ? Math.round(cnt / total * 100) : 0
                const dimmed = anyActive && !compat.tropeSet.has(id) && trope !== id
                return (
                  <button
                    key={id}
                    className={`${styles.tropeChip} ${trope === id ? styles.tropeChipSelected : ''} ${dimmed ? styles.tropeChipDimmed : ''}`}
                    onClick={() => setField('trope', id)}
                  >
                    <span className={styles.tropeIcon}>{t.icon}</span>
                    <span className={styles.tropeName}>{t.name}</span>
                    <span className={styles.tropePct}>{pct}%</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* ── Setting block ── */}
          <div className={styles.flowBlock}>
            <div className={styles.blockLabel}>🌍 Сеттінг</div>
            <div className={styles.settingChips}>
              {Object.entries(SETTINGS_META).map(([id, meta]) => {
                const dimmed = anyActive && !compat.settingSet.has(id) && setting !== id
                return (
                  <button
                    key={id}
                    className={`${styles.settingChip} ${setting === id ? styles.settingChipSelected : ''} ${dimmed ? styles.settingChipDimmed : ''}`}
                    onClick={() => setField('setting', id)}
                  >
                    {meta.icon} {meta.name}
                  </button>
                )
              })}
              <button
                className={`${styles.settingChip} ${styles.settingChipCustom} ${setting === '__custom__' ? styles.settingChipSelected : ''}`}
                onClick={() => setField('setting', '__custom__')}
              >
                ✏️ Свій варіант
              </button>
            </div>
            {setting === '__custom__' && (
              <input
                className={styles.customSettingInput}
                placeholder="Опишіть свій сеттінг..."
                value={customSetting}
                onChange={e => setConstructorState(prev => ({ ...prev, customSetting: e.target.value }))}
              />
            )}
          </div>

        </div>

        {/* ── References ── */}
        <div className={styles.refsCol}>
          <div className={styles.colTitle}>Референси {activeFilters > 0 ? `(${results.length})` : ''}</div>
          {activeFilters === 0 ? (
            <div className={styles.refsEmpty}>
              <div className={styles.refsEmptyIcon}>🎬</div>
              <div>Оберіть параметри зліва</div>
            </div>
          ) : (
            <>
              {results.length === 0 && <div className={styles.noResults}>Точних збігів немає</div>}
              {results.slice(0, 15).map(e => (
                <div
                  key={e.id}
                  className={`${styles.refRow} ${referenceId === e.id ? styles.refRowPinned : ''}`}
                  onClick={() => toggleReference(e.id)}
                  onDoubleClick={() => openModal(e.id)}
                  title={referenceId === e.id ? 'Прибрати з брифу (2× — відкрити)' : 'Додати до брифу (2× — відкрити)'}
                >
                  <span className={`example-type ${e.type}`}>{e.type === 'film' ? 'Фільм' : 'Книга'}</span>
                  <span className={styles.refRowTitle}>{e.title} {e.year ? `(${e.year})` : ''}</span>
                  {referenceId === e.id && <span className={styles.refPinIcon}>📌</span>}
                </div>
              ))}
              {partialResults.length > 0 && (
                <>
                  <div className={styles.partialLabel}>Часткові збіги ({partialResults.length})</div>
                  {partialResults.slice(0, 8).map(e => (
                    <div
                      key={e.id}
                      className={`${styles.refRow} ${referenceId === e.id ? styles.refRowPinned : ''}`}
                      onClick={() => toggleReference(e.id)}
                      onDoubleClick={() => openModal(e.id)}
                      title={referenceId === e.id ? 'Прибрати з брифу (2× — відкрити)' : 'Додати до брифу (2× — відкрити)'}
                    >
                      <span className={`example-type ${e.type}`}>{e.type === 'film' ? 'Фільм' : 'Книга'}</span>
                      <span className={styles.refRowTitle}>{e.title}</span>
                      {referenceId === e.id && <span className={styles.refPinIcon}>📌</span>}
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Soul block ── */}
      <div className={styles.soulBlock}>
        <div className={styles.soulHeader}>
          <span className={styles.soulIcon}>💜</span>
          <div>
            <div className={styles.soulTitle}>Душа історії</div>
            <div className={styles.soulSubtitle}>Відповіді на ці питання відрізняють твір із душею від збірки кліше</div>
          </div>
        </div>

        <div className={styles.soulSectionLabel}>🎭 Художня основа</div>
        <div className={styles.soulGrid}>
          <SoulField
            label="В чому парадокс історії?"
            hint="Парадокс — це «не так, як завжди». Наприклад, не чоловік робить пропозицію, а жінка. Кожна сильна історія містить парадокс."
            value={soul.paradox}
            onChange={v => setSoul('paradox', v)}
          />
          <SoulField
            label="Який біль глядача?"
            hint="Що болить у реального глядача, і як ця історія до цього болю звертається?"
            value={soul.audiencePain}
            onChange={v => setSoul('audiencePain', v)}
          />
          <SoulField
            label="За що глядач полюбить любовний інтерес?"
            hint="Конкретна якість, вчинок або момент — не «він гарний», а чому саме він."
            value={soul.lovableHero}
            onChange={v => setSoul('lovableHero', v)}
          />
          <SoulField
            label="Про що насправді ця історія?"
            hint="Не сюжет — а тема. «Ромео і Джульєтта» — не про кохання, а про те, як ненависть вбиває любов. Одне речення: «Ця історія про те, що...»"
            value={soul.trueTheme}
            onChange={v => setSoul('trueTheme', v)}
          />
          <SoulField
            label="У що герої вірять неправильно?"
            hint="Хибне переконання, яке кожен несе в собі. Герой — «близькість = слабкість», героїня — «любов треба заслужити». Конфлікт — зіткнення цих брехень."
            value={soul.characterLie}
            onChange={v => setSoul('characterLie', v)}
          />
          <SoulField
            label="Яку ціну платять за кохання?"
            hint="Без ціни — немає ставок. Кар'єра, родина, власна ідентичність — що конкретно коштує це кохання?"
            value={soul.loveCost}
            onChange={v => setSoul('loveCost', v)}
          />
          <SoulField
            label="Яка сцена, яку глядач перекаже другу?"
            hint="Не фінал і не поцілунок — та одна дивна, точна, несподівана сцена, яка западає. Якщо її немає — душі ще немає."
            value={soul.memorableScene}
            onChange={v => setSoul('memorableScene', v)}
            wide
          />
        </div>

        <div className={styles.soulSectionLabel}>💼 Бізнес-основа</div>
        <div className={styles.soulGrid}>
          <SoulField
            label="Яка UVP серіалу?"
            hint="Унікальна ціннісна пропозиція — одне речення, яке відрізняє цей проєкт від усіх інших романтичних історій."
            value={soul.uvp}
            onChange={v => setSoul('uvp', v)}
          />
          <SoulField
            label="Хто цільова аудиторія?"
            hint="Вік, стать, платформа, звички перегляду. Де вони дивляться і що ще дивляться?"
            value={soul.targetAudience}
            onChange={v => setSoul('targetAudience', v)}
          />
          <SoulField
            label="Які схожі успішні проєкти? (comps)"
            hint="2–3 назви для пітчу. «Це як X зустрічає Y» — допомагає продюсеру одразу зрозуміти комерційний потенціал."
            value={soul.comps}
            onChange={v => setSoul('comps', v)}
          />
          <SoulField
            label="Чому зараз?"
            hint="Чому ця історія актуальна саме сьогодні? Який культурний момент, тренд або суспільний запит вона вловлює?"
            value={soul.whyNow}
            onChange={v => setSoul('whyNow', v)}
          />
          <SoulField
            label="Який хук першої серії?"
            hint="Що змусить глядача не вимикати після пілоту? Конкретна сцена, питання або поворот у першій серії."
            value={soul.pilotHook}
            onChange={v => setSoul('pilotHook', v)}
          />
        </div>
      </div>

      {/* ── Briefing ── */}
      {showBriefing && canConfirm && heroArch && heroineArch && (
        <div ref={briefingRef} className={styles.briefing}>
          <div className={styles.briefingTopRow}>
            <div className={styles.briefingPairHeader}>
              <span className={styles.briefingPairIcon}>{heroArch.icon}</span>
              <span className={styles.briefingPairName}>{heroArch.name}</span>
              <span className={styles.briefingPairHeart}>❤️</span>
              <span className={styles.briefingPairIcon}>{heroineArch.icon}</span>
              <span className={styles.briefingPairName}>{heroineArch.name}</span>
            </div>
            <div className={styles.briefingTopBtns}>
              <button
                className={styles.exportBtn}
                onClick={() => exportBriefing({
                  heroArch, heroineArch, heroProfile, heroineProfile,
                  tropeObj, trope, settingObj, refEntry, matchPct, results,
                  heroAllies, heroAntagonists, heroineAllies, heroineAntagonists,
                  allyArchetypes: ALLY_ARCHETYPES as Record<string, Archetype>,
                  antagonistArchetypes: ANTAGONIST_ARCHETYPES as Record<string, Archetype>,
                  soul, customSetting, setting,
                  heroCharacter, heroineCharacter,
                })}
              >
                📄 Зберегти як DOCX
              </button>
              <button
                className={`${styles.exportBtn} ${styles.exportBtnPrompt}`}
                onClick={() => generateSynopsisPrompt({
                  heroArch, heroineArch, heroProfile, heroineProfile,
                  tropeObj, trope, settingObj, refEntry, matchPct, results,
                  heroAllies, heroAntagonists, heroineAllies, heroineAntagonists,
                  allyArchetypes: ALLY_ARCHETYPES as Record<string, Archetype>,
                  antagonistArchetypes: ANTAGONIST_ARCHETYPES as Record<string, Archetype>,
                  soul, customSetting, setting,
                  heroCharacter, heroineCharacter,
                })}
              >
                ✍️ Промт для синопсису
              </button>
            </div>
          </div>

          <div className={styles.briefingMatchPct}>
            <div className={styles.briefingPctValue}>{matchPct}%</div>
            <div className={styles.briefingPctLabel}>перетинання у проаналізованих творах</div>
          </div>

          {/* ── Summary grid ── */}
          <div className={styles.briefingSummaryGrid}>
            <div className={styles.briefingSummaryItem}>
              <span className={styles.briefingSummaryItemIcon}>{heroArch.icon}</span>
              <div>
                <div className={styles.briefingSummaryItemLabel}>Герой</div>
                <div className={styles.briefingSummaryItemValue}>{heroArch.name}</div>
              </div>
            </div>
            <div className={styles.briefingSummaryItem}>
              <span className={styles.briefingSummaryItemIcon}>{heroineArch.icon}</span>
              <div>
                <div className={styles.briefingSummaryItemLabel}>Героїня</div>
                <div className={styles.briefingSummaryItemValue}>{heroineArch.name}</div>
              </div>
            </div>
            {tropeObj && (
              <div className={styles.briefingSummaryItem}>
                <span className={styles.briefingSummaryItemIcon}>{tropeObj.icon}</span>
                <div>
                  <div className={styles.briefingSummaryItemLabel}>Конфлікт</div>
                  <div className={styles.briefingSummaryItemValue}>{tropeObj.name}</div>
                </div>
              </div>
            )}
            {(settingObj || (setting === '__custom__' && customSetting)) && (
              <div className={styles.briefingSummaryItem}>
                <span className={styles.briefingSummaryItemIcon}>{settingObj ? settingObj.icon : '✏️'}</span>
                <div>
                  <div className={styles.briefingSummaryItemLabel}>Сеттінг</div>
                  <div className={styles.briefingSummaryItemValue}>{settingObj ? settingObj.name : 'Власний варіант'}</div>
                </div>
              </div>
            )}
          </div>

          {/* ── Hero section ── */}
          <div className={styles.briefingSection}>
            <div className={styles.briefingSectionTitle}>{heroArch.icon} Герой: {heroArch.name}</div>
            <div className={styles.briefingText}>{heroArch.description}</div>
            <div className={styles.briefingTraits}>
              {heroArch.traits.map(t => <span key={t} className={styles.traitTag}>{t}</span>)}
            </div>
            <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt}`}>Манера мови героя</div>
            <div className={styles.briefingSpeech}>{heroArch.speechPattern}</div>
            {heroProfile && (
              <>
                <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt}`}>Психологічний профіль</div>
                <div className={styles.profileGrid}>
                  <div className={`${styles.profileCard} ${styles.profileWound}`}>
                    <div className={styles.profileLabel}>🩹 Рана</div>
                    <p className={styles.profileText}>{heroProfile.wound}</p>
                  </div>
                  <div className={`${styles.profileCard} ${styles.profileDesire}`}>
                    <div className={styles.profileLabel}>🌟 Бажання</div>
                    <p className={styles.profileText}>{heroProfile.desire}</p>
                  </div>
                  <div className={`${styles.profileCard} ${styles.profileFear}`}>
                    <div className={styles.profileLabel}>🌑 Страх</div>
                    <p className={styles.profileText}>{heroProfile.fear}</p>
                  </div>
                </div>
                <div className={styles.arcBox}>
                  <p className={styles.arcText}>🔄 <strong>Дуга:</strong> {heroProfile.arc}</p>
                </div>
              </>
            )}
            {/* Hero's entourage */}
            {(heroAllies.length > 0 || heroAntagonists.length > 0) && (
              <div className={styles.briefingEntourage}>
                <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt}`}>Оточення героя</div>
                {heroAllies.length > 0 && (
                  <div className={styles.briefingEntourageGroup}>
                    <div className={styles.briefingEntourageGroupLabel}>🤝 Союзники</div>
                    {heroAllies.map(id => {
                      const a = (ALLY_ARCHETYPES as Record<string, Archetype>)[id]
                      return a ? (
                        <div key={id} className={`${styles.briefingEntourageCard} ${styles.briefingEntourageCardAlly}`}>
                          <div className={styles.briefingEntourageCardHeader}>
                            <span className={styles.briefingEntourageCardIcon}>{a.icon}</span>
                            <span className={styles.briefingEntourageCardName}>{a.name}</span>
                          </div>
                          <div className={styles.briefingEntourageCardDesc}>{a.description}</div>
                          <div className={styles.briefingEntourageCardTraits}>
                            {a.traits.map(t => <span key={t} className={`${styles.briefingEntourageCardTrait} ${styles.briefingEntourageCardTraitAlly}`}>{t}</span>)}
                          </div>
                        </div>
                      ) : null
                    })}
                  </div>
                )}
                {heroAntagonists.length > 0 && (
                  <div className={styles.briefingEntourageGroup}>
                    <div className={styles.briefingEntourageGroupLabel}>⚔️ Антагоністи</div>
                    {heroAntagonists.map(id => {
                      const a = (ANTAGONIST_ARCHETYPES as Record<string, Archetype>)[id]
                      return a ? (
                        <div key={id} className={`${styles.briefingEntourageCard} ${styles.briefingEntourageCardAntag}`}>
                          <div className={styles.briefingEntourageCardHeader}>
                            <span className={styles.briefingEntourageCardIcon}>{a.icon}</span>
                            <span className={styles.briefingEntourageCardName}>{a.name}</span>
                          </div>
                          <div className={styles.briefingEntourageCardDesc}>{a.description}</div>
                          <div className={styles.briefingEntourageCardTraits}>
                            {a.traits.map(t => <span key={t} className={`${styles.briefingEntourageCardTrait} ${styles.briefingEntourageCardTraitAntag}`}>{t}</span>)}
                          </div>
                        </div>
                      ) : null
                    })}
                  </div>
                )}
              </div>
            )}
            {/* Specific hero character */}
            {heroCharacter && (
              <div className={styles.characterBriefing}>
                <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt}`}>
                  👤 Конкретний персонаж: {heroCharacter.fullName}
                </div>
                <div className={styles.characterBriefingInner}>
                  <div className={styles.characterBriefingImg}>
                    <img src={heroCharacter.image} alt={heroCharacter.name}
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                  </div>
                  <div className={styles.characterBriefingInfo}>
                    <p className={styles.characterBriefingTagline}>«{heroCharacter.tagline}»</p>
                    <div className={styles.profileGrid}>
                      <div className={`${styles.profileCard} ${styles.profileWound}`}>
                        <div className={styles.profileLabel}>🩹 Рана</div>
                        <p className={styles.profileText}>{heroCharacter.psychProfile.wound}</p>
                      </div>
                      <div className={`${styles.profileCard} ${styles.profileDesire}`}>
                        <div className={styles.profileLabel}>🌟 Бажання</div>
                        <p className={styles.profileText}>{heroCharacter.psychProfile.desire}</p>
                      </div>
                      <div className={`${styles.profileCard} ${styles.profileFear}`}>
                        <div className={styles.profileLabel}>🌑 Страх</div>
                        <p className={styles.profileText}>{heroCharacter.psychProfile.fear}</p>
                      </div>
                    </div>
                    <div className={styles.arcBox}>
                      <p className={styles.arcText}>🔄 <strong>Дуга:</strong> {heroCharacter.arc}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── Heroine section ── */}
          <div className={styles.briefingSection}>
            <div className={styles.briefingSectionTitle}>{heroineArch.icon} Героїня: {heroineArch.name}</div>
            <div className={styles.briefingText}>{heroineArch.description}</div>
            <div className={styles.briefingTraits}>
              {heroineArch.traits.map(t => <span key={t} className={styles.traitTag}>{t}</span>)}
            </div>
            <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt}`}>Манера мови героїні</div>
            <div className={styles.briefingSpeech}>{heroineArch.speechPattern}</div>
            {heroineProfile && (
              <>
                <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt}`}>Психологічний профіль</div>
                <div className={styles.profileGrid}>
                  <div className={`${styles.profileCard} ${styles.profileWound}`}>
                    <div className={styles.profileLabel}>🩹 Рана</div>
                    <p className={styles.profileText}>{heroineProfile.wound}</p>
                  </div>
                  <div className={`${styles.profileCard} ${styles.profileDesire}`}>
                    <div className={styles.profileLabel}>🌟 Бажання</div>
                    <p className={styles.profileText}>{heroineProfile.desire}</p>
                  </div>
                  <div className={`${styles.profileCard} ${styles.profileFear}`}>
                    <div className={styles.profileLabel}>🌑 Страх</div>
                    <p className={styles.profileText}>{heroineProfile.fear}</p>
                  </div>
                </div>
                <div className={styles.arcBox}>
                  <p className={styles.arcText}>🔄 <strong>Дуга:</strong> {heroineProfile.arc}</p>
                </div>
              </>
            )}
            {/* Heroine's entourage */}
            {(heroineAllies.length > 0 || heroineAntagonists.length > 0) && (
              <div className={styles.briefingEntourage}>
                <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt}`}>Оточення героїні</div>
                {heroineAllies.length > 0 && (
                  <div className={styles.briefingEntourageGroup}>
                    <div className={styles.briefingEntourageGroupLabel}>🤝 Союзники</div>
                    {heroineAllies.map(id => {
                      const a = (ALLY_ARCHETYPES as Record<string, Archetype>)[id]
                      return a ? (
                        <div key={id} className={`${styles.briefingEntourageCard} ${styles.briefingEntourageCardAlly}`}>
                          <div className={styles.briefingEntourageCardHeader}>
                            <span className={styles.briefingEntourageCardIcon}>{a.icon}</span>
                            <span className={styles.briefingEntourageCardName}>{a.name}</span>
                          </div>
                          <div className={styles.briefingEntourageCardDesc}>{a.description}</div>
                          <div className={styles.briefingEntourageCardTraits}>
                            {a.traits.map(t => <span key={t} className={`${styles.briefingEntourageCardTrait} ${styles.briefingEntourageCardTraitAlly}`}>{t}</span>)}
                          </div>
                        </div>
                      ) : null
                    })}
                  </div>
                )}
                {heroineAntagonists.length > 0 && (
                  <div className={styles.briefingEntourageGroup}>
                    <div className={styles.briefingEntourageGroupLabel}>⚔️ Антагоністи</div>
                    {heroineAntagonists.map(id => {
                      const a = (ANTAGONIST_ARCHETYPES as Record<string, Archetype>)[id]
                      return a ? (
                        <div key={id} className={`${styles.briefingEntourageCard} ${styles.briefingEntourageCardAntag}`}>
                          <div className={styles.briefingEntourageCardHeader}>
                            <span className={styles.briefingEntourageCardIcon}>{a.icon}</span>
                            <span className={styles.briefingEntourageCardName}>{a.name}</span>
                          </div>
                          <div className={styles.briefingEntourageCardDesc}>{a.description}</div>
                          <div className={styles.briefingEntourageCardTraits}>
                            {a.traits.map(t => <span key={t} className={`${styles.briefingEntourageCardTrait} ${styles.briefingEntourageCardTraitAntag}`}>{t}</span>)}
                          </div>
                        </div>
                      ) : null
                    })}
                  </div>
                )}
              </div>
            )}
            {/* Specific heroine character */}
            {heroineCharacter && (
              <div className={styles.characterBriefing}>
                <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt}`}>
                  👤 Конкретний персонаж: {heroineCharacter.fullName}
                </div>
                <div className={styles.characterBriefingInner}>
                  <div className={styles.characterBriefingImg}>
                    <img src={heroineCharacter.image} alt={heroineCharacter.name}
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                  </div>
                  <div className={styles.characterBriefingInfo}>
                    <p className={styles.characterBriefingTagline}>«{heroineCharacter.tagline}»</p>
                    <div className={styles.profileGrid}>
                      <div className={`${styles.profileCard} ${styles.profileWound}`}>
                        <div className={styles.profileLabel}>🩹 Рана</div>
                        <p className={styles.profileText}>{heroineCharacter.psychProfile.wound}</p>
                      </div>
                      <div className={`${styles.profileCard} ${styles.profileDesire}`}>
                        <div className={styles.profileLabel}>🌟 Бажання</div>
                        <p className={styles.profileText}>{heroineCharacter.psychProfile.desire}</p>
                      </div>
                      <div className={`${styles.profileCard} ${styles.profileFear}`}>
                        <div className={styles.profileLabel}>🌑 Страх</div>
                        <p className={styles.profileText}>{heroineCharacter.psychProfile.fear}</p>
                      </div>
                    </div>
                    <div className={styles.arcBox}>
                      <p className={styles.arcText}>🔄 <strong>Дуга:</strong> {heroineCharacter.arc}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {tropeObj && (
            <div className={styles.briefingSection}>
              <div className={styles.briefingSectionTitle}>{tropeObj.icon} Конфлікт: {tropeObj.name}</div>
              <div className={`${styles.briefingText} ${styles.briefingTextTrope}`}>{tropeObj.description}</div>
              <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt}`}>Ключові маркери</div>
              <div className={styles.briefingMarkers}>
                {tropeObj.markers.map(m => <span key={m} className={styles.markerTag}>{m}</span>)}
              </div>
              <BeatSheet tropeId={trope} />
            </div>
          )}

          {(settingObj || (setting === '__custom__' && customSetting)) && (
            <div className={styles.briefingSection}>
              {settingObj ? (
                <>
                  <div className={styles.briefingSectionTitle}>{settingObj.icon} Сеттінг: {settingObj.name}</div>
                  <div className={`${styles.briefingText} ${styles.briefingTextSetting}`}>{settingObj.description}</div>
                  <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt}`}>Ключові маркери</div>
                  <div className={styles.briefingMarkers}>
                    {settingObj.markers.map(m => <span key={m} className={styles.markerTagSetting}>{m}</span>)}
                  </div>
                </>
              ) : (
                <>
                  <div className={styles.briefingSectionTitle}>✏️ Сеттінг: власний варіант</div>
                  <div className={`${styles.briefingText} ${styles.briefingTextSetting}`}>{customSetting}</div>
                </>
              )}
            </div>
          )}

          {!trope && (
            <div className={styles.briefingSection}>
              <div className={styles.briefingSectionTitle}>📋 Beat Sheet</div>
              <BeatSheet tropeId={null} />
            </div>
          )}

          {refEntry && (() => {
            const pop = getPopularity(refEntry.id)
            return (
              <div className={styles.briefingSection}>
                <div className={styles.briefingSectionTitle}>🎬 Референс</div>
                <div className={styles.refCard}>
                  <div className={styles.refCardHeader}>
                    <span className={`example-type ${refEntry.type}`}>{refEntry.type === 'film' ? 'Фільм' : 'Книга'}</span>
                    <span className={styles.refCardTitle}>{refEntry.title}{refEntry.year ? ` (${refEntry.year})` : ''}</span>
                    {refEntry.titleUa && <span className={styles.refCardTitleUa}>{refEntry.titleUa}</span>}
                  </div>
                  {(refEntry.heroName || refEntry.heroineName) && (
                    <div className={styles.refCardChars}>
                      {refEntry.heroName && <span>👤 {refEntry.heroName}</span>}
                      {refEntry.heroName && refEntry.heroineName && <span className={styles.refCardHeart}>❤️</span>}
                      {refEntry.heroineName && <span>👤 {refEntry.heroineName}</span>}
                    </div>
                  )}
                  {refEntry.description && <div className={styles.refCardDesc}>{refEntry.description}</div>}
                  {pop && (
                    <div className={styles.refCardPop}>
                      <span className={styles.refCardPopLabel}>Чому популярно</span>
                      <span dangerouslySetInnerHTML={{ __html: pop }} />
                    </div>
                  )}
                </div>
              </div>
            )
          })()}

          {/* ── Soul in briefing ── */}
          {Object.values(soul).some(v => v.trim()) && (() => {
            const artFields: { label: string; value: string }[] = [
              { label: 'В чому парадокс історії?',                   value: soul.paradox },
              { label: 'Який біль глядача?',                         value: soul.audiencePain },
              { label: 'За що глядач полюбить любовний інтерес?',    value: soul.lovableHero },
              { label: 'Про що насправді ця історія?',               value: soul.trueTheme },
              { label: 'У що герої вірять неправильно?',             value: soul.characterLie },
              { label: 'Яку ціну платять за кохання?',               value: soul.loveCost },
              { label: 'Яка сцена, яку глядач перекаже другу?',      value: soul.memorableScene },
            ].filter(f => f.value.trim())
            const bizFields: { label: string; value: string }[] = [
              { label: 'UVP серіалу',                                value: soul.uvp },
              { label: 'Цільова аудиторія',                          value: soul.targetAudience },
              { label: 'Схожі успішні проєкти (comps)',              value: soul.comps },
              { label: 'Чому зараз?',                                value: soul.whyNow },
              { label: 'Хук першої серії',                           value: soul.pilotHook },
            ].filter(f => f.value.trim())
            return (
              <div className={styles.briefingSection}>
                <div className={styles.briefingSectionTitle}>💜 Душа історії</div>
                {artFields.length > 0 && (
                  <>
                    <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt} ${styles.briefingSoulSubtitle}`}>🎭 Художня основа</div>
                    {artFields.map(f => (
                      <div key={f.label} className={styles.briefingSoulField}>
                        <div className={styles.briefingSoulFieldLabel}>{f.label}</div>
                        <div className={styles.briefingSoulFieldValue}>{f.value}</div>
                      </div>
                    ))}
                  </>
                )}
                {bizFields.length > 0 && (
                  <>
                    <div className={`${styles.briefingSectionTitle} ${styles.briefingSectionTitleMt} ${styles.briefingSoulSubtitle}`}>💼 Бізнес-основа</div>
                    {bizFields.map(f => (
                      <div key={f.label} className={styles.briefingSoulField}>
                        <div className={styles.briefingSoulFieldLabel}>{f.label}</div>
                        <div className={styles.briefingSoulFieldValue}>{f.value}</div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}

// ── Soul field (question + textarea) ─────────────────────────────────────────
interface SoulFieldProps {
  label: string
  hint: string
  value: string
  onChange: (v: string) => void
  wide?: boolean
}

function SoulField({ label, hint, value, onChange, wide }: SoulFieldProps) {
  return (
    <div className={`${styles.soulField} ${wide ? styles.soulFieldWide : ''}`}>
      <label className={styles.soulFieldLabel}>{label}</label>
      <div className={styles.soulFieldHint}>{hint}</div>
      <textarea
        className={styles.soulFieldTextarea}
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={3}
        placeholder="Ваша відповідь..."
      />
    </div>
  )
}

// ── Side slot column (allies or antagonists) ──────────────────────────────────
interface SideSlotsProps {
  pickerKey: string
  isAlly: boolean
  slots: string[]
  archetypes: Record<string, Archetype>
  openPickerKey: string | null
  onAdd: (id: string) => void
  onRemove: (index: number) => void
  onTogglePicker: (key: string | null) => void
}

function SideSlots({ pickerKey, isAlly, slots, archetypes, openPickerKey, onAdd, onRemove, onTogglePicker }: SideSlotsProps) {
  const isPickerOpen = openPickerKey === pickerKey
  const colLabel = isAlly ? '🤝 Союзники' : '⚔️ Антагоністи'
  const addLabel = isAlly ? '+ союзник' : '+ антагоніст'

  return (
    <div className={`${styles.sideSlotCol} ${isAlly ? styles.sideSlotColAlly : styles.sideSlotColAntag}`}>
      <div className={styles.sideColLabel}>{colLabel}</div>

      {slots.map((id, i) => {
        const arch = archetypes[id]
        if (!arch) return null
        return (
          <div key={`${id}-${i}`} className={`${styles.slotCard} ${isAlly ? styles.slotCardAlly : styles.slotCardAntag}`}>
            <span className={styles.slotCardIcon}>{arch.icon}</span>
            <span className={styles.slotCardName}>{arch.name}</span>
            <button
              className={styles.slotRemoveBtn}
              onClick={() => onRemove(i)}
              title="Видалити"
            >×</button>
          </div>
        )
      })}

      {slots.length < 3 && (
        <div className={styles.slotAddWrapper}>
          <button
            className={`${styles.slotAddBtn} ${isPickerOpen ? styles.slotAddBtnOpen : ''}`}
            onClick={() => onTogglePicker(isPickerOpen ? null : pickerKey)}
          >
            {isPickerOpen ? '✕ скасувати' : addLabel}
          </button>
          {isPickerOpen && (
            <div className={`${styles.slotPicker} ${isAlly ? styles.slotPickerAlly : styles.slotPickerAntag}`}>
              {Object.entries(archetypes)
                .filter(([id]) => !slots.includes(id))
                .map(([id, arch]) => (
                  <button
                    key={id}
                    className={styles.slotPickerItem}
                    onClick={() => onAdd(id)}
                  >
                    <span className={styles.slotPickerIcon}>{arch.icon}</span>
                    <span>{arch.name}</span>
                  </button>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
