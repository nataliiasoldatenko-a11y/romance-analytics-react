import { useState, useMemo } from 'react'
import { HERO_ARCHETYPES, HEROINE_ARCHETYPES, TROPES } from '../../data/taxonomy'
import { SETTINGS_META } from '../../data/settingsData'
import { Archetype, Trope } from '../../types'
import styles from './AddEntry.module.css'

const GITHUB_REPO = import.meta.env.VITE_GITHUB_REPO as string | undefined

interface FormState {
  type: 'book' | 'film'
  title: string
  titleUa: string
  year: string
  description: string
  targetAudience: 'women' | 'men'
  romanceType: 'mf' | 'mm' | 'ff'
  heroName: string
  heroArchetype: string
  heroSubclass: string
  heroineName: string
  heroineArchetype: string
  heroineSubclass: string
  tropes: string[]
  settings: string[]
}

const EMPTY_FORM: FormState = {
  type: 'book',
  title: '',
  titleUa: '',
  year: '',
  description: '',
  targetAudience: 'women',
  romanceType: 'mf',
  heroName: '',
  heroArchetype: '',
  heroSubclass: '',
  heroineName: '',
  heroineArchetype: '',
  heroineSubclass: '',
  tropes: [],
  settings: [],
}

function buildIssueBody(form: FormState): string {
  const heroes = HERO_ARCHETYPES as Record<string, Archetype>
  const heroines = HEROINE_ARCHETYPES as Record<string, Archetype>
  const tropes = TROPES as Record<string, Trope>

  const heroArchName = form.heroArchetype
    ? (heroes[form.heroArchetype]?.name ?? form.heroArchetype)
    : '—'
  const heroSubName = form.heroArchetype && form.heroSubclass
    ? (heroes[form.heroArchetype]?.subclasses[form.heroSubclass]?.name ?? form.heroSubclass)
    : '—'
  const heroineArchName = form.heroineArchetype
    ? (heroines[form.heroineArchetype]?.name ?? form.heroineArchetype)
    : '—'
  const heroineSubName = form.heroineArchetype && form.heroineSubclass
    ? (heroines[form.heroineArchetype]?.subclasses[form.heroineSubclass]?.name ?? form.heroineSubclass)
    : '—'

  const tropeLines = form.tropes.length > 0
    ? form.tropes.map(id => `- ${tropes[id]?.icon ?? ''} ${tropes[id]?.name ?? id} (\`${id}\`)`).join('\n')
    : '—'
  const settingLines = form.settings.length > 0
    ? form.settings.map(id => `- ${SETTINGS_META[id]?.icon ?? ''} ${SETTINGS_META[id]?.name ?? id} (\`${id}\`)`).join('\n')
    : '—'

  const audienceLabel = form.targetAudience === 'women' ? 'Жінки' : 'Чоловіки'
  const romanceLabel = { mf: 'Ч/Ж', mm: 'Ч/Ч (M/M)', ff: 'Ж/Ж (F/F)' }[form.romanceType]
  const typeLabel = form.type === 'book' ? 'Книга' : 'Фільм'

  return `## Пропозиція нового запису

| Поле | Значення |
|------|----------|
| **Тип** | ${typeLabel} |
| **Назва** | ${form.title} |
| **Назва (укр.)** | ${form.titleUa || '—'} |
| **Рік** | ${form.year || '—'} |
| **Аудиторія** | ${audienceLabel} |
| **Тип романсу** | ${romanceLabel} |

### Опис
${form.description || '—'}

---

### Герой
| | |
|---|---|
| **Ім'я** | ${form.heroName || '—'} |
| **Архетип** | ${heroArchName} (\`${form.heroArchetype || '—'}\`) |
| **Підклас** | ${heroSubName} (\`${form.heroSubclass || '—'}\`) |

### Героїня / Герой 2
| | |
|---|---|
| **Ім'я** | ${form.heroineName || '—'} |
| **Архетип** | ${heroineArchName} (\`${form.heroineArchetype || '—'}\`) |
| **Підклас** | ${heroineSubName} (\`${form.heroineSubclass || '—'}\`) |

---

### Тропи
${tropeLines}

### Сеттінг
${settingLines}

---

<details>
<summary>📋 Готовий TypeScript-об'єкт для books.ts</summary>

\`\`\`typescript
{
  id: "${form.title.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').substring(0, 40)}",
  title: "${form.title}",${form.titleUa ? `\n  titleUa: "${form.titleUa}",` : ''}${form.year ? `\n  year: ${form.year},` : ''}
  type: "${form.type}",${form.description ? `\n  description: "${form.description.replace(/"/g, '\\"')}",` : ''}
  targetAudience: "${form.targetAudience}",
  romanceType: "${form.romanceType}",${form.heroName ? `\n  heroName: "${form.heroName}",` : ''}${form.heroArchetype ? `\n  heroArchetype: "${form.heroArchetype}",` : ''}${form.heroSubclass ? `\n  heroSubclass: "${form.heroSubclass}",` : ''}${form.heroineName ? `\n  heroineName: "${form.heroineName}",` : ''}${form.heroineArchetype ? `\n  heroineArchetype: "${form.heroineArchetype}",` : ''}${form.heroineSubclass ? `\n  heroineSubclass: "${form.heroineSubclass}",` : ''}${form.tropes.length > 0 ? `\n  tropes: [${form.tropes.map(t => `"${t}"`).join(', ')}],` : ''}${form.settings.length > 0 ? `\n  settings: [${form.settings.map(s => `"${s}"`).join(', ')}],` : ''}
}
\`\`\`
</details>

---
*Надіслано через [Romance Analytics](${GITHUB_REPO ? `https://github.com/${GITHUB_REPO}` : '#'})*`
}

export default function AddEntry() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [submitted, setSubmitted] = useState(false)

  const heroes = Object.entries(HERO_ARCHETYPES as Record<string, Archetype>)
  const heroines = Object.entries(HEROINE_ARCHETYPES as Record<string, Archetype>)
  const tropes = Object.entries(TROPES as Record<string, Trope>)
  const settings = Object.entries(SETTINGS_META)

  const heroSubclasses = useMemo(() => {
    if (!form.heroArchetype) return []
    const arch = (HERO_ARCHETYPES as Record<string, Archetype>)[form.heroArchetype]
    return arch ? Object.entries(arch.subclasses) : []
  }, [form.heroArchetype])

  const heroineSubclasses = useMemo(() => {
    if (!form.heroineArchetype) return []
    const arch = (HEROINE_ARCHETYPES as Record<string, Archetype>)[form.heroineArchetype]
    return arch ? Object.entries(arch.subclasses) : []
  }, [form.heroineArchetype])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  function toggleTrope(id: string) {
    set('tropes', form.tropes.includes(id)
      ? form.tropes.filter(t => t !== id)
      : [...form.tropes, id])
  }

  function toggleSetting(id: string) {
    set('settings', form.settings.includes(id)
      ? form.settings.filter(s => s !== id)
      : [...form.settings, id])
  }

  function handleSubmit() {
    if (!form.title.trim()) return

    const issueTitle = encodeURIComponent(
      `[Пропозиція] ${form.title}${form.year ? ` (${form.year})` : ''}`
    )
    const issueBody = encodeURIComponent(buildIssueBody(form))
    const labels = encodeURIComponent('new-entry')

    const repo = GITHUB_REPO || 'your-username/your-repo'
    const url = `https://github.com/${repo}/issues/new?title=${issueTitle}&body=${issueBody}&labels=${labels}`

    window.open(url, '_blank', 'noopener,noreferrer')
    setSubmitted(true)
    setTimeout(() => setSubmitted(false), 5000)
  }

  const noRepo = !GITHUB_REPO

  return (
    <div className="fade-in">
      <div className="section-header">
        <h1 className="section-title">Запропонувати твір</h1>
        <p className="section-subtitle">Книга або фільм, якого ще немає в базі</p>
        <p className="page-desc">
          Заповни форму — і ми отримаємо пропозицію через GitHub Issues. Після перевірки твір з'явиться в базі для всіх.
        </p>
      </div>

      {noRepo && (
        <div className={styles.repoBanner}>
          ⚠️ Змінна <code>VITE_GITHUB_REPO</code> не налаштована. Додай її у <code>.env.local</code>:
          <pre className={styles.repoCode}>VITE_GITHUB_REPO=username/repo-name</pre>
        </div>
      )}

      <div className={styles.formCard}>

        {/* ── Type toggle ── */}
        <div className={styles.typeToggle}>
          <button
            className={`${styles.typeBtn} ${form.type === 'book' ? styles.typeActive : ''}`}
            onClick={() => set('type', 'book')}
          >📚 Книга</button>
          <button
            className={`${styles.typeBtn} ${form.type === 'film' ? styles.typeActive : ''}`}
            onClick={() => set('type', 'film')}
          >🎬 Фільм</button>
        </div>

        {/* ── Titles ── */}
        <div className={styles.grid2}>
          <label className={styles.field}>
            <span className={styles.label}>Назва <span className={styles.req}>*</span></span>
            <input
              className={styles.input}
              value={form.title}
              onChange={e => set('title', e.target.value)}
              placeholder="Оригінальна назва"
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Назва українською</span>
            <input
              className={styles.input}
              value={form.titleUa}
              onChange={e => set('titleUa', e.target.value)}
              placeholder="Переклад назви"
            />
          </label>
        </div>

        {/* ── Year / Audience / Romance type ── */}
        <div className={styles.grid3}>
          <label className={styles.field}>
            <span className={styles.label}>Рік</span>
            <input
              className={styles.input}
              type="number"
              min="1900"
              max="2030"
              value={form.year}
              onChange={e => set('year', e.target.value)}
              placeholder="2024"
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Аудиторія</span>
            <select className={styles.select} value={form.targetAudience} onChange={e => set('targetAudience', e.target.value as 'women' | 'men')}>
              <option value="women">Жінки</option>
              <option value="men">Чоловіки</option>
            </select>
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Тип романсу</span>
            <select className={styles.select} value={form.romanceType} onChange={e => set('romanceType', e.target.value as 'mf' | 'mm' | 'ff')}>
              <option value="mf">Ч/Ж</option>
              <option value="mm">Ч/Ч (M/M)</option>
              <option value="ff">Ж/Ж (F/F)</option>
            </select>
          </label>
        </div>

        {/* ── Description ── */}
        <label className={styles.field}>
          <span className={styles.label}>Опис</span>
          <textarea
            className={styles.textarea}
            rows={4}
            value={form.description}
            onChange={e => set('description', e.target.value)}
            placeholder="Короткий синопсис: хто такі герої, яка центральна напруга, що робить цей твір унікальним..."
          />
        </label>

        {/* ── Hero ── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Герой</div>
          <div className={styles.grid3}>
            <label className={styles.field}>
              <span className={styles.label}>Ім'я</span>
              <input className={styles.input} value={form.heroName} onChange={e => set('heroName', e.target.value)} placeholder="Ім'я персонажа" />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Архетип</span>
              <select className={styles.select} value={form.heroArchetype} onChange={e => { set('heroArchetype', e.target.value); set('heroSubclass', '') }}>
                <option value="">— не вибрано —</option>
                {heroes.map(([id, arch]) => <option key={id} value={id}>{arch.icon} {arch.name}</option>)}
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Підклас</span>
              <select className={styles.select} value={form.heroSubclass} onChange={e => set('heroSubclass', e.target.value)} disabled={!form.heroArchetype}>
                <option value="">— не вибрано —</option>
                {heroSubclasses.map(([id, sub]) => <option key={id} value={id}>{sub.name}</option>)}
              </select>
            </label>
          </div>
        </div>

        {/* ── Heroine ── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Героїня / Герой 2</div>
          <div className={styles.grid3}>
            <label className={styles.field}>
              <span className={styles.label}>Ім'я</span>
              <input className={styles.input} value={form.heroineName} onChange={e => set('heroineName', e.target.value)} placeholder="Ім'я персонажа" />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Архетип</span>
              <select className={styles.select} value={form.heroineArchetype} onChange={e => { set('heroineArchetype', e.target.value); set('heroineSubclass', '') }}>
                <option value="">— не вибрано —</option>
                {heroines.map(([id, arch]) => <option key={id} value={id}>{arch.icon} {arch.name}</option>)}
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Підклас</span>
              <select className={styles.select} value={form.heroineSubclass} onChange={e => set('heroineSubclass', e.target.value)} disabled={!form.heroineArchetype}>
                <option value="">— не вибрано —</option>
                {heroineSubclasses.map(([id, sub]) => <option key={id} value={id}>{sub.name}</option>)}
              </select>
            </label>
          </div>
        </div>

        {/* ── Tropes ── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            Тропи {form.tropes.length > 0 && <span className={styles.badge}>{form.tropes.length}</span>}
          </div>
          <div className={styles.chipGrid}>
            {tropes.map(([id, trope]) => (
              <button key={id} type="button"
                className={`${styles.chip} ${form.tropes.includes(id) ? styles.chipActive : ''}`}
                onClick={() => toggleTrope(id)}
              >{trope.icon} {trope.name}</button>
            ))}
          </div>
        </div>

        {/* ── Settings ── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            Сеттінг {form.settings.length > 0 && <span className={styles.badge}>{form.settings.length}</span>}
          </div>
          <div className={styles.chipGrid}>
            {settings.map(([id, meta]) => (
              <button key={id} type="button"
                className={`${styles.chip} ${form.settings.includes(id) ? styles.chipActive : ''}`}
                onClick={() => toggleSetting(id)}
              >{meta.icon} {meta.name}</button>
            ))}
          </div>
        </div>

        {/* ── Actions ── */}
        <div className={styles.actions}>
          {submitted && (
            <span className={styles.savedMsg}>
              ✓ Відкрито GitHub Issues! Заповни і відправ форму там.
            </span>
          )}
          <button className={styles.saveBtn} onClick={handleSubmit} disabled={!form.title.trim()}>
            Запропонувати до бази →
          </button>
        </div>
      </div>

      {/* ── How it works ── */}
      <div className={styles.howItWorks}>
        <h2 className={styles.customListTitle}>Як це працює</h2>
        <div className={styles.steps}>
          <div className={styles.step}>
            <span className={styles.stepNum}>1</span>
            <div>
              <strong>Заповни форму</strong>
              <p>Введи назву, рік, архетипи героїв, тропи та сеттінг.</p>
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>2</span>
            <div>
              <strong>Натисни «Запропонувати»</strong>
              <p>Відкриється GitHub Issues з усіма даними вже заповненими у зручному форматі.</p>
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>3</span>
            <div>
              <strong>Підтверди відправку на GitHub</strong>
              <p>Клікни «Submit new issue» — ми отримаємо сповіщення.</p>
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>4</span>
            <div>
              <strong>Чекай на додавання</strong>
              <p>Після перевірки твір з'явиться в базі для всіх користувачів.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
