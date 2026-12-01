import type { Book, Chapter } from './types';

function md5(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash % 360;
}

export function makeChapters(raw: string, language: 'fr' | 'en' | 'other'): Chapter[] {
  const clean = raw.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!clean) return [];

  const headingRe =
    /^(chapitre|chapter|partie|part|acte|livre)\s+([\dIVXLC]+|[a-zéèêàâîôûç]+)\b[.:—–-]?[ \t]*(.*)$/gim;
  const marks: { index: number; title: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = headingRe.exec(clean)) !== null) {
    const label = `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}`;
    marks.push({ index: m.index, title: m[3] ? `${label} — ${m[3].trim()}` : label });
    if (marks.length > 200) break;
  }

  let parts: { title: string; text: string }[];
  if (marks.length >= 2) {
    parts = [];
    if (marks[0].index > 40) {
      const preface = clean.slice(0, marks[0].index).trim();
      if (preface.length > 200) parts.push({ title: 'Introduction', text: preface });
    }
    for (let i = 0; i < marks.length; i++) {
      const start = marks[i].index + marks[i].title.split(' — ')[0].length;
      const end = i + 1 < marks.length ? marks[i + 1].index : clean.length;
      const text = clean.slice(start, end).trim();
      if (text.length > 40) parts.push({ title: marks[i].title, text });
    }
  } else {
    parts = chunkText(clean);
  }

  return parts
    .filter((p) => p.text.split(/\s+/).length >= 8)
    .map((p, i) => {
      const wordCount = p.text.split(/\s+/).filter(Boolean).length;
      return {
        id: `ch-${i + 1}`,
        index: i,
        title: p.title || `${language === 'en' ? 'Chapter' : 'Chapitre'} ${i + 1}`,
        text: p.text,
        wordCount
      };
    });
}

function chunkText(text: string, target = 2400): { title: string; text: string }[] {
  const paragraphs = text.split(/\n\n+/);
  const parts: { title: string; text: string }[] = [];
  let buffer: string[] = [];
  let size = 0;
  const flush = () => {
    if (!buffer.length) return;
    const body = buffer.join('\n\n');
    const firstSentence = body.replace(/\s+/g, ' ').split(/(?<=[.!?])\s/)[0] || '';
    const title = firstSentence.slice(0, 48) + (firstSentence.length > 48 ? '…' : '');
    parts.push({ title: `${parts.length + 1}. ${title}`, text: body });
    buffer = [];
    size = 0;
  };
  for (const p of paragraphs) {
    if (size + p.length > target && size > 0) flush();
    buffer.push(p);
    size += p.length;
    if (p.length > target * 2) flush();
  }
  flush();
  return parts;
}

interface CatalogSeed {
  title: string;
  author: string;
  category: string;
  language: 'fr' | 'en' | 'other';
  chapters: { title: string; text: string }[];
}

const SEEDS: CatalogSeed[] = [
  {
    title: 'Fables choisies',
    author: 'Jean de La Fontaine',
    category: 'Poésie',
    language: 'fr',
    chapters: [
      {
        title: 'La Cigale et la Fourmi',
        text: `La Cigale, ayant chanté
Tout l'été,
Se trouva fort dépourvue
Quand la bise fut venue :
Pas un seul petit morceau
De mouche ou de vermisseau.
Elle alla crier famine
Chez la Fourmi sa voisine,
La priant de lui prêter
Quelque grain pour subsister
Jusqu'à la saison nouvelle.
Je vous paierai, lui dit-elle,
Avant l'août, foi d'animal,
Intérêt et principal.
La Fourmi n'est pas prêteuse :
C'est là son moindre défaut.
Que faisiez-vous au temps chaud ?
Dit-elle à cette emprunteuse.
Nuit et jour à tout venant
Je chantais, ne vous déplaise.
Vous chantiez ? j'en suis fort aise.
Eh bien ! dansez maintenant.`,
      },
      {
        title: 'Le Corbeau et le Renard',
        text: `Maître Corbeau, sur un arbre perché,
Tenait en son bec un fromage.
Maître Renard, par l'odeur alléché,
Lui tint à peu près ce langage :
Hé ! bonjour, Monsieur du Corbeau.
Que vous êtes joli ! que vous me semblez beau !
Sans mentir, si votre ramage
Se rapporte à votre plumage,
Vous êtes le Phénix des hôtes de ces bois.
À ces mots le Corbeau ne se sent pas de joie ;
Et pour montrer sa belle voix,
Il ouvre un large bec, laisse tomber sa proie.
Le Renard s'en saisit, et dit : Mon bon Monsieur,
Apprenez que tout flatteur
Vit aux dépens de celui qui l'écoute.
Cette leçon vaut bien un fromage, sans doute.
Le Corbeau, honteux et confus,
Jura, mais un peu tard, qu'on ne l'y prendrait plus.`,
      },
      {
        title: "Le Loup et l'Agneau",
        text: `La raison du plus fort est toujours la meilleure :
Nous l'allons montrer tout à l'heure.
Un Agneau se désaltérait
Dans un courant pur d'une onde claire.
Un Loup survient à jeun qui cherchait aventure,
Et que la faim en ces lieux attirait.
Qui te rend si hardi de troubler mon breuvage ?
Dit cet animal plein de rage :
Tu seras châtié de ta témérité.
Sire, répond l'Agneau, que votre Majesté
Ne se mette pas en colère ;
Mais plutôt qu'elle considère
Que je me vas désaltérant
Dans le courant,
Plus de vingt pas au-dessous d'Elle ;
Et que par conséquent, en aucune façon,
Je ne puis troubler sa boisson.
Tu la troubles, s'insecte ce Loup plein de rage,
Et tu te moques de ma rage !
Tu la troubles, car tu en parles. etc.`,
      }
    ]
  },
  {
    title: 'Le Malade imaginaire (extrait)',
    author: 'Molière',
    category: 'Théâtre',
    language: 'fr',
    chapters: [
      {
        title: 'Ouverture',
        text: `Le Malade imaginaire est une comédie-ballet en trois actes de Molière, représentée pour la première fois en 1673. Argan, le personnage principal, est un hypocondriaque qui veut marier sa fille Angélique à un médecin pour avoir gratuitement à son service les consultations et les remèdes.

Il faut singulièrement observer que dans toutes les comédies de Molière, les caractères y sont pris parmi les travers de l'humanité, et que chaque pièce peint avec précision une passion dominante. Ici, c'est la crédulité médicale et la peur exagérée de la maladie qui tiennent le premier rang.

Béralde, le frère de Argan, lui dit : Mon frère, je ne sais pas si je puis vous entretenir à votre goût ; mais je ne vous aime pas moins. C'est une chose étrange comme les hommes deviennent fantaisistes, et comme la meilleure amitié du monde ne se laisse pas aisément reconquérir lorsqu'elle s'est éclipsée.`,
      },
      {
        title: 'Les docteurs',
        text: `Au troisième acte se trouve la célèbre cérémonie de la Maladie imaginaire : Argan est reçu médecin au milieu d'une parodie de faculté, où le latin de cuisine se mêle aux invocations burlesques.

Bon est le docteur qui sait guérir, et meilleur celui qui sait faire payer. Voilà l'esprit de la satire : Molière ne raille pas la médecine en soi, mais les abus, la Routine et la crédulité des malades.

La pièce se termine par l'idée qu'Argan devra devenir médecin lui-même pour se soigner gratuitement : chute ironique, qui transfère la crédulité en crédulité nouvelle, et fait rire tout en réfléchissant sur la confiance que nous plaçons dans les pouvoirs de la science.`,
      }
    ]
  },
  {
    title: 'Le Grand Meaulnes (premiers pas)',
    author: 'Alain-Fournier',
    category: 'Fiction',
    language: 'fr',
    chapters: [
      {
        title: 'La vie au pensionnat',
        text: `Il m'a semblé, maintes fois depuis, que notre existence aurait pu être différente. Le père de Meaulnes était parti pour la ville dès le matin, dans sa charrette, et le pensionnat de Sainte-Agathe gardait son silence de dimanche.

Meaulnes, lui, ne disait rien. Il paraissait préoccupé et, se promenant le long des murs, il regardait les toits, les haies, les cheminées, comme si tout cela avait eu pour lui un sens caché.

Je ne sais plus par quelle porte il sortit ce jour-là, ni comment il trouva sa route. Ce que je sais, c'est que le soir même, à l'heure où le couvre-feu sonnait, il revint, et qu'il avait, dans les yeux, une lumière que je ne lui avais jamais vue.`,
      },
      {
        title: 'Le domaine perdu',
        text: `La fête au domaine inconnu se poursuivait. Des enfants déguisés couraient dans les allées, des lanternes pendaient aux branches, et l'on entendait de la musique au loin, comme dans un rêve ancien.

Meaulnes raconta plus tard qu'il avait marché sans relâche, dans les chemins gelés, jusqu'à ce qu'il découvrit les lumières du domaine, aperçu au-delà d'un étang gelé.

Quand le grand Meaulnes cessa de parler, il resta pensif, comme si toute cette aventure lui pesait soudain. Nous étions au commencement d'une histoire qui allait marquer nos vies à jamais.`,
      }
    ]
  },
  {
    title: 'The Raven and other poems',
    author: 'Edgar Allan Poe',
    category: 'Classique',
    language: 'en',
    chapters: [
      {
        title: 'The Raven',
        text: `Once upon a midnight dreary, while I pondered, weak and weary,
Over many a quaint and curious volume of forgotten lore,
While I nodded, nearly napping, suddenly there came a tapping,
As of some one gently rapping, rapping at my chamber door.
Tis some visitor, I muttered, tapping at my chamber door.
Only this and nothing more.

And the silken, sad, uncertain rustling of each purple curtain
Thrilled me, filled me with fantastic terrors never felt before.
So that now, to still the beating of my heart, I stood repeating:
Tis some visitor entreating entrance at my chamber door,
Some late visitor entreating entrance at my chamber door.
This it is and nothing more.

Quoth the Raven, Nevermore.`,
      },
      {
        title: 'Annabel Lee',
        text: `It was many and many a year ago,
In a kingdom by the sea,
That a maiden there lived whom you may know
By the name of Annabel Lee;
And this maiden she lived with no other thought
Than to love and be loved by me.

I was a child and she was a child,
In this kingdom by the sea,
But we loved with a love that was more than love,
I and my Annabel Lee,
With a love that the winged seraphs of heaven
Coveted her and me.

For the moon never beams, without bringing me dreams
Of the beautiful Annabel Lee;
And the stars never rise, but I feel the bright eyes
Of the beautiful Annabel Lee.`,
      }
    ]
  },
  {
    title: 'Frankenstein (extrait)',
    author: 'Mary Shelley',
    category: 'Classique',
    language: 'en',
    chapters: [
      {
        title: 'Letter I',
        text: `To Mrs. Saville, England. St. Petersburgh, Dec. 11th, 17.

You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings. I arrived here yesterday, and my first task is to assure my dear sister of my welfare and increasing confidence in the success of my undertaking.

I am already far north of London, and as I walk in the streets of Petersburgh, I feel a cold northern breeze play upon my cheeks, which braces my nerves and fills me with delight. Do you understand this feeling? This breeze, which has travelled from the regions towards which I am advancing, gives me a foretaste of those icy climes.`,
      },
      {
        title: 'The creature wakes',
        text: `It was on a dreary night of November that I beheld the accomplishment of my toils. With an anxiety that almost amounted to agony, I collected the instruments of life around me, that I might infuse a spark of being into the lifeless thing that lay at my feet.

It was already one in the morning; the rain pattered dismally against the panes, and my candle was nearly burnt out, when, by the glimmer of the half-extinguished light, I saw the dull yellow eye of the creature open; it breathed hard, and a convulsive motion agitated its limbs.

How can I describe my emotions at this catastrophe, or how delineate the wretch whom with such infinite pains and care I had endeavoured to form?`,
      }
    ]
  },
  {
    title: 'The Time Machine (opening)',
    author: 'H. G. Wells',
    category: 'Science',
    language: 'en',
    chapters: [
      {
        title: 'The Time Traveller',
        text: `The Time Traveller (for so it will be convenient to speak of him) was expounding a recondite matter to us. His grey eyes shone and twinkled, and his usually pale face was flushed and animated.

You must follow me carefully. I shall have to controvert one or two ideas that are almost universally accepted. The geometry, for instance, that they taught you at school is founded on a misconception.

There is no difference between Time and any of the three dimensions of Space except that our consciousness moves along it. Scientific people know very well that Time is only a kind of Space.`,
      },
      {
        title: 'The Eloi',
        text: `For a moment the Time Traveller stood watching the retreating figures. Then something in the fading light made him turn, and he beheld what he first took to be a child, then realized was a small and delicate creature of the future.

These people of the far-off days were frail, graceful, and singularly beautiful. But a hidden fear ran beneath the surface of their easy life, and in the darkness below the great halls, something else was waiting.

The Traveller understood slowly that humanity had split into two branches, and that the golden afternoon of the world was already tilting towards its long twilight.`,
      }
    ]
  }
];

export function buildCatalog(): Book[] {
  return SEEDS.map((seed, i) => {
    const chapters = seed.chapters.map((c, j) => {
      const wordCount = c.text.split(/\s+/).filter(Boolean).length;
      return { id: `ch-${j + 1}`, index: j, title: c.title, text: c.text, wordCount };
    });
    const wordCount = chapters.reduce((s, c) => s + c.wordCount, 0);
    return {
      id: `catalog-${i + 1}`,
      userId: null,
      title: seed.title,
      author: seed.author,
      category: seed.category,
      language: seed.language,
      source: 'catalog' as const,
      coverHue: md5(seed.title),
      visibility: 'public' as const,
      demo: true,
      status: 'ready' as const,
      wordCount,
      playCount: (SEEDS.length - i) * 7,
      chapters,
      createdAt: new Date(Date.now() - (SEEDS.length - i) * 86400000).toISOString()
    };
  });
}
