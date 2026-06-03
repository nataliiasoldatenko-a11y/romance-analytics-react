import { BriefingData } from './exportBriefing'
import { SoulState } from '../types/index'
import { getBeatSheet, Beat, Act } from '../data/beatSheets'
import { BEAT_SCENE_MAP } from '../data/beatSceneMap'

// ─── Soul field metadata ───────────────────────────────────────────────────────

interface SoulMeta { key: keyof SoulState; question: string; hint: string }

const SOUL_ART: SoulMeta[] = [
  { key: 'paradox',        question: 'В чому парадокс цієї історії?',                hint: 'Парадокс — це «не так, як завжди». Кожна сильна романтична історія містить несподіваний поворот.' },
  { key: 'audiencePain',   question: 'Який біль глядача?',                           hint: 'Що болить у реального глядача, і як ця історія до цього болю звертається?' },
  { key: 'lovableHero',    question: 'За що глядач полюбить любовний інтерес?',      hint: 'Конкретний момент або вчинок — не «він красивий», а чому саме він.' },
  { key: 'trueTheme',      question: 'Про що насправді ця історія?',                 hint: 'Не сюжет — а тема. Починай з: «Ця історія про те, що...»' },
  { key: 'characterLie',   question: 'У що герої вірять неправильно?',               hint: 'Хибне переконання кожного. Конфлікт — зіткнення цих брехень.' },
  { key: 'loveCost',       question: 'Яку ціну платять за кохання?',                 hint: 'Без ціни — немає ставок. Кар\'єра, родина, власна ідентичність — що конкретно?' },
  { key: 'memorableScene', question: 'Яка сцена, яку глядач перекаже другу?',        hint: 'Не фінал і не поцілунок — та одна дивна, точна, несподівана сцена.' },
]

const SOUL_BIZ: SoulMeta[] = [
  { key: 'uvp',            question: 'Яка UVP серіалу?',                             hint: 'Одне речення, що відрізняє цей проєкт від усіх інших романтичних серіалів.' },
  { key: 'targetAudience', question: 'Хто цільова аудиторія?',                       hint: 'Вік, стать, платформа, звички перегляду.' },
  { key: 'comps',          question: 'Які схожі успішні проєкти?',                   hint: '«Це як X зустрічає Y» — для розуміння комерційного потенціалу.' },
  { key: 'whyNow',         question: 'Чому зараз?',                                  hint: 'Який культурний момент або тренд ця історія вловлює?' },
  { key: 'pilotHook',      question: 'Який хук першої серії?',                       hint: 'Що змусить глядача не вимикати після пілоту?' },
]

// ─── Markdown helpers ─────────────────────────────────────────────────────────

const nl  = '\n'
const nl2 = '\n\n'
const hr  = '\n\n---\n\n'

function h1(t: string)  { return `# ${t}${nl2}` }
function h2(t: string)  { return `## ${t}${nl2}` }
function h3(t: string)  { return `### ${t}${nl2}` }
function h4(t: string)  { return `#### ${t}${nl2}` }
function h5(t: string)  { return `##### ${t}${nl2}` }

function bold(t: string)         { return `**${t}**` }
function italic(t: string)       { return `*${t}*` }
function code(t: string)         { return `\`${t}\`` }
function blockquote(t: string)   { return `> ${t}${nl2}` }
function li(t: string)           { return `- ${t}${nl}` }
function check(t: string)        { return `- [ ] ${t}${nl}` }
function num(n: number, t: string) { return `${n}. ${t}${nl}` }
function badge(t: string)        { return `\`${t}\`` }
function tags(arr: string[])     { return arr.map(badge).join(' ') }
function kv(k: string, v: string) { return `- ${bold(k + ':')} ${v}${nl}` }

// ─── Main export ──────────────────────────────────────────────────────────────

export async function generateSynopsisPrompt(data: BriefingData): Promise<void> {
  const {
    heroArch, heroineArch,
    heroProfile, heroineProfile,
    heroCharacter, heroineCharacter,
    tropeObj, trope,
    settingObj, customSetting, setting,
    heroAllies, heroAntagonists,
    heroineAllies, heroineAntagonists,
    allyArchetypes, antagonistArchetypes,
    soul, matchPct,
    refEntry,
  } = data

  const customSettingVal = customSetting ?? ''
  const allSoulFields   = [...SOUL_ART, ...SOUL_BIZ]
  const emptyFields     = allSoulFields.filter(f => !soul[f.key]?.trim())
  const hasEmptyFields  = emptyFields.length > 0
  // Steps: [1: fill gaps?] → brief → study&plan → write → check
  const fillStep    = hasEmptyFields ? 1 : 0
  const briefStep   = fillStep + 1
  const studyStep   = fillStep + 2
  const writeStep   = fillStep + 3
  const checkStep   = fillStep + 4
  const stepNum     = briefStep  // legacy alias used below

  let md = ''

  // ── TITLE ─────────────────────────────────────────────────────────────────
  md += h1('ПРОМТ ДЛЯ НАПИСАННЯ СИНОПСИСУ')
  md += `${bold(heroArch.icon + ' ' + heroArch.name + '  ×  ' + heroineArch.icon + ' ' + heroineArch.name)}${nl2}`
  md += hr

  // ── SKILL INVOCATION ──────────────────────────────────────────────────────
  md += blockquote(
    `🔔 ${bold('ПЕРШИЙ КРОК:')} виклич скіл \`/synopsis-generator\` — він встановлює режим написання синопсисів і є обов'язковим для цього завдання.`
  )
  md += hr

  // ── RULES ─────────────────────────────────────────────────────────────────
  md += h2('⚠️ Правила роботи з цим брифом')
  md += li(bold('КРАЩЕ НЕ НАПИСАТИ НІЧОГО, НІЖ ВИДАТИ ПОГАНИЙ СИНОПСИС.') + ' Якщо матеріалу недостатньо або щось незрозуміло — ПИТАЙ.')
  md += li(bold('НЕ ПОЧИНАЙ ПИСАТИ БЕЗ ПЛАНУВАННЯ.') + ' Спочатку вивчи всі матеріали, склади план — і лише тоді пиши.')
  md += li('Бриф має найвищий пріоритет. Слідуй йому максимально точно.')
  md += li('Власні додавання — лише там, де бриф мовчить. Найнижчий пріоритет.')
  md += li(bold('Імена персонажів — НЕ українські. Вигадай самостійно.'))
  md += li('Референсні персонажі (Дарсі, Бенет тощо) — ТІЛЬКИ приклади архетипів. У синопсисі нові персонажі з новими іменами і деталями.')
  if (refEntry) {
    md += li(bold(`Є референс: «${refEntry.title}» (${refEntry.year ?? ''}). Це НЕ номінальний референс — вивчи його детально, не шкодуючи часу. Використай його структуру, динаміку та емоційні удари як основу для побудови цієї нової історії.`))
  }
  md += hr

  // ── STEP 1: Fill empty soul fields ────────────────────────────────────────
  if (hasEmptyFields) {
    md += h2(`КРОК ${fillStep}: Заповни пропуски брифу *(перед написанням)*`)
    md += `Перш ніж писати синопсис, дай стислі відповіді (1–3 речення) на кожне питання нижче. Це частина твоєї роботи — не пропускай.${nl2}`
    emptyFields.forEach((f, i) => {
      md += h4(`${i + 1}. ${f.question}`)
      md += italic(f.hint) + nl2
    })
    md += `Після відповідей підтверди одним реченням, що розумієш суть цієї конкретної історії.${nl2}`
    md += hr
  }

  // ── STEP N: Brief ──────────────────────────────────────────────────────────
  md += h2(`КРОК ${briefStep}: Бриф проекту`)
  md += `${bold(heroArch.icon + ' ' + heroArch.name + '  ×  ' + heroineArch.icon + ' ' + heroineArch.name)}   ${italic('перетинання в базі референсів: ' + matchPct + '%')}${nl2}`
  md += hr

  // ── HERO ──────────────────────────────────────────────────────────────────
  md += h3(`${heroArch.icon} ГЕРОЙ — ${heroArch.name}`)
  md += heroArch.description + nl2
  md += bold('Ключові риси:') + ' ' + tags(heroArch.traits) + nl
  md += bold('Манера мовлення:') + ' ' + heroArch.speechPattern + nl2

  // Hero subclasses
  const heroSubclasses = Object.values(heroArch.subclasses ?? {})
  if (heroSubclasses.length > 0) {
    md += h5('Підвиди архетипу:')
    heroSubclasses.forEach(s => {
      md += `- ${bold(s.name)} — ${s.description}${nl}`
    })
    md += nl
  }

  if (heroProfile) {
    md += h5('Психологічний профіль:')
    md += kv('Рана',    heroProfile.wound)
    md += kv('Бажання', heroProfile.desire)
    md += kv('Страх',   heroProfile.fear)
    md += kv('Дуга',    heroProfile.arc)
    md += nl
  }

  if (heroCharacter) {
    md += h5(`Референсний персонаж ${italic('(ТІЛЬКИ ПРИКЛАД архетипу)')} — ${heroCharacter.fullName}`)
    md += blockquote(`«${heroCharacter.tagline}»`)
    if (heroCharacter.appearance)          md += kv('Зовнішність/образ',    heroCharacter.appearance)
    if (heroCharacter.origin)              md += kv('Походження',           heroCharacter.origin)
    md += kv('Рана',                                                         heroCharacter.psychProfile.wound)
    md += kv('Бажання',                                                      heroCharacter.psychProfile.desire)
    md += kv('Страх',                                                        heroCharacter.psychProfile.fear)
    if (heroCharacter.internalConflict)    md += kv('Внутрішній конфлікт',  heroCharacter.internalConflict)
    if (heroCharacter.behaviorMethodology) md += kv('Поведінкова методологія', heroCharacter.behaviorMethodology)
    md += kv('Дуга',                                                         heroCharacter.arc)
    if (heroCharacter.whyAlive)            md += kv('Чому він живий у серці глядача', heroCharacter.whyAlive)
    if (heroCharacter.potentialAllies)     md += kv('Потенційні союзники',   heroCharacter.potentialAllies)
    if (heroCharacter.potentialAntagonists) md += kv('Потенційні антагоністи', heroCharacter.potentialAntagonists)
    if (heroCharacter.knownCarriers && heroCharacter.knownCarriers.length > 0) {
      md += bold('Відомі носії цього архетипу:') + ' ' +
        heroCharacter.knownCarriers.map(k => `${k.name} (${k.work})`).join(', ') + nl
    }
    md += nl + italic('↑ Деталі показують глибину архетипу — в синопсисі нові персонажі з новими іменами і деталями.') + nl2
  }

  // Hero allies / antagonists (FULL CARDS)
  if (heroAllies.length > 0 || heroAntagonists.length > 0) {
    md += h4('Оточення героя')
    if (heroAllies.length > 0) {
      md += h5('🤝 Союзники:')
      heroAllies.forEach(id => {
        const a = allyArchetypes[id]
        if (!a) return
        md += `**${a.icon} ${a.name}**${nl}`
        md += a.description + nl
        md += bold('Риси:') + ' ' + tags(a.traits) + nl
        md += bold('Манера мовлення:') + ' ' + a.speechPattern + nl
        const subs = Object.values(a.subclasses ?? {})
        if (subs.length > 0) {
          md += bold('Ролі/підвиди:') + ' ' + subs.map(s => `${s.name} — ${s.description}`).join('; ') + nl
        }
        md += nl
      })
    }
    if (heroAntagonists.length > 0) {
      md += h5('⚔️ Антагоністи:')
      heroAntagonists.forEach(id => {
        const a = antagonistArchetypes[id]
        if (!a) return
        md += `**${a.icon} ${a.name}**${nl}`
        md += a.description + nl
        md += bold('Риси:') + ' ' + tags(a.traits) + nl
        md += bold('Манера мовлення:') + ' ' + a.speechPattern + nl
        const subs = Object.values(a.subclasses ?? {})
        if (subs.length > 0) {
          md += bold('Підвиди:') + ' ' + subs.map(s => `${s.name} — ${s.description}`).join('; ') + nl
        }
        md += nl
      })
    }
  }

  md += hr

  // ── HEROINE ───────────────────────────────────────────────────────────────
  md += h3(`${heroineArch.icon} ГЕРОЇНЯ — ${heroineArch.name}`)
  md += heroineArch.description + nl2
  md += bold('Ключові риси:') + ' ' + tags(heroineArch.traits) + nl
  md += bold('Манера мовлення:') + ' ' + heroineArch.speechPattern + nl2

  const heroineSubclasses = Object.values(heroineArch.subclasses ?? {})
  if (heroineSubclasses.length > 0) {
    md += h5('Підвиди архетипу:')
    heroineSubclasses.forEach(s => {
      md += `- ${bold(s.name)} — ${s.description}${nl}`
    })
    md += nl
  }

  if (heroineProfile) {
    md += h5('Психологічний профіль:')
    md += kv('Рана',    heroineProfile.wound)
    md += kv('Бажання', heroineProfile.desire)
    md += kv('Страх',   heroineProfile.fear)
    md += kv('Дуга',    heroineProfile.arc)
    md += nl
  }

  if (heroineCharacter) {
    md += h5(`Референсний персонаж ${italic('(ТІЛЬКИ ПРИКЛАД архетипу)')} — ${heroineCharacter.fullName}`)
    md += blockquote(`«${heroineCharacter.tagline}»`)
    if (heroineCharacter.appearance)          md += kv('Зовнішність/образ',    heroineCharacter.appearance)
    if (heroineCharacter.origin)              md += kv('Походження',           heroineCharacter.origin)
    md += kv('Рана',                                                            heroineCharacter.psychProfile.wound)
    md += kv('Бажання',                                                         heroineCharacter.psychProfile.desire)
    md += kv('Страх',                                                           heroineCharacter.psychProfile.fear)
    if (heroineCharacter.internalConflict)    md += kv('Внутрішній конфлікт',  heroineCharacter.internalConflict)
    if (heroineCharacter.behaviorMethodology) md += kv('Поведінкова методологія', heroineCharacter.behaviorMethodology)
    md += kv('Дуга',                                                            heroineCharacter.arc)
    if (heroineCharacter.whyAlive)            md += kv('Чому вона жива у серці глядача', heroineCharacter.whyAlive)
    if (heroineCharacter.potentialAllies)     md += kv('Потенційні союзники',   heroineCharacter.potentialAllies)
    if (heroineCharacter.potentialAntagonists) md += kv('Потенційні антагоністи', heroineCharacter.potentialAntagonists)
    if (heroineCharacter.knownCarriers && heroineCharacter.knownCarriers.length > 0) {
      md += bold('Відомі носії цього архетипу:') + ' ' +
        heroineCharacter.knownCarriers.map(k => `${k.name} (${k.work})`).join(', ') + nl
    }
    md += nl + italic('↑ Деталі показують глибину архетипу — в синопсисі нові персонажі з новими іменами і деталями.') + nl2
  }

  // Heroine allies / antagonists (FULL CARDS)
  if (heroineAllies.length > 0 || heroineAntagonists.length > 0) {
    md += h4('Оточення героїні')
    if (heroineAllies.length > 0) {
      md += h5('🤝 Союзники:')
      heroineAllies.forEach(id => {
        const a = allyArchetypes[id]
        if (!a) return
        md += `**${a.icon} ${a.name}**${nl}`
        md += a.description + nl
        md += bold('Риси:') + ' ' + tags(a.traits) + nl
        md += bold('Манера мовлення:') + ' ' + a.speechPattern + nl
        const subs = Object.values(a.subclasses ?? {})
        if (subs.length > 0) {
          md += bold('Ролі/підвиди:') + ' ' + subs.map(s => `${s.name} — ${s.description}`).join('; ') + nl
        }
        md += nl
      })
    }
    if (heroineAntagonists.length > 0) {
      md += h5('⚔️ Антагоністи:')
      heroineAntagonists.forEach(id => {
        const a = antagonistArchetypes[id]
        if (!a) return
        md += `**${a.icon} ${a.name}**${nl}`
        md += a.description + nl
        md += bold('Риси:') + ' ' + tags(a.traits) + nl
        md += bold('Манера мовлення:') + ' ' + a.speechPattern + nl
        const subs = Object.values(a.subclasses ?? {})
        if (subs.length > 0) {
          md += bold('Підвиди:') + ' ' + subs.map(s => `${s.name} — ${s.description}`).join('; ') + nl
        }
        md += nl
      })
    }
  }

  md += hr

  // ── TROPE ─────────────────────────────────────────────────────────────────
  if (tropeObj) {
    md += h3(`${tropeObj.icon} КОНФЛІКТ — ${tropeObj.name}`)
    md += tropeObj.description + nl2
    md += bold('Ключові маркери:') + ' ' + tags(tropeObj.markers) + nl2
    if (tropeObj.checklist && tropeObj.checklist.length > 0) {
      md += bold('Перелік обов\'язкових сцен/моментів тропу:') + nl
      tropeObj.checklist.forEach(c => { md += li(c) })
      md += nl
    }

    // ── BEAT SHEET ────────────────────────────────────────────────────────
    const beats     = getBeatSheet(trope)
    const sceneMap  = trope ? (BEAT_SCENE_MAP[trope] ?? {}) : {}
    const oblCount  = Object.values(sceneMap).flat().length

    const ACT_LABELS: Record<Act, string> = {
      act1:  'АКТ 1',
      act2a: 'АКТ 2A',
      mid:   'МІД-ПОІНТ',
      act2b: 'АКТ 2B',
      act3:  'АКТ 3',
    }
    const ACT_ORDER: Act[] = ['act1', 'act2a', 'mid', 'act2b', 'act3']

    md += h4(`Beat Sheet — ${beats.length} битів · ${oblCount} обов'язкових сцен`)

    // group by act
    const byAct: Partial<Record<Act, Beat[]>> = {}
    beats.forEach(b => { (byAct[b.act] ??= []).push(b) })

    ACT_ORDER.forEach(act => {
      const group = byAct[act]
      if (!group) return
      md += h5(ACT_LABELS[act])
      group.forEach(b => {
        const oblScenes = sceneMap[b.id] ?? []
        const tension   = '🔥'.repeat(b.tension) + '·'.repeat(5 - b.tension)
        md += `**${b.name}** *(~${b.position}%)* ${tension}${nl}`
        md += `> ${b.hint}${nl}`
        if (oblScenes.length > 0) {
          oblScenes.forEach(s => { md += `  - 🎬 ${bold('Обов\'язкова сцена:')} ${s}${nl}` })
        }
        md += nl
      })
    })

    md += hr
  }

  // ── SETTING ───────────────────────────────────────────────────────────────
  if (settingObj) {
    md += h3(`${settingObj.icon} СЕТТІНГ — ${settingObj.name}`)
    md += settingObj.description + nl2
    md += bold('Маркери присутності сеттінгу в кожній сцені:') + nl
    settingObj.markers.forEach(m => { md += li(m) })
    md += nl
    md += italic('Сеттінг — не фон, він діє. Кожна сцена має дихати цим світом.')  + nl2
    md += hr
  } else if (setting === '__custom__' && customSettingVal) {
    md += h3('✏️ СЕТТІНГ — власний варіант')
    md += customSettingVal + nl2
    md += hr
  }

  // ── REFERENCE ENTRY ───────────────────────────────────────────────────────
  if (refEntry) {
    md += h3(`📽️ РЕФЕРЕНС — «${refEntry.title}»${refEntry.year ? ` (${refEntry.year})` : ''}`)
    md += `${bold('Тип:')} ${refEntry.type === 'film' ? 'Фільм/серіал' : 'Книга'}${nl}`
    if (refEntry.titleUa && refEntry.titleUa !== refEntry.title) {
      md += `${bold('Назва UA:')} ${refEntry.titleUa}${nl}`
    }
    if (refEntry.description) md += nl + refEntry.description + nl2
    if (refEntry.heroName || refEntry.heroineName) {
      md += bold('Персонажі у референсі:') + nl
      if (refEntry.heroName)    md += `- Герой: ${refEntry.heroName}${refEntry.heroArchetype ? ` (${refEntry.heroArchetype}${refEntry.heroSubclass ? ', ' + refEntry.heroSubclass : ''})` : ''}${nl}`
      if (refEntry.heroineName) md += `- Героїня: ${refEntry.heroineName}${refEntry.heroineArchetype ? ` (${refEntry.heroineArchetype}${refEntry.heroineSubclass ? ', ' + refEntry.heroineSubclass : ''})` : ''}${nl}`
      md += nl
    }
    if (refEntry.tropes && refEntry.tropes.length > 0) {
      md += bold('Тропи референсу:') + ' ' + tags(refEntry.tropes) + nl
    }
    if (refEntry.settings && refEntry.settings.length > 0) {
      md += bold('Сеттінги референсу:') + ' ' + tags(refEntry.settings) + nl
    }
    md += nl
    md += `> ${bold('ЯК ВИКОРИСТОВУВАТИ РЕФЕРЕНС:')} Вивчи цей твір детально — його структуру, темп, емоційні удари, динаміку між героями. Запозич архітектуру, але НЕ деталі: нові персонажі, нові імена, нова конкретика. Питання, яке треба поставити собі: «Яке відчуття дає цей референс глядачу? Як відтворити це відчуття в новій історії?»${nl2}`
    md += hr
  }

  // ── SOUL ──────────────────────────────────────────────────────────────────
  md += h3('💜 ДУША ІСТОРІЇ')

  const artFilled = SOUL_ART.filter(f => soul[f.key]?.trim())
  const bizFilled = SOUL_BIZ.filter(f => soul[f.key]?.trim())

  if (artFilled.length > 0) {
    md += h4('🎭 Художня основа')
    artFilled.forEach(f => {
      md += kv(f.question, soul[f.key]!)
    })
    md += nl
  }

  if (bizFilled.length > 0) {
    md += h4('💼 Бізнес-основа')
    bizFilled.forEach(f => {
      md += kv(f.question, soul[f.key]!)
    })
    md += nl
  }

  if (emptyFields.length > 0) {
    md += italic(`⚠️ Незаповнені поля (відповіді дав у Кроці 1): ${emptyFields.map(f => f.question).join(' / ')}`) + nl2
  }

  md += hr

  // ── STUDY & PLAN ──────────────────────────────────────────────────────────
  md += h2(`КРОК ${studyStep}: Вивчи матеріали і склади план *(ПЕРЕД написанням)*`)
  md += `${bold('НЕ ПИШИ СИНОПСИС, ПОКИ НЕ ВИКОНАЄШ ЦЕЙ КРОК.')} Витрать стільки часу, скільки потрібно. Краще більше планування — ніж поганий синопсис.${nl2}`

  md += h4('Що вивчити:')
  md += li('Перечитай ВЕСЬ бриф зверху донизу — архетипи, профілі, оточення, сеттінг, троп, beat sheet, душу.')
  if (refEntry) {
    md += li(bold(`Детально вивчи референс «${refEntry.title}»`) + ' — його структуру по актах, темп, характери, ключові емоційні удари. Як він будується? Де напруга? Чому він чіпляє?')
  }
  md += li('Зафіксуй: як рана кожного персонажа конфліктує з іншим? Де їхні брехні зіткнуться?')
  md += li('Подумай, як сеттінг бере активну участь у кожній ключовій сцені.')
  md += li('Простеж beat sheet — де в твоїй конкретній історії розміщений кожен бит?')
  md += nl

  md += h4('Що написати у плані (виведи явно, перед синопсисом):')
  md += num(1, bold('Імена персонажів') + ' — придумай всім НЕ-українські імена.')
  md += num(2, bold('Центральне питання') + ' — одне речення: «Чи зможуть [ім\'я] і [ім\'я] подолати [перешкода] і бути разом?»')
  md += num(3, bold('Ключовий конфлікт') + ' — у чому точно полягає їхній конфлікт (рана + брехня + ставки)?')
  md += num(4, bold('Схема по актах') + ' — 5–7 речень: що відбувається в кожному акті.')
  md += num(5, bold('3 найсильніші сцени') + ' — які сцени будуть найбільш емоційно потужними і чому?')
  if (refEntry) {
    md += num(6, bold(`Що береш з «${refEntry.title}»`) + ' — конкретно: яку структуру/прийом/динаміку запозичуєш?')
  }
  md += nl

  md += blockquote('Тільки після того, як план написано і ти впевнений у ньому — переходь до наступного кроку.')
  md += hr

  // ── STEP N+1: Write synopsis via skill ────────────────────────────────────
  md += h2(`КРОК ${writeStep}: Напиши синопсис`)
  md += blockquote(`Виклич скіл \`/synopsis-generator\` — він вже знає всі правила формату, структуру, формулу сцен і чого не можна. Не пояснюй йому нічого зайвого. Просто передай йому заявку, сформовану з цього брифу.`)

  md += h4('Що передати скілу як заявку:')
  md += num(1, bold('Логлайн') + ' — сформуй 2–3 речення з даних брифу: хто героїня, куди потрапляє, хто лав-інтерест, центральний конфлікт.')
  md += num(2, bold('Картки персонажів') + ' — для кожного: НЕ-українське ім\'я (вигадай сам), вік, ціль, мотивація, конфлікт, характер. Персонажі нові — але побудовані на архетипах, ранах, дугах і поведінковій методології з брифу.')
  md += num(3, bold('Тропи') + ' — взяти з брифу + додати специфічні для цієї конкретної пари.')
  md += num(4, bold('Сеттінг') + ' — назва + маркери присутності сеттінгу з брифу.')
  md += num(5, bold('Ключові події') + ' — схема по актах зі Кроку планування.')
  if (refEntry) {
    md += num(6, bold(`Референс «${refEntry.title}»`) + ' — що саме запозичуєш (зі Кроку планування).')
  }
  md += nl

  md += h4('🔥 Критичні вимоги до стилю (передай скілу):')
  md += li('⚡ ' + bold('РИТМ') + ' — події мають НЕСТИСЬ. Кожна сцена — дія. Не камерна історія двох.')
  md += li('🎬 ' + bold('СЕТТІНГ ЖИВЕ В КОЖНІЙ СЦЕНІ') + ' — якщо шоу-бізнес, у кожній сцені є мікрофони, камери, фани, скандали. Сеттінг — дійова особа.')
  md += li('✂️ ' + bold('«КАТ.» — МІНІМУМ') + ' — нова сцена просто починається, без ремарки місця, без кліше.')
  md += li('💎 ' + bold('КОНЦЕНТРАЦІЯ') + ' — жодного речення-наповнювача. Кожне речення рухає сюжет або відносини.')
  md += li('🚫 ' + bold('НУЛЬ ПРЯМОЇ ЕКСПОЗИЦІЇ') + ' — передісторія тільки під час дії: конфлікту, погоні, ховання. Не монолог у тиші.')
  md += nl

  md += hr

  // ── STEP N+2: Checklist ────────────────────────────────────────────────────
  md += h2(`КРОК ${checkStep}: Перевір синопсис (чекліст)`)
  md += `Після написання перевір КОЖЕН пункт. Постав ✅ або ❌. Якщо є ❌ — виправ і перепиши відповідні сцени.${nl2}`

  // Standard checklist
  md += h3('Стандартний чекліст синопсису')
  md += check('Починається з хукової завʼязки — без розкачки, без побуту?')
  md += check('Є фізичний контакт у ключових сценах?')
  md += check('Любовний конфлікт присутній у різних формах протягом усього синопсису?')
  md += check('Є ритм «зближення → переривання»?')
  md += check('Є антагоністи з обох боків (і чоловічий, і жіночий)?')
  md += check('Є ключове очікування — глядач знає щось, чого не знають герої?')
  md += check('Є емоційний вибух героїні?')
  md += check('Кожна сцена рухає сюжет або відносини?')
  md += check('Немає води, загальних описів, авторських коментарів?')
  md += nl

  // Brief checklist
  md += h3('Чекліст брифу')

  // Hero psych
  if (heroProfile) {
    md += h4(`Герой — ${heroArch.name}:`)
    md += check(`Рана героя активується в сюжеті: «${heroProfile.wound}»?`)
    md += check(`Бажання героя відображено: «${heroProfile.desire}»?`)
    md += check(`Страх героя є реальною перешкодою: «${heroProfile.fear}»?`)
    md += check(`Дуга героя виконується: «${heroProfile.arc}»?`)
    md += nl
  }
  if (heroCharacter) {
    md += h5(`Персонаж-референс (${heroCharacter.name}) відображений у новому герої:`)
    md += check(`Рана: «${heroCharacter.psychProfile.wound}»?`)
    md += check(`Страх: «${heroCharacter.psychProfile.fear}»?`)
    md += check(`Дуга: «${heroCharacter.arc}»?`)
    md += nl
  }

  // Heroine psych
  if (heroineProfile) {
    md += h4(`Героїня — ${heroineArch.name}:`)
    md += check(`Рана героїні активується в сюжеті: «${heroineProfile.wound}»?`)
    md += check(`Бажання героїні відображено: «${heroineProfile.desire}»?`)
    md += check(`Страх героїні є реальною перешкодою: «${heroineProfile.fear}»?`)
    md += check(`Дуга героїні виконується: «${heroineProfile.arc}»?`)
    md += nl
  }
  if (heroineCharacter) {
    md += h5(`Персонаж-референс (${heroineCharacter.name}) відображений у новій героїні:`)
    md += check(`Рана: «${heroineCharacter.psychProfile.wound}»?`)
    md += check(`Страх: «${heroineCharacter.psychProfile.fear}»?`)
    md += check(`Дуга: «${heroineCharacter.arc}»?`)
    md += nl
  }

  // Entourage checklist — full names + descriptions
  if (heroAllies.length > 0 || heroAntagonists.length > 0) {
    md += h4('Оточення героя:')
    heroAllies.forEach(id => {
      const a = allyArchetypes[id]
      if (a) md += check(`Союзник «${a.icon} ${a.name}» виконує свою функцію: ${a.description.split('.')[0]}?`)
    })
    heroAntagonists.forEach(id => {
      const a = antagonistArchetypes[id]
      if (a) md += check(`Антагоніст «${a.icon} ${a.name}» активно перешкоджає: ${a.description.split('.')[0]}?`)
    })
    md += nl
  }

  if (heroineAllies.length > 0 || heroineAntagonists.length > 0) {
    md += h4('Оточення героїні:')
    heroineAllies.forEach(id => {
      const a = allyArchetypes[id]
      if (a) md += check(`Союзник «${a.icon} ${a.name}» виконує свою функцію: ${a.description.split('.')[0]}?`)
    })
    heroineAntagonists.forEach(id => {
      const a = antagonistArchetypes[id]
      if (a) md += check(`Антагоніст «${a.icon} ${a.name}» активно перешкоджає: ${a.description.split('.')[0]}?`)
    })
    md += nl
  }

  // Trope checklist
  if (tropeObj) {
    md += h4(`Троп «${tropeObj.icon} ${tropeObj.name}»:`)
    md += check(`Ключові маркери тропу присутні: ${tropeObj.markers.map(m => `«${m}»`).join(', ')}?`)
    if (tropeObj.checklist && tropeObj.checklist.length > 0) {
      tropeObj.checklist.forEach(c => { md += check(c) })
    }
    md += nl
  }

  // Beat Sheet checklist
  if (tropeObj) {
    const beats    = getBeatSheet(trope)
    const sceneMap = trope ? (BEAT_SCENE_MAP[trope] ?? {}) : {}

    md += h4('Beat Sheet — всі бити присутні?')
    beats.forEach(b => {
      const oblScenes = sceneMap[b.id] ?? []
      md += check(`${bold(b.name)} (~${b.position}%) — ${b.hint.split('.')[0]}?`)
      oblScenes.forEach(s => {
        md += check(`  ↳ ${s}`)
      })
    })
    md += nl
  }

  // Setting checklist
  if (settingObj) {
    md += h4(`Сеттінг «${settingObj.icon} ${settingObj.name}»:`)
    settingObj.markers.forEach(m => {
      md += check(`«${m}» — присутній у сценах?`)
    })
    md += nl
  }

  // Soul checklist
  const soulFilledAll = [...SOUL_ART, ...SOUL_BIZ].filter(f => soul[f.key]?.trim())
  if (soulFilledAll.length > 0) {
    md += h4('Душа історії:')
    soulFilledAll.forEach(f => {
      const val   = soul[f.key]!.trim()
      const short = val.length > 100 ? val.slice(0, 97) + '…' : val
      md += check(`${f.question} → «${short}»`)
    })
    md += nl
  }

  // Reference entry checklist
  if (refEntry) {
    md += h4(`Референс «${refEntry.title}»:`)
    md += check(`Ти написав у плані, що саме береш з «${refEntry.title}» — структуру, прийом або динаміку?`)
    md += check('Емоційне відчуття референсу відчувається в синопсисі?')
    md += check('Жодних прямих копій персонажів або деталей з референсу?')
    md += nl
  }

  // Empty soul fields — answers from Step 1
  if (emptyFields.length > 0) {
    md += h4('Відповіді з Кроку 1 (що вигадав сам):')
    emptyFields.forEach(f => {
      md += check(`${f.question} — твоя відповідь з Кроку 1 відображена в синопсисі?`)
    })
    md += nl
  }

  // ── DOWNLOAD ──────────────────────────────────────────────────────────────
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  const heroName    = heroArch.name.replace(/\s+/g, '-')
  const heroineName = heroineArch.name.replace(/\s+/g, '-')
  a.href     = url
  a.download = `synopsis-prompt-${heroName}-${heroineName}.md`
  a.click()
  URL.revokeObjectURL(url)
}
