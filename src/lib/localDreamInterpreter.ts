import type { DreamInterpretationResult, DreamSymbol, VisualMotif } from '../types/dream';

interface MotifEntry {
  id: string;
  keywords: string[];
  symbol: string;
  archetype: string;
  theme: string;
  visualMotif: VisualMotif;
  titlePrefix: string;
  meaning: string;
  deepNote: string;
  question: string;
}

const MOTIF_LEXICON: MotifEntry[] = [
  {
    id: 'specchio',
    keywords: ['specchio', 'specchi', 'rifless', 'immagine', 'volto', 'faccia'],
    symbol: 'Specchio e Riflesso',
    archetype: 'L’Ombra e la Persona',
    theme: 'Identità autentica',
    visualMotif: 'labyrinth',
    titlePrefix: 'Lo Specchio',
    meaning:
      'Rivela la distanza tra il volto che mostri al mondo e la verità più intima che chiede riconoscimento.',
    deepNote:
      'Quando lo specchio entra nella scena onirica, la psiche ti invita a superare la maschera sociale per guardare con sincerità ciò che sta maturando sotto la superficie.',
    question:
      'Quale parte autentica di te chiede oggi di essere vista senza filtri o giudizi?',
  },
  {
    id: 'ombra',
    keywords: ['ombra', 'ombre', 'buio', 'oscur', 'notte', 'nero', 'nera', 'figura scura'],
    symbol: 'L’Ombra',
    archetype: 'L’Ombra',
    theme: 'Integrazione interiore',
    visualMotif: 'labyrinth',
    titlePrefix: 'Il Dialogo con l’Ombra',
    meaning:
      'Custodisce energie vitali, bisogni o emozioni tenute ai margini che chiedono accoglienza invece che fuga.',
    deepNote:
      'Nella psicologia analitica junghiana l’Ombra non è un nemico: è la riserva di forza inascoltata che, una volta riconosciuta, restituisce interezza e centratura.',
    question:
      'Quale emozione o desiderio hai rimandato a lungo e merita ora uno spazio di ascolto?',
  },
  {
    id: 'acqua',
    keywords: ['acqua', 'acque', 'mare', 'oceano', 'onda', 'onde', 'fiume', 'lago', 'piscina', 'nuot', 'affog', 'pioggia', 'tempesta'],
    symbol: 'Acqua e Profondità',
    archetype: 'L’Inconscio Collettivo',
    theme: 'Correnti emotive',
    visualMotif: 'ocean',
    titlePrefix: 'Le Acque',
    meaning:
      'Rappresenta la corrente profonda delle emozioni, la ricettività e la capacità rigenerativa della psiche.',
    deepNote:
      'L’acqua nel sogno rispecchia il ritmo della tua vita affettiva: sia che appaia calma come uno specchio o mossa da onde alte, segnala un movimento vivo che chiede di fluire senza rigidità.',
    question:
      'Dove nella tua giornata puoi lasciare scorrere un’emozione anziché trattenerla?',
  },
  {
    id: 'foresta',
    keywords: ['foresta', 'bosco', 'alber', 'radic', 'foglie', 'sentiero', 'natura', 'giardino', 'fiori'],
    symbol: 'Foresta e Sentiero',
    archetype: 'La Soglia Iniziatica',
    theme: 'Orientamento interiore',
    visualMotif: 'forest',
    titlePrefix: 'Il Sentiero nel Bosco',
    meaning:
      'Spazio vivo e selvatico dell’inconscio in cui un apparente smarrimento prepara una direzione più vera.',
    deepNote:
      'Addentrarsi tra gli alberi indica una fase di ricerca fertile: anche quando la mappa razionale non basta, l’istinto sa già riconoscere i passi essenziali.',
    question:
      'Quale sentiero sconosciuto ti incuriosisce nonostante non offra ancora tutte le certezze?',
  },
  {
    id: 'cielo',
    keywords: ['volo', 'volare', 'volavo', 'cielo', 'stelle', 'stella', 'costellaz', 'luna', 'eclissi', 'nuvole', 'ali', 'spazio'],
    symbol: 'Cielo, Luna e Volo',
    archetype: 'Il Sé',
    theme: 'Elevazione e prospettiva',
    visualMotif: 'eclipse',
    titlePrefix: 'Sotto la Volta Lunare',
    meaning:
      'Apre uno sguardo più ampio al di sopra delle preoccupazioni quotidiane, richiamando libertà e visione d’insieme.',
    deepNote:
      'Le immagini celesti e il volo esprimono il bisogno di sollevarsi dai vincoli abituali per ritrovare respiro, leggerezza e coerenza con i tuoi valori profondi.',
    question:
      'Come cambierebbe la situazione che stai vivendo se la osservassi da una prospettiva più alta?',
  },
  {
    id: 'casa',
    keywords: ['casa', 'stanza', 'stanze', 'camera', 'soffitta', 'cantina', 'corridoio', 'palazzo', 'edificio', 'tetto', 'finestra'],
    symbol: 'Dimora e Stanze Ignoti',
    archetype: 'Il Sé',
    theme: 'Spazi della psiche',
    visualMotif: 'observatory',
    titlePrefix: 'La Stanza Ritrovata',
    meaning:
      'La casa è l’architettura stessa della psiche: stanze nuove o dimenticate annunciano talenti e risorse inesplorate.',
    deepNote:
      'Scoprire ambienti inattesi in una casa familiare indica che stai ampliando i confini della tua identità, integrando parti di storia personale pronte a rinnovarsi.',
    question:
      'Quale spazio nuovo della tua vita interiore è pronto ad essere abitato con maggiore fiducia?',
  },
  {
    id: 'porta',
    keywords: ['porta', 'porte', 'chiave', 'chiavi', 'soglia', 'cancello', 'scala', 'scale', 'scalinata', 'ponte', 'ascensore'],
    symbol: 'Soglia, Porta e Chiave',
    archetype: 'Il Vecchio Saggio',
    theme: 'Passaggio e scelta',
    visualMotif: 'observatory',
    titlePrefix: 'La Soglia della Chiave',
    meaning:
      'Segnala una transizione matura tra una stagione ormai compiuta e una nuova possibilità pronta ad aprirsi.',
    deepNote:
      'Porte, scale, ponti e chiavi compaiono nei momenti di passaggio reale: il sogno ti ricorda che lo strumento per varcare la soglia è già nelle tue mani.',
    question:
      'Quale soglia senti di essere ormai pronto a varcare nella tua vita di veglia?',
  },
  {
    id: 'luce',
    keywords: ['fuoco', 'luce', 'lanterna', 'candela', 'fiamma', 'sole', 'alba', 'tramonto', 'oro', 'dorat', 'scintill'],
    symbol: 'Luce e Lanterna',
    archetype: 'Il Sé',
    theme: 'Chiarezza e guida',
    visualMotif: 'forest',
    titlePrefix: 'La Lanterna nella Notte',
    meaning:
      'Una presenza luminosa nel sogno indica una guida interiore salda che rischiara l’incertezza passo dopo passo.',
    deepNote:
      'Il fuoco e la luce simboleggiano la coscienza trasformativa: non serve vedere l’intero cammino in anticipo quando una piccola lanterna illumina con chiarezza il passo successivo.',
    question:
      'Quale piccola certezza o intuizione può farti da lanterna in questi giorni?',
  },
  {
    id: 'caduta',
    keywords: ['cadere', 'caduta', 'cadevo', 'abisso', 'vuoto', 'precipiz', 'vertigin', 'scivol'],
    symbol: 'Caduta e Vertigine',
    archetype: 'L’Eroe',
    theme: 'Lasciare il controllo',
    visualMotif: 'eclipse',
    titlePrefix: 'Oltre la Vertigine',
    meaning:
      'Riflette la tensione tra il bisogno di tenere tutto sotto controllo e l’invito ad affidarti al cambiamento.',
    deepNote:
      'Sognare di cadere compare spesso quando la mente di veglia sostiene un carico eccessivo: l’inconscio drammatizza la perdita di appoggio per insegnarti a rilassare la presa.',
    question:
      'Cosa accadrebbe se oggi lasciassi andare una piccola parte del controllo che stai trattenendo?',
  },
  {
    id: 'inseguimento',
    keywords: ['insegu', 'scapp', 'fugg', 'correv', 'corsa', 'paura', 'nascost', 'nascond', 'pericol', 'mostr'],
    symbol: 'Fuga e Inseguimento',
    archetype: 'L’Ombra',
    theme: 'Confronto necessario',
    visualMotif: 'labyrinth',
    titlePrefix: 'Ciò che Ti Insegue',
    meaning:
      'Ciò da cui si fugge nel sogno rappresenta spesso un nodo emotivo o una decisione che chiede di essere guardata in faccia.',
    deepNote:
      'Quando smetti di correre e ti volti verso ciò che ti insegue, la figura minacciosa cambia forma: l’energia bloccata nella paura si trasforma in lucidità e iniziativa.',
    question:
      'Quale situazione stai evitando che diventerebbe più leggera se affrontata con calma?',
  },
  {
    id: 'viaggio',
    keywords: ['treno', 'macchina', 'auto', 'nave', 'barca', 'aereo', 'strada', 'viaggio', 'stazione', 'valigia', 'ritardo', 'pers'],
    symbol: 'Viaggio e Direzione',
    archetype: 'Il Viandante',
    theme: 'Evoluzione personale',
    visualMotif: 'observatory',
    titlePrefix: 'Il Treno dell’Inconscio',
    meaning:
      'I mezzi di trasporto e le strade riflettono il ritmo con cui stai conducendo il tuo percorso di vita attuale.',
    deepNote:
      'Perdere un treno, cambiare strada o guidare verso l’ignoto mette in luce il rapporto tra i tuoi tempi interiori e le aspettative esterne.',
    question:
      'Stai scegliendo tu la direzione del viaggio attuale o stai seguendo un itinerario ereditato?',
  },
  {
    id: 'animali',
    keywords: ['animal', 'lupo', 'cane', 'gatto', 'serpente', 'uccell', 'corvo', 'gufo', 'cavall', 'leone', 'pesce', 'farfalla', 'ragno'],
    symbol: 'Animale Guida',
    archetype: 'L’Istinto Saggio',
    theme: 'Saggezza naturale',
    visualMotif: 'forest',
    titlePrefix: 'Il Messaggero Istintivo',
    meaning:
      'Gli animali incarnano la saggezza spontanea del corpo e un’intuizione che precede il calcolo razionale.',
    deepNote:
      'Nella simbolica junghiana la presenza animale ricuce il legame tra mente e istinto, ricordandoti una risorsa vitale autentica e non addomesticata.',
    question:
      'Quale intuizione immediata del tuo corpo merita oggi più fiducia della sola analisi mentale?',
  },
  {
    id: 'relazioni',
    keywords: ['madre', 'mamma', 'padre', 'papà', 'figli', 'bambin', 'amore', 'bacio', 'ex', 'amic', 'sconosciut', 'persona', 'donna', 'uomo', 'famiglia'],
    symbol: 'Figure dell’Incontro',
    archetype: 'L’Anima e l’Animus',
    theme: 'Legame e rispecchiamento',
    visualMotif: 'observatory',
    titlePrefix: 'Lo Sguardo dell’Altro',
    meaning:
      'Le persone incontrate in sogno spesso rappresentano sia legami reali sia qualità interiori che rispecchiano parti di te.',
    deepNote:
      'Sconosciuti, affetti o figure familiari agiscono come interlocutori simbolici: ti mostrano come stai vivendo l’intimità, la cura, il confine e il desiderio di riconoscimento.',
    question:
      'Quale qualità della figura incontrata nel sogno senti risuonare dentro di te oggi?',
  },
  {
    id: 'corpo',
    keywords: ['denti', 'dente', 'voce', 'parlar', 'url', 'silenzio', 'mani', 'occhi', 'cuore', 'sangue', 'ferita', 'morte', 'morto', 'morire'],
    symbol: 'Metamorfosi e Voce',
    archetype: 'Trasformazione',
    theme: 'Rinnovamento profondo',
    visualMotif: 'eclipse',
    titlePrefix: 'Il Tempo della Metamorfosi',
    meaning:
      'Immagini intense come la perdita dei denti, la voce che manca o la morte simbolica parlano di passaggio e rinascita, mai di presagi letterali.',
    deepNote:
      'In chiave junghiana il corpo che muta o una fine drammatica indicano che una vecchia forma psicologica si sta sciogliendo per lasciare spazio a una fase più matura e autentica.',
    question:
      'Quale vecchia abitudine o ruolo senti pronto a concludersi per far posto a qualcosa di nuovo?',
  },
  {
    id: 'tempo',
    keywords: ['tempo', 'orologio', 'esame', 'scuola', 'lavoro', 'ufficio', 'labirinto', 'città', 'libro', 'lettera', 'musica', 'maschera', 'montagna', 'neve'],
    symbol: 'Labirinto e Prova',
    archetype: 'Il Cercatore',
    theme: 'Senso e misura',
    visualMotif: 'labyrinth',
    titlePrefix: 'La Geometria del Tempo',
    meaning:
      'Orologi, esami, labirinti e città evocano il desiderio di trovare ordine, valore e significato nelle scelte presenti.',
    deepNote:
      'Quando il sogno mette in scena prove o architetture complesse, sta rielaborando il modo in cui misuri il tuo valore personale e il tuo ritmo interiore.',
    question:
      'Quale standard troppo severo puoi ammorbidire oggi per ritrovare serenità nel tuo percorso?',
  },
];

const MOOD_TONES: Record<string, string> = {
  Meraviglia: 'Meraviglia sospesa',
  Serenità: 'Quiete limpida',
  Inquietudine: 'Tensione rivelatrice',
  Nostalgia: 'Malinconia luminosa',
  Lucidità: 'Presenza vigile',
  Mistero: 'Incanto enigmatico',
};

function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function extractNotableWords(dreamText: string): string[] {
  const stopWords = new Set([
    'che', 'con', 'una', 'uno', 'per', 'nel', 'nella', 'nelle', 'nello', 'degli', 'delle',
    'dello', 'della', 'dalla', 'dalle', 'dallo', 'come', 'dove', 'quando', 'mentre', 'verso',
    'senza', 'sopra', 'sotto', 'dentro', 'fuori', 'molto', 'poco', 'tutto', 'tutta', 'tutti',
    'questo', 'questa', 'quello', 'quella', 'sono', 'erano', 'stato', 'stata', 'avevo', 'aveva',
    'essere', 'avere', 'fare', 'fatto', 'cosa', 'cose', 'anche', 'solo', 'poi', 'prima', 'dopo',
    'perche', 'pero', 'ancora', 'sempre', 'allora', 'mio', 'mia', 'miei', 'suo', 'sua', 'loro',
    'ero', 'era', 'non', 'piu', 'dal', 'sul', 'sulla', 'tra', 'fra', 'cera', 'cerano', 'stava',
  ]);

  const tokens = dreamText
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4 && !stopWords.has(normalize(w)));

  const unique: string[] = [];
  for (const token of tokens) {
    const key = normalize(token);
    if (!unique.some((u) => normalize(u) === key)) {
      unique.push(token.toLowerCase());
    }
    if (unique.length >= 4) break;
  }
  return unique;
}

export function interpretDreamLocally(
  dreamText: string,
  mood?: string,
  lucid?: boolean
): DreamInterpretationResult {
  const cleanText = dreamText.trim();
  const normalized = normalize(cleanText);

  const scored = MOTIF_LEXICON.map((entry) => {
    let score = 0;
    for (const kw of entry.keywords) {
      if (normalized.includes(normalize(kw))) {
        score += kw.length >= 5 ? 2 : 1;
      }
    }
    return { entry, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const picks: MotifEntry[] =
    scored.length > 0
      ? scored.slice(0, 4).map((item) => item.entry)
      : [
          {
            id: 'soglia',
            keywords: [],
            symbol: 'Soglia Notturna',
            archetype: 'Il Sé',
            theme: 'Individuazione',
            visualMotif: 'observatory',
            titlePrefix: 'Il Richiamo della Soglia',
            meaning:
              'Le immagini emerse segnano un passaggio silenzioso di maturazione e ascolto interiore.',
            deepNote:
              'Anche quando il sogno non usa simboli classici espliciti, la sua trama racconta il movimento spontaneo con cui l’inconscio riequilibra i pensieri della veglia.',
            question:
              'Quale sensazione fisica o emotiva è rimasta più viva dentro di te al momento del risveglio?',
          },
          {
            id: 'voce',
            keywords: [],
            symbol: 'Voce dell’Inconscio',
            archetype: 'L’Anima',
            theme: 'Ascolto profondo',
            visualMotif: 'observatory',
            titlePrefix: 'La Voce Sommessa',
            meaning:
              'L’inconscio usa metafore personali per riportare attenzione su un bisogno autentico.',
            deepNote:
              'Ogni dettaglio apparentemente secondario del racconto è una traccia emotiva scelta su misura per te.',
            question:
              'Se questo sogno fosse una lettera scritta per te oggi, quale frase conterrebbe?',
          },
        ];

  const primary = picks[0];
  const secondary = picks[1];
  const notableWords = extractNotableWords(cleanText);

  const secondaryNoun = secondary
    ? secondary.symbol.split(/\s+e\s+|,/i)[0].trim()
    : '';

  const title =
    secondary && scored.length >= 2 && secondaryNoun
      ? `${primary.titlePrefix} · ${secondaryNoun}`
      : notableWords[0] && scored.length === 0
        ? `Il Sussurro di ${notableWords[0].charAt(0).toUpperCase()}${notableWords[0].slice(1)}`
        : primary.titlePrefix;

  const emotionalTone =
    (mood && MOOD_TONES[mood]) ||
    mood ||
    (lucid ? 'Lucidità contemplativa' : scored.length > 1 ? 'Meraviglia sospesa' : 'Quiete introspettiva');

  const symbolListLabel = picks
    .slice(0, 3)
    .map((p) => p.symbol.toLowerCase())
    .join(', ');

  const summary = `Il sogno attiva l’archetipo de ${primary.archetype}, intrecciando ${symbolListLabel} in una trama di ${primary.theme.toLowerCase()}.`;

  const lucidParagraph = lucid
    ? ' La tua consapevolezza lucida dentro la scena onirica amplifica questo messaggio: la coscienza di veglia e l’inconscio stanno già collaborando attivamente.'
    : '';

  const moodParagraph = mood
    ? ` La tonalità emotiva che hai percepito (${mood.toLowerCase()}) funge da bussola interpretativa, colorando il significato del simbolo più ancora degli eventi letterali.`
    : '';

  const notableDetail =
    notableWords.length >= 2
      ? ` Elementi specifici del tuo racconto come “${notableWords[0]}” e “${notableWords[1]}” agiscono come ancore personali che collegano questo archetipo alla tua stagione presente.`
      : '';

  const paragraph1 = `Nella prospettiva della psicologia analitica junghiana, questo sogno non è un frammento casuale ma un messaggio simbolico indirizzato alla tua coscienza di veglia. ${primary.deepNote}${moodParagraph}`;

  const paragraph2 = secondary
    ? `${secondary.deepNote}${notableDetail}${lucidParagraph}`
    : `Osservare queste immagini senza forzarle a una spiegazione rigida permette all’energia simbolica di rivelare il proprio senso nel corso dei giorni.${notableDetail}${lucidParagraph}`;

  const paragraph3 = `Accogliere il tema de ${primary.theme.toLowerCase()} significa trasformare l’intuizione notturna in un gesto concreto e gentile verso te stesso: il sogno non predice il futuro, ma illumina il passo interiore già maturo nel presente.`;

  const symbols: DreamSymbol[] = picks.map((p) => ({
    symbol: p.symbol,
    meaning: p.meaning,
  }));

  if (lucid) {
    symbols.push({
      symbol: 'Coscienza Lucida',
      meaning:
        'Segnala una rara soglia di dialogo diretto tra l’Io vigile e il linguaggio simbolico dell’inconscio.',
    });
  }

  const themes = Array.from(
    new Set([
      ...picks.map((p) => p.theme),
      ...(lucid ? ['Presenza consapevole'] : []),
    ])
  ).slice(0, 4);

  return {
    title,
    archetype: primary.archetype,
    emotionalTone,
    summary,
    jungianReading: `${paragraph1}\n\n${paragraph2}\n\n${paragraph3}`,
    symbols,
    themes,
    reflectionQuestion: primary.question,
    visualMotif: primary.visualMotif,
  };
}
