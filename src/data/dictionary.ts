/**
 * Словарь переводов и токенизатор текста урока.
 *
 * Слой data: здесь нет импортов из store/components/features.
 * Неделимые фразы ищутся жадно (окна от 4 до 2 слов), затем отдельные слова.
 */

import type { LessonDictionary } from '@/types';

/** Неделимые фразы. Ключи — в нижнем регистре, без крайних знаков препинания. */
export const PHRASE_TRANSLATIONS: Record<string, string> = {
  "i'm starving": "я умираю с голоду",
  "grab a bite": "перекусить",
  "let's grab a bite": "давай перекусим",
  "have you seen": "ты видел",
  "how are you": "как дела",
  "good morning": "доброе утро",
  "good evening": "добрый вечер",
  "my friend": "мой друг",
  "what is your name": "как тебя зовут",
  "nice to meet you": "приятно познакомиться",
  "see you tomorrow": "до завтра",
  "i want to": "я хочу",
  "an apple": "яблоко",
  "with milk": "с молоком",
  "the bread": "хлеб",
  "very tasty": "очень вкусный",
  "give me": "дай мне",
  "some cheese": "немного сыра",
  "i like": "мне нравится",
  "for breakfast": "на завтрак",
  "my cat": "моя кошка",
  "the dog": "собака",
  "is sleeping": "спит",
  "on the sofa": "на диване",
  "my pet": "мой питомец",
  "very funny": "очень смешной",
  "with a ball": "с мячом",
  "we love": "мы любим",
  "our pets": "наших питомцев",
  "thank you very much": "большое спасибо",
  "thank you": "спасибо",
  "for the help": "за помощь",
  "excuse me": "извините меня",
  "i am sorry": "мне жаль / извините",
  "for being late": "за опоздание",
  "where is": "где находится",
  "my passport": "мой паспорт",
  "i have": "у меня есть",
  "one small bag": "одна маленькая сумка",
  "the plane": "самолёт",
  "your ticket": "ваш билет",
  "a room": "номер",
  "here is": "вот",
  "your room key": "ключ от вашего номера",
  "is breakfast included": "завтрак включён",
  "the view": "вид",
  "five coins": "пять монет",
  "this coin": "эта монета",
  "very old": "очень старая",
  "the gold": "золото",
  "cannot buy": "не могут купить",
  "an old map": "старую карту",
  "the chest": "сундук",
  "is full of": "полон",
  "let us open": "давай откроем",
  "under the bridge": "под мостом",
};

/** Отдельные слова. Ключи — в нижнем регистре. */
export const WORD_TRANSLATIONS: Record<string, string> = {
  hey: "эй / привет",
  today: "сегодня",
  look: "смотри",
  he: "он",
  she: "она",
  it: "оно / это",
  we: "мы",
  you: "ты / вы",
  they: "они",
  i: "я",
  my: "мой / моя",
  your: "твой / ваш",
  our: "наш",
  are: "есть / являются",
  is: "есть / является",
  am: "есть (для I)",
  be: "быть",
  starving: "умирающий с голоду",
  now: "сейчас",
  hello: "привет",
  morning: "утро",
  evening: "вечер",
  friend: "друг",
  friends: "друзья",
  name: "имя",
  tomorrow: "завтра",
  eat: "есть / съесть",
  apple: "яблоко",
  drink: "пить",
  tea: "чай",
  milk: "молоко",
  bread: "хлеб",
  tasty: "вкусный",
  cheese: "сыр",
  please: "пожалуйста",
  eggs: "яйца",
  breakfast: "завтрак",
  cat: "кошка / кот",
  likes: "любит",
  and: "и",
  fish: "рыба",
  dog: "собака",
  sleeping: "спит",
  sofa: "диван",
  pet: "питомец",
  pets: "питомцы",
  funny: "смешной",
  plays: "играет",
  ball: "мяч",
  love: "любить",
  help: "помощь",
  madam: "мадам",
  sorry: "извините",
  late: "поздно",
  where: "где",
  passport: "паспорт",
  one: "один / одна",
  small: "маленький",
  bag: "сумка",
  plane: "самолёт",
  leaves: "улетает",
  soon: "скоро",
  show: "покажите",
  ticket: "билет",
  booked: "забронировал",
  room: "номер / комната",
  key: "ключ",
  included: "включён",
  view: "вид",
  amazing: "потрясающий",
  five: "пять",
  coin: "монета",
  coins: "монеты",
  old: "старая / старый",
  gold: "золото",
  money: "деньги",
  buy: "купить",
  found: "нашёл",
  map: "карта",
  chest: "сундук",
  treasure: "сокровище",
  open: "открыть",
  bridge: "мост",
};

/** Токен разобранного текста. */
export interface TextToken {
  id: string;
  text: string;
  translation?: string;
  isSpace?: boolean;
  wordStartIndex?: number;
  wordEndIndex?: number;
}

const EDGE_PUNCTUATION = /^[.,!?;:"«»()—–-]+|[.,!?;:"«»()—–-]+$/;
const SENTENCE_END = /[.!?—]$/;
const PLAIN_SPACE = /^[ \t]+$/;

/** Нижний регистр, апостроф ' и обрезка знаков препинания по краям. */
export function normalizeLookupKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(EDGE_PUNCTUATION, "")
    .trim();
}

/** Активный словарь текущего урока (кладётся поверх базового при старте). */
let activeLessonPhrases: Record<string, string> = {};
let activeLessonWords: Record<string, string> = {};
/** Растёт при каждой смене словаря — чтобы потребители пересобрали токены. */
let dictionaryRevision = 0;

function normalizeDictionary(source?: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  if (!source) {
    return result;
  }
  for (const [rawKey, translation] of Object.entries(source)) {
    const key = normalizeLookupKey(rawKey);
    if (key && typeof translation === 'string' && translation.trim().length > 0) {
      result[key] = translation;
    }
  }
  return result;
}

/**
 * Регистрирует словарь урока поверх базового. Вызывается при старте любого
 * (в том числе JSON) урока; без аргумента очищает активный словарь.
 */
export function registerLessonDictionary(dict?: LessonDictionary): void {
  activeLessonPhrases = normalizeDictionary(dict?.phrases);
  activeLessonWords = normalizeDictionary(dict?.words);
  dictionaryRevision += 1;
}

/** Версия активного словаря: меняется при `registerLessonDictionary`. */
export function getLessonDictionaryRevision(): number {
  return dictionaryRevision;
}

function lookupPhrase(key: string): string | undefined {
  return activeLessonPhrases[key] ?? PHRASE_TRANSLATIONS[key];
}

function lookupWord(key: string): string | undefined {
  return activeLessonWords[key] ?? WORD_TRANSLATIONS[key];
}

type Atom = { text: string; isSpace: boolean };

interface TokenizeContext {
  nextId: () => string;
}

function splitAtoms(text: string): Atom[] {
  return text
    .split(/(\s+)/)
    .filter((part) => part.length > 0)
    .map((part) => ({ text: part, isSpace: /^\s+$/.test(part) }));
}

/**
 * Ищет фразу из `count` слов, начиная с atoms[start].
 * Между словами допускаются только обычные пробелы, а слово перед пробелом
 * не должно заканчиваться знаком конца предложения.
 */
function matchPhraseAt(
  atoms: Atom[],
  start: number,
  count: number,
): { text: string; words: string[]; end: number } | null {
  if (count < 2) return null;
  const end = start + (count - 1) * 2;
  if (end >= atoms.length) return null;

  const words: string[] = [];
  for (let k = 0; k < count; k += 1) {
    const index = start + k * 2;
    const atom = atoms[index];
    if (!atom || atom.isSpace) return null;

    if (k > 0) {
      const space = atoms[index - 1];
      const previousWord = atoms[index - 2];
      if (!space || !space.isSpace || !PLAIN_SPACE.test(space.text)) return null;
      if (!previousWord || SENTENCE_END.test(previousWord.text.trimEnd())) return null;
    }

    words.push(atom.text);
  }

  return {
    text: atoms
      .slice(start, end + 1)
      .map((atom) => atom.text)
      .join(""),
    words,
    end,
  };
}

function tokenizePlainText(text: string, context: TokenizeContext): TextToken[] {
  const atoms = splitAtoms(text);
  const tokens: TextToken[] = [];
  let index = 0;

  while (index < atoms.length) {
    const atom = atoms[index];

    if (atom.isSpace) {
      tokens.push({ id: context.nextId(), text: atom.text, isSpace: true });
      index += 1;
      continue;
    }

    let merged = false;
    for (let count = 4; count >= 2; count -= 1) {
      const phrase = matchPhraseAt(atoms, index, count);
      if (!phrase) continue;

      const key = phrase.words.map((word) => normalizeLookupKey(word)).join(" ");
      const translation = lookupPhrase(key);
      if (!key || !translation) continue;

      tokens.push({
        id: context.nextId(),
        text: phrase.text,
        translation,
      });
      index = phrase.end + 1;
      merged = true;
      break;
    }

    if (merged) continue;

    const key = normalizeLookupKey(atom.text);
    tokens.push({
      id: context.nextId(),
      text: atom.text,
      translation: key ? lookupWord(key) : undefined,
    });
    index += 1;
  }

  return tokens;
}

/**
 * Разбирает текст на токены слов/пробелов, склеивая неделимые фразы.
 * Поддерживает inline-разметку `{фраза|перевод}`.
 */
export function tokenizeTranslatableText(text: string): TextToken[] {
  let counter = 0;
  const context: TokenizeContext = {
    nextId: () => {
      const id = `text-token-${counter}`;
      counter += 1;
      return id;
    },
  };

  const tokens: TextToken[] = [];
  const markup = /\{([^{}|]+)\|([^{}]+)\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = markup.exec(text);

  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push(...tokenizePlainText(text.slice(lastIndex, match.index), context));
    }

    const phrase = match[1].trim();
    const translation = match[2].trim();
    if (phrase.length > 0) {
      tokens.push({
        id: context.nextId(),
        text: phrase,
        translation: translation.length > 0 ? translation : undefined,
      });
    }

    lastIndex = match.index + match[0].length;
    match = markup.exec(text);
  }

  if (lastIndex < text.length) {
    tokens.push(...tokenizePlainText(text.slice(lastIndex), context));
  }

  return tokens;
}

/**
 * Разбирает массив слов (для FixErrorBoard), склеивая фразы от 4 до 2 слов.
 * wordStartIndex/wordEndIndex — 0-based индексы в исходном массиве.
 */
export function tokenizeWordArray(words: string[]): TextToken[] {
  let counter = 0;
  const nextId = () => {
    const id = `word-token-${counter}`;
    counter += 1;
    return id;
  };

  const tokens: TextToken[] = [];
  let index = 0;

  while (index < words.length) {
    let merged = false;

    for (let count = 4; count >= 2; count -= 1) {
      const end = index + count - 1;
      if (end >= words.length) continue;

      let valid = true;
      for (let k = 0; k < count; k += 1) {
        if (k > 0 && SENTENCE_END.test(words[index + k - 1].trimEnd())) {
          valid = false;
          break;
        }
      }
      if (!valid) continue;

      const windowWords = words.slice(index, end + 1);
      const key = windowWords.map((word) => normalizeLookupKey(word)).join(" ");
      const translation = lookupPhrase(key);
      if (!key || !translation) continue;

      tokens.push({
        id: nextId(),
        text: windowWords.join(" "),
        translation,
        wordStartIndex: index,
        wordEndIndex: end,
      });
      index = end + 1;
      merged = true;
      break;
    }

    if (merged) continue;

    const key = normalizeLookupKey(words[index]);
    tokens.push({
      id: nextId(),
      text: words[index],
      translation: key ? lookupWord(key) : undefined,
      wordStartIndex: index,
      wordEndIndex: index,
    });
    index += 1;
  }

  return tokens;
}
