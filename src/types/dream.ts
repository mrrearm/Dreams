export interface DreamSymbol {
  symbol: string;
  meaning: string;
}

export type VisualMotif = 'observatory' | 'ocean' | 'forest' | 'eclipse' | 'labyrinth';

export interface DreamInterpretationResult {
  title: string;
  archetype: string;
  emotionalTone: string;
  summary: string;
  jungianReading: string;
  symbols: DreamSymbol[];
  themes: string[];
  reflectionQuestion: string;
  visualMotif: VisualMotif;
}

export interface DreamEntry extends DreamInterpretationResult {
  id: string;
  dreamText: string;
  mood?: string;
  lucid?: boolean;
  createdAt: string;
}

export interface SymbolFrequency {
  label: string;
  count: number;
}

export interface JournalStats {
  totalDreams: number;
  totalWords: number;
  averageWords: number;
  topSymbols: SymbolFrequency[];
  topThemes: SymbolFrequency[];
  topArchetype: string | null;
}

export type AppView = 'interpret' | 'diary' | 'symbols' | 'export' | 'share';
