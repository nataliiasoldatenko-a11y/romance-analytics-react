import {
  Document, Packer, Paragraph, TextRun,
  AlignmentType, BorderStyle, LevelFormat,
  ShadingType, WidthType,
  Table, TableRow, TableCell,
} from 'docx'
import { Archetype, Trope, Entry, SoulState } from '../types/index'
import { SettingMeta } from '../data/settingsData'
import { CharacterProfile } from '../data/characterProfiles'
import { CharacterCard } from '../data/characterCards'
import { getBeatSheet } from '../data/beatSheets'
import { BEAT_SCENE_MAP } from '../data/beatSceneMap'

export interface BriefingData {
  heroArch: Archetype
  heroineArch: Archetype
  heroProfile: CharacterProfile | null
  heroineProfile: CharacterProfile | null
  tropeObj: Trope | null
  trope: string | null
  settingObj: SettingMeta | null
  refEntry: Entry | null
  matchPct: number
  results: Entry[]
  heroAllies: string[]
  heroAntagonists: string[]
  heroineAllies: string[]
  heroineAntagonists: string[]
  allyArchetypes: Record<string, Archetype>
  antagonistArchetypes: Record<string, Archetype>
  soul: SoulState
  heroCharacter: CharacterCard | null
  heroineCharacter: CharacterCard | null
  customSetting?: string
  setting?: string | null
}

// ─── Colours ─────────────────────────────────────────────────────────────────

const ACCENT  = 'D63384'   // pink
const ACCENT2 = '6C5CE7'   // purple
const MUTED   = '888888'
const SCENE_COLOR = '9B59B6' // purple for obligatory scenes

// ─── Helper builders ─────────────────────────────────────────────────────────

function hr() {
  return new Paragraph({
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'E8E0F5', space: 1 } },
    spacing: { after: 0, before: 0 },
    children: [],
  })
}

function spacer(after = 160) {
  return new Paragraph({ spacing: { after }, children: [] })
}

function label(text: string, color = ACCENT) {
  return new Paragraph({
    spacing: { before: 240, after: 80 },
    children: [new TextRun({ text: text.toUpperCase(), color, bold: true, size: 18, font: 'Arial' })],
  })
}

function body(text: string) {
  return new Paragraph({
    spacing: { after: 120 },
    children: [new TextRun({ text, size: 22, font: 'Arial', color: '333333' })],
  })
}

function traitRow(traits: string[]) {
  const runs: TextRun[] = []
  traits.forEach((t, i) => {
    runs.push(new TextRun({ text: `[${t}]`, size: 20, font: 'Arial', color: ACCENT2 }))
    if (i < traits.length - 1) runs.push(new TextRun({ text: '  ', size: 20, font: 'Arial' }))
  })
  return new Paragraph({ spacing: { after: 120 }, children: runs })
}

function speech(text: string) {
  return new Paragraph({
    spacing: { after: 120 },
    indent: { left: 440 },
    border: { left: { style: BorderStyle.SINGLE, size: 16, color: ACCENT, space: 8 } },
    children: [new TextRun({ text, size: 21, font: 'Arial', color: '555555', italics: true })],
  })
}

function profileSection(profile: CharacterProfile): Paragraph[] {
  const cell = (icon: string, title: string, text: string, borderColor: string) =>
    new TableCell({
      width: { size: 2975, type: WidthType.DXA },
      margins: { top: 100, bottom: 100, left: 120, right: 120 },
      borders: {
        top:    { style: BorderStyle.NONE, size: 0, color: 'auto' },
        bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
        right:  { style: BorderStyle.NONE, size: 0, color: 'auto' },
        left:   { style: BorderStyle.SINGLE, size: 14, color: borderColor, space: 0 },
      },
      shading: { fill: 'F8F4FF', type: ShadingType.CLEAR },
      children: [
        new Paragraph({
          spacing: { after: 60 },
          children: [new TextRun({ text: `${icon}  ${title.toUpperCase()}`, size: 16, bold: true, font: 'Arial', color: MUTED })],
        }),
        new Paragraph({
          children: [new TextRun({ text, size: 20, font: 'Arial', color: '333333' })],
        }),
      ],
    })

  const grid = new Table({
    width: { size: 8925, type: WidthType.DXA },
    columnWidths: [2975, 2975, 2975],
    rows: [
      new TableRow({
        children: [
          cell('🩹', 'Рана',    profile.wound,   '8B5CF6'),
          cell('🌟', 'Бажання', profile.desire,  'D63384'),
          cell('🌑', 'Страх',   profile.fear,    '94A3B8'),
        ],
      }),
    ],
  })

  return [
    label('Психологічний профіль', MUTED),
    grid as unknown as Paragraph,
    new Paragraph({
      spacing: { before: 100, after: 80 },
      indent: { left: 440 },
      border: { left: { style: BorderStyle.SINGLE, size: 16, color: ACCENT, space: 8 } },
      children: [
        new TextRun({ text: 'Дуга: ', size: 20, bold: true, font: 'Arial', color: ACCENT }),
        new TextRun({ text: profile.arc, size: 20, font: 'Arial', color: '333333' }),
      ],
    }),
  ]
}

function archSection(
  arch: Archetype, role: string, color: string, profile: CharacterProfile | null,
  allies: string[], antagonists: string[],
  allyMap: Record<string, Archetype>, antagMap: Record<string, Archetype>,
) {
  return [
    label(`${arch.icon}  ${role}: ${arch.name}`, color),
    body(arch.description),
    label('Ключові риси', MUTED),
    traitRow(arch.traits),
    label('Манера мови', MUTED),
    speech(arch.speechPattern),
    ...(profile ? profileSection(profile) : []),
    ...slotsBlock(allies, antagonists, allyMap, antagMap),
    spacer(80),
    hr(),
  ]
}

// ─── Slots block (allies / antagonists) ──────────────────────────────────────

function slotsBlock(
  allies: string[], antagonists: string[],
  allyMap: Record<string, Archetype>, antagMap: Record<string, Archetype>,
): Paragraph[] {
  if (allies.length === 0 && antagonists.length === 0) return []
  const paras: Paragraph[] = [label('Оточення', MUTED)]

  const renderEntourageCard = (arch: Archetype, color: string) => [
    new Paragraph({
      spacing: { before: 120, after: 40 },
      children: [
        new TextRun({ text: `${arch.icon}  `, size: 22, font: 'Arial' }),
        new TextRun({ text: arch.name, size: 22, bold: true, font: 'Arial', color }),
      ],
    }),
    new Paragraph({
      spacing: { after: 60 },
      indent: { left: 320 },
      children: [new TextRun({ text: arch.description, size: 20, font: 'Arial', color: '555555' })],
    }),
    new Paragraph({
      spacing: { after: 100 },
      indent: { left: 320 },
      children: arch.traits.map((t, i) => new TextRun({
        text: i < arch.traits.length - 1 ? `[${t}]  ` : `[${t}]`,
        size: 18, font: 'Arial', color,
      })),
    }),
  ]

  if (allies.length > 0) {
    paras.push(new Paragraph({
      spacing: { before: 60, after: 40 },
      children: [new TextRun({ text: '🤝  Союзники', size: 19, font: 'Arial', color: ACCENT, bold: true })],
    }))
    for (const id of allies) {
      const a = allyMap[id]
      if (a) paras.push(...renderEntourageCard(a, ACCENT))
    }
  }

  if (antagonists.length > 0) {
    paras.push(new Paragraph({
      spacing: { before: 60, after: 40 },
      children: [new TextRun({ text: '⚔️  Антагоністи', size: 19, font: 'Arial', color: ACCENT2, bold: true })],
    }))
    for (const id of antagonists) {
      const a = antagMap[id]
      if (a) paras.push(...renderEntourageCard(a, ACCENT2))
    }
  }

  return paras
}

// ─── Soul block ───────────────────────────────────────────────────────────────

const SOUL_ART_FIELDS: { key: keyof SoulState; label: string }[] = [
  { key: 'paradox',        label: 'В чому парадокс історії?' },
  { key: 'audiencePain',   label: 'Який біль глядача?' },
  { key: 'lovableHero',    label: 'За що глядач полюбить любовний інтерес?' },
  { key: 'trueTheme',      label: 'Про що насправді ця історія?' },
  { key: 'characterLie',   label: 'У що герої вірять неправильно?' },
  { key: 'loveCost',       label: 'Яку ціну платять за кохання?' },
  { key: 'memorableScene', label: 'Яка сцена, яку глядач перекаже другу?' },
]

const SOUL_BIZ_FIELDS: { key: keyof SoulState; label: string }[] = [
  { key: 'uvp',            label: 'UVP серіалу' },
  { key: 'targetAudience', label: 'Цільова аудиторія' },
  { key: 'comps',          label: 'Схожі успішні проєкти (comps)' },
  { key: 'whyNow',         label: 'Чому зараз?' },
  { key: 'pilotHook',      label: 'Хук першої серії' },
]

function soulDocBlock(soul: SoulState): Paragraph[] {
  const hasArt = SOUL_ART_FIELDS.some(f => soul[f.key]?.trim())
  const hasBiz = SOUL_BIZ_FIELDS.some(f => soul[f.key]?.trim())
  if (!hasArt && !hasBiz) return []

  const paras: Paragraph[] = [spacer(80), label('💜  Душа історії', ACCENT2), hr()]

  const renderField = (lbl: string, val: string) => [
    new Paragraph({
      spacing: { before: 120, after: 40 },
      children: [new TextRun({ text: lbl, size: 19, font: 'Arial', color: MUTED, bold: true })],
    }),
    new Paragraph({
      spacing: { after: 100 },
      indent: { left: 320 },
      children: [new TextRun({ text: val, size: 21, font: 'Arial', color: '333333' })],
    }),
  ]

  if (hasArt) {
    paras.push(label('🎭  Художня основа', ACCENT))
    for (const f of SOUL_ART_FIELDS) {
      const val = soul[f.key]?.trim()
      if (val) paras.push(...renderField(f.label, val))
    }
    paras.push(spacer(80), hr())
  }

  if (hasBiz) {
    paras.push(label('💼  Бізнес-основа', ACCENT2))
    for (const f of SOUL_BIZ_FIELDS) {
      const val = soul[f.key]?.trim()
      if (val) paras.push(...renderField(f.label, val))
    }
    paras.push(spacer(80))
  }

  return paras
}

// ─── Act label names ──────────────────────────────────────────────────────────

const ACT_LABELS: Record<string, string> = {
  act1:  'Акт I',
  act2a: 'Акт II-А',
  mid:   'Середина',
  act2b: 'Акт II-Б',
  act3:  'Акт III',
}
const ACT_ORDER = ['act1', 'act2a', 'mid', 'act2b', 'act3']

function beatSheetBlock(tropeId: string | null): Paragraph[] {
  const beats = getBeatSheet(tropeId)
  const sceneMap = tropeId ? (BEAT_SCENE_MAP[tropeId] ?? {}) : {}
  const paras: Paragraph[] = []

  paras.push(label('Beat Sheet', ACCENT))

  const groups = ACT_ORDER.map(act => ({
    act,
    label: ACT_LABELS[act],
    beats: beats.filter(b => b.act === act),
  })).filter(g => g.beats.length > 0)

  for (const group of groups) {
    // Act header
    paras.push(new Paragraph({
      spacing: { before: 160, after: 60 },
      children: [new TextRun({ text: group.label.toUpperCase(), size: 17, bold: true, font: 'Arial', color: MUTED })],
    }))

    for (const beat of group.beats) {
      const idx = beats.indexOf(beat) + 1
      const scenes = sceneMap[beat.id] ?? []

      // Beat row: "1. Назва (5%)"
      paras.push(new Paragraph({
        spacing: { before: 100, after: 30 },
        children: [
          new TextRun({ text: `${idx}. `, size: 21, bold: true, font: 'Arial', color: '222222' }),
          new TextRun({ text: beat.name, size: 21, bold: true, font: 'Arial', color: '222222' }),
          new TextRun({ text: `  ${beat.position}%`, size: 18, font: 'Arial', color: MUTED }),
        ],
      }))

      // Hint text
      paras.push(new Paragraph({
        spacing: { after: scenes.length ? 30 : 80 },
        indent: { left: 320 },
        children: [new TextRun({ text: beat.hint, size: 20, font: 'Arial', color: '555555', italics: true })],
      }))

      // Obligatory scenes
      for (const scene of scenes) {
        paras.push(new Paragraph({
          spacing: { after: 40 },
          indent: { left: 320 },
          border: { left: { style: BorderStyle.SINGLE, size: 12, color: SCENE_COLOR, space: 6 } },
          children: [
            new TextRun({ text: "Обов'язкова сцена:  ", size: 18, bold: true, font: 'Arial', color: SCENE_COLOR }),
            new TextRun({ text: scene, size: 19, font: 'Arial', color: '444444' }),
          ],
        }))
      }
    }
  }

  paras.push(spacer(80), hr())
  return paras
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function exportBriefing(data: BriefingData): Promise<void> {
  const {
    heroArch, heroineArch, heroProfile, heroineProfile,
    tropeObj, trope, settingObj, refEntry, matchPct, results,
    heroAllies, heroAntagonists, heroineAllies, heroineAntagonists,
    allyArchetypes, antagonistArchetypes, soul,
  } = data
  const date = new Date().toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })

  // ── Title block ──────────────────────────────────────────────────────────────
  const titleBlock = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [new TextRun({ text: 'Брифінг', font: 'Arial', size: 52, bold: true, color: ACCENT })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({ text: `${heroArch.icon} ${heroArch.name}`, font: 'Arial', size: 30, bold: true, color: '222222' }),
        new TextRun({ text: '  ×  ', font: 'Arial', size: 30, color: MUTED }),
        new TextRun({ text: `${heroineArch.icon} ${heroineArch.name}`, font: 'Arial', size: 30, bold: true, color: '222222' }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [new TextRun({ text: date, font: 'Arial', size: 20, color: MUTED })],
    }),
    spacer(160),
    hr(),
    spacer(80),
  ]

  // ── Match percentage ──────────────────────────────────────────────────────────
  const matchBlock = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: `${matchPct}%`, font: 'Arial', size: 72, bold: true, color: ACCENT2 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 0 },
      children: [new TextRun({ text: 'перетинання у проаналізованих творах', font: 'Arial', size: 20, color: MUTED })],
    }),
    spacer(200),
    hr(),
  ]

  // ── Archetypes ────────────────────────────────────────────────────────────────
  const heroBlock = archSection(heroArch, 'Герой', ACCENT, heroProfile, heroAllies, heroAntagonists, allyArchetypes, antagonistArchetypes)
  const heroineBlock = archSection(heroineArch, 'Героїня', ACCENT2, heroineProfile, heroineAllies, heroineAntagonists, allyArchetypes, antagonistArchetypes)

  // ── Summary grid ─────────────────────────────────────────────────────────────
  const summaryParts: string[] = [
    `${heroArch.icon} ${heroArch.name}  ×  ${heroineArch.icon} ${heroineArch.name}`,
  ]
  if (tropeObj) summaryParts.push(`${tropeObj.icon} ${tropeObj.name}`)
  if (settingObj) summaryParts.push(`${settingObj.icon} ${settingObj.name}`)

  const summaryBlock = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 160 },
      children: summaryParts.map((p, i) => [
        new TextRun({ text: p, font: 'Arial', size: 21, color: '444444' }),
        ...(i < summaryParts.length - 1 ? [new TextRun({ text: '    •    ', font: 'Arial', size: 21, color: 'BBBBBB' })] : []),
      ]).flat(),
    }),
    hr(),
  ]

  // ── Trope ─────────────────────────────────────────────────────────────────────
  const tropeBlock: Paragraph[] = []
  if (tropeObj) {
    tropeBlock.push(
      spacer(80),
      label(`${tropeObj.icon}  Троп: ${tropeObj.name}`, ACCENT),
      body(tropeObj.description),
    )
    if (tropeObj.markers?.length) {
      tropeBlock.push(
        label('Ключові маркери', MUTED),
        traitRow(tropeObj.markers),
      )
    }
    tropeBlock.push(spacer(80), hr())
  }

  // ── Beat Sheet ────────────────────────────────────────────────────────────────
  const beatBlock: Paragraph[] = [spacer(80), ...beatSheetBlock(trope)]

  // ── Setting ───────────────────────────────────────────────────────────────────
  const settingBlock: Paragraph[] = []
  if (settingObj) {
    settingBlock.push(
      spacer(80),
      label(`${settingObj.icon}  Сеттінг: ${settingObj.name}`, ACCENT),
      body(settingObj.description),
    )
    if (settingObj.markers?.length) {
      settingBlock.push(
        label('Ключові маркери', MUTED),
        traitRow(settingObj.markers),
      )
    }
    settingBlock.push(spacer(80), hr())
  }

  // ── Pinned reference ──────────────────────────────────────────────────────────
  const pinnedRefBlock: Paragraph[] = []
  if (refEntry) {
    pinnedRefBlock.push(
      spacer(80),
      label('Референс (прикріплений)', ACCENT),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: refEntry.title, font: 'Arial', size: 24, bold: true, color: '222222' }),
          refEntry.year
            ? new TextRun({ text: `  (${refEntry.year})`, font: 'Arial', size: 20, color: MUTED })
            : new TextRun({ text: '' }),
          refEntry.titleUa
            ? new TextRun({ text: `  — ${refEntry.titleUa}`, font: 'Arial', size: 20, color: MUTED, italics: true })
            : new TextRun({ text: '' }),
        ],
      }),
    )
    if (refEntry.heroName || refEntry.heroineName) {
      pinnedRefBlock.push(new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: [refEntry.heroName, refEntry.heroineName].filter(Boolean).join('  ♥  '), font: 'Arial', size: 20, color: ACCENT }),
        ],
      }))
    }
    if (refEntry.description) {
      pinnedRefBlock.push(body(refEntry.description))
    }
    pinnedRefBlock.push(spacer(80), hr())
  }

  // ── References table ──────────────────────────────────────────────────────────
  const refRows = results.slice(0, 20).map(e =>
    new TableRow({
      children: [
        new TableCell({
          width: { size: 1200, type: WidthType.DXA },
          margins: { top: 60, bottom: 60, left: 100, right: 100 },
          shading: { fill: e.type === 'film' ? 'EDE9FF' : 'E8F4FD', type: ShadingType.CLEAR },
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: e.type === 'film' ? 'Фільм' : 'Книга', font: 'Arial', size: 18, color: e.type === 'film' ? ACCENT2 : '0077AA' })],
          })],
        }),
        new TableCell({
          width: { size: 6626, type: WidthType.DXA },
          margins: { top: 60, bottom: 60, left: 120, right: 80 },
          children: [new Paragraph({
            children: [new TextRun({ text: e.title, font: 'Arial', size: 20, color: '222222' })],
          })],
        }),
        new TableCell({
          width: { size: 900, type: WidthType.DXA },
          margins: { top: 60, bottom: 60, left: 80, right: 100 },
          children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: String(e.year || ''), font: 'Arial', size: 18, color: MUTED })],
          })],
        }),
      ],
    })
  )

  const refsBlock: (Paragraph | Table)[] = [
    spacer(80),
    label('Референси', ACCENT),
  ]

  if (refRows.length === 0) {
    refsBlock.push(body('Немає точних збігів'))
  } else {
    refsBlock.push(
      new Table({
        width: { size: 8726, type: WidthType.DXA },
        columnWidths: [1200, 6626, 900],
        rows: refRows,
      }) as unknown as Paragraph,
    )
  }

  // ── Assemble ──────────────────────────────────────────────────────────────────
  const doc = new Document({
    styles: {
      default: { document: { run: { font: 'Arial', size: 22 } } },
    },
    numbering: {
      config: [{
        reference: 'bullets',
        levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
      }],
    },
    sections: [{
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
        },
      },
      children: [
        ...titleBlock,
        ...matchBlock,
        ...summaryBlock,
        spacer(80),
        ...heroBlock,
        spacer(80),
        ...heroineBlock,
        ...tropeBlock,
        ...beatBlock,
        ...settingBlock,
        ...pinnedRefBlock,
        ...refsBlock,
        ...soulDocBlock(soul),
      ] as Paragraph[],
    }],
  })

  const blob = await Packer.toBlob(doc)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const heroName = heroArch.name.replace(/\s+/g, '-')
  const heroineName = heroineArch.name.replace(/\s+/g, '-')
  a.href = url
  a.download = `briefing-${heroName}-${heroineName}.docx`
  a.click()
  URL.revokeObjectURL(url)
}
