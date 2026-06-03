export interface Entry {
  id: string;
  type: 'film' | 'book';
  title: string;
  titleUa?: string;
  year?: number;
  description?: string;
  heroName?: string;
  heroineName?: string;
  heroArchetype?: string;
  heroineArchetype?: string;
  heroSubclass?: string;
  heroineSubclass?: string;
  tropes?: string[];
  settings?: string[];
  targetAudience?: 'women' | 'men';
  romanceType?: 'mf' | 'mm' | 'ff';
}

export interface Subclass {
  name: string;
  description: string;
}

export interface Archetype {
  name: string;
  icon: string;
  description: string;
  traits: string[];
  speechPattern: string;
  subclasses: Record<string, Subclass>;
}

export interface Trope {
  name: string;
  icon: string;
  description: string;
  markers: string[];
  checklist?: string[];
}

export interface LibraryFilters {
  search: string;
  type: 'all' | 'film' | 'book';
  trope: string;
  heroArch: string;
  heroineArch: string;
  audience: string;
}

export type AntagonistTag =
  | 'inner-self'
  | 'past'
  | 'system'
  | 'manipulator'
  | 'family'
  | 'rival'
  | 'dark-mirror'
  | 'external-threat'
  | 'betrayed-lover'
  | 'perfect-match'
  | 'arrogant-beauty'
  | 'dark-seducer'

export type AllyTag =
  | 'soul-twin'
  | 'mentor'
  | 'believer'
  | 'chosen-family'
  | 'truth-teller'
  | 'protector'
  | 'romantic-interest'
  | 'unexpected'
  | 'mirror'

export interface SoulState {
  // 🎭 Художня основа
  paradox: string;
  audiencePain: string;
  lovableHero: string;
  trueTheme: string;
  characterLie: string;
  loveCost: string;
  memorableScene: string;
  // 💼 Бізнес-основа
  uvp: string;
  targetAudience: string;
  comps: string;
  whyNow: string;
  pilotHook: string;
}

export interface ConstructorState {
  hero: string | null;
  heroine: string | null;
  heroCharacterId: string | null;
  heroineCharacterId: string | null;
  trope: string | null;
  setting: string | null;
  customSetting: string;
  referenceId: string | null;
  showBriefing: boolean;
  heroAllies: string[];
  heroAntagonists: string[];
  heroineAllies: string[];
  heroineAntagonists: string[];
  soul: SoulState;
}
