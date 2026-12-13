import type { Emotion } from '@/components/pet/petSprites';
import type {
  LessonTask,
  LessonStatus,
  SceneFrogActor,
  TaskScene,
  LessonTaskType,
  SceneAnimation,
} from '@/types';

type Cue = [Emotion, SceneAnimation, string, string?];
const defaults: Record<LessonTaskType, Cue> = {
  word_intro: ['song', 'bob', 'Повтори за мной!', 'book'],
  chunk_builder: ['think', 'bob', 'Сложим по кусочкам?'],
  context_choice: ['love', 'wiggle', 'Что ответим?'],
  fix_error: ['think', 'bob', 'Где подвох?'],
  swipe_check: ['idle', 'wiggle', 'Листай лапкой!', 'spark'],
};
const topics: [RegExp, Cue][] = [
  [/кофе|капучино|латте|\b(coffee|espresso|latte|tea)\b/i, ['song', 'hop', 'Бодрит!', 'coffee']],
  [
    /перекус|завтрак|голод|(?:^|\s)ед[ауые](?:\s|$)|яблок|\b(starving|hungry|breakfast|bite|food|eat|apple|lunch|dinner)\b/i,
    ['love', 'bob', 'М-м-м!', 'strawberry'],
  ],
  [
    /поезд|автобус|такси|билет|\b(airport|train|car|taxi|bus|ticket)\b/i,
    ['dance', 'wiggle', 'Поехали!', 'bus'],
  ],
  [
    /привет|доброе утро|здравств|\b(hi|hello|hey|good morning)\b/i,
    ['song', 'hop', 'Ква-привет!', 'note'],
  ],
  [/люблю|друг|счаст|радос|\b(happy|love|friend)\b/i, ['love', 'float', 'Обниму?', 'heart']],
  [/устал|спать|сонн|\b(tired|sleep|sleepy|yawn)\b/i, ['sleep', 'bob', 'Зева-а-аю…']],
  [/груст|грущ|боюсь|\b(afraid|sad|scared)\b/i, ['shock', 'bob', 'Я рядом!', 'drop']],
  [/\?|ошибк|\b(mistake|wrong|why|how|where)\b/i, ['think', 'bob', 'Есть идея?']],
];
function focus(task: LessonTask, card?: string) {
  switch (task.type) {
    case 'word_intro':
      return task.targetWord;
    case 'context_choice':
      return task.speakerLine;
    case 'fix_error':
      return task.sentenceWords?.join(' ');
    case 'swipe_check':
      return card ?? task.cards?.[0]?.text ?? task.cardText;
    default:
      return task.correctWordIds.map((id) => task.words.find((w) => w.id === id)?.text).join(' ');
  }
}
function choose(task: LessonTask, status: LessonStatus, run: number, card?: string): Cue {
  if (status === 'wrong') return ['shock', 'wiggle', 'Попробуем ещё?'];
  if (status === 'correct')
    return run >= 3
      ? ['dance', 'hop', `Серия: ${run}!`, 'star']
      : ['song', 'bob', 'Точно!', 'spark'];
  // The target wins over incidental vocabulary in instructions and distractors.
  for (const text of [focus(task, card), task.petPhrase, task.translation]) {
    const match = text && topics.find(([pattern]) => pattern.test(text));
    if (match) return match[1];
  }
  return defaults[task.type ?? 'chunk_builder'];
}
export function directScene(
  task: LessonTask,
  status: LessonStatus,
  run: number,
  card?: string,
): TaskScene {
  if (task.scene != null) return task.scene;
  const [emotion, animation, tapPhrase, icon] = choose(task, status, run, card);
  const player: SceneFrogActor = {
    id: 'player',
    x: 19,
    y: 77,
    scale: 5,
    flipX: true,
    hueRotate: 0,
    animation,
    emotion,
    tapPhrase,
    tapReaction: 'phrase',
  };
  const frogs = [player];
  if (task.type === 'fix_error')
    frogs.push({
      ...player,
      id: 'friend',
      x: 81,
      flipX: false,
      hueRotate: 65,
      animation: 'bob',
      emotion: status === 'correct' ? 'love' : 'think',
      tapReaction: 'hearts',
      wearOutfit: false,
    });
  return {
    frogs,
    props: icon
      ? [
          {
            id: 'cue',
            src: icon,
            widthPx: 28,
            layer: 'front',
            flipX: false,
            x: task.type === 'fix_error' ? 50 : 7,
            y: 65,
            animation: 'float',
          },
        ]
      : [],
  };
}
