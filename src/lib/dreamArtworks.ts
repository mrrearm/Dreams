import type { VisualMotif } from '../types/dream';

export const HERO_ARTWORK = '/src/assets/images/hero_moonlit_observatory_1796401759172.jpg';

export const DREAM_ARTWORK_PLATES: Record<
  VisualMotif,
  { src: string; caption: string; accent: string }
> = {
  observatory: {
    src: '/src/assets/images/hero_moonlit_observatory_1796401759172.jpg',
    caption: 'Tavola I — La Soglia dell’Osservatorio Lunare',
    accent: '#D4AF6A',
  },
  ocean: {
    src: '/src/assets/images/dream_plate_ocean_1796401759185.jpg',
    caption: 'Tavola II — Specchio d’Acqua ed Eclissi',
    accent: '#C98A63',
  },
  forest: {
    src: '/src/assets/images/dream_plate_forest_1796401761689.jpg',
    caption: 'Tavola III — La Lanterna nel Bosco Notturno',
    accent: '#D4AF6A',
  },
  eclipse: {
    src: '/src/assets/images/dream_plate_ocean_1796401759185.jpg',
    caption: 'Tavola IV — L’Eclissi dell’Inconscio',
    accent: '#C98A63',
  },
  labyrinth: {
    src: '/src/assets/images/dream_plate_forest_1796401761689.jpg',
    caption: 'Tavola V — Il Passaggio delle Ombre',
    accent: '#B6A8D9',
  },
};

export function getDreamPlate(motif?: string) {
  const key = (motif as VisualMotif) in DREAM_ARTWORK_PLATES ? (motif as VisualMotif) : 'observatory';
  return DREAM_ARTWORK_PLATES[key];
}

export const JUNGIAN_SYMBOL_LEXICON = [
  {
    symbol: 'Specchio',
    archetype: 'L’Ombra e la Persona',
    description:
      'Rivela lo scarto tra il volto che mostriamo al mondo e le parti silenziose che chiedono riconoscimento.',
  },
  {
    symbol: 'Acqua / Oceano',
    archetype: 'L’Inconscio Collettivo',
    description:
      'Acque calme evocano recettività e guarigione; onde alte segnalano emozioni profonde pronte ad affiorare.',
  },
  {
    symbol: 'Foresta',
    archetype: 'La Soglia Iniziatica',
    description:
      'Spazio selvatico della psiche in cui ci si smarrisce temporaneamente per ritrovare una direzione più autentica.',
  },
  {
    symbol: 'Casa / Stanze ignote',
    archetype: 'Il Sé',
    description:
      'Ogni stanza scoperta rappresenta un talento, un ricordo o una risorsa interiore rimasta inesplorata.',
  },
  {
    symbol: 'Volo / Caduta',
    archetype: 'L’Eroe e il Controllo',
    description:
      'Il volo esprime bisogno di prospettiva e libertà; la caduta invita a lasciare andare tensioni trattenute.',
  },
  {
    symbol: 'Scala / Ponte',
    archetype: 'Transizione',
    description:
      'Collega due livelli di coscienza: il passaggio da una stagione di vita ormai compiuta verso una nuova forma.',
  },
  {
    symbol: 'Chiave / Porta',
    archetype: 'Il Vecchio Saggio',
    description:
      'Indica un accesso simbolico pronto ad aprirsi: una verità interiore attende solo un gesto consapevole.',
  },
  {
    symbol: 'Ombra / Inseguimento',
    archetype: 'L’Ombra',
    description:
      'Ciò che ci insegue nel sogno raramente vuole ferirci: spesso è un’energia vitale che chiede di essere integrata.',
  },
];

export const EXAMPLE_DREAMS = [
  {
    label: 'Foresta di specchi',
    text: 'Camminavo in una foresta silenziosa dove al posto degli alberi c’erano alti specchi antichi. La mia ombra si staccava dai miei piedi e mi faceva cenno di seguirla verso una lanterna accesa su una soglia di pietra.',
  },
  {
    label: 'Scalinata sull’oceano',
    text: 'Ero su una scalinata di marmo bianco che emergeva da un oceano notturno immobile. In alto splendeva una luna rossa in eclissi e nelle mani tenevo una chiave di ottone che vibrava come un diapason.',
  },
  {
    label: 'Stanza dimenticata',
    text: 'Nella casa della mia infanzia ho scoperto una porta dietro una libreria che non avevo mai notato. Aprendola, la stanza era senza soffitto e affacciava direttamente su un cielo pieno di costellazioni.',
  },
];
