/**
 * Парсер и валидатор JSON-уроков.
 *
 * Слой data: здесь нет импортов из store/components/features.
 * Принимает одиночный урок, массив уроков или обёртку `{ lesson }` / `{ lessons }`.
 */

import type { Lesson } from '@/types';

export type LessonJsonParseResult =
  { ok: true; lessons: Lesson[] } | { ok: false; errors: string[] };

const TASK_TYPES = [
  'word_intro',
  'chunk_builder',
  'context_choice',
  'fix_error',
  'swipe_check',
] as const;

type TaskType = (typeof TASK_TYPES)[number];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isTaskType(value: unknown): value is TaskType {
  return typeof value === 'string' && (TASK_TYPES as readonly string[]).includes(value);
}

/** Проверяет массив вариантов ответа и возвращает множество их id. */
function validateChoiceOptions(
  task: Record<string, unknown>,
  label: string,
  errors: string[],
): Set<string> {
  const options = task.options;
  const ids = new Set<string>();

  if (!Array.isArray(options) || options.length < 2) {
    errors.push(`${label}: нужно минимум 2 варианта в options.`);
    return ids;
  }

  options.forEach((option, index) => {
    if (!isRecord(option)) {
      errors.push(`${label}: вариант options[${index}] должен быть объектом.`);
      return;
    }
    if (!isNonEmptyString(option.id)) {
      errors.push(`${label}: у варианта options[${index}] отсутствует id.`);
      return;
    }
    if (!isNonEmptyString(option.text)) {
      errors.push(`${label}: у варианта «${option.id}» отсутствует текст.`);
    }
    ids.add(option.id);
  });

  const correctOptionId = task.correctOptionId;
  if (!isNonEmptyString(correctOptionId)) {
    errors.push(`${label}: не указан correctOptionId.`);
  } else if (!ids.has(correctOptionId)) {
    errors.push(`${label}: correctOptionId «${correctOptionId}» отсутствует в options.`);
  }

  return ids;
}

// Optional scene fields never change the contract of legacy, scene-less tasks.
function validateScene(scene: unknown, label: string, errors: string[]) {
  if (!isRecord(scene)) {
    errors.push(`${label}: scene должна быть объектом.`);
    return;
  }
  for (const kind of ['frogs', 'props'] as const) {
    const list: unknown = scene[kind];
    if (list == null) continue;
    if (!Array.isArray(list)) {
      errors.push(`${label}: scene.${kind} должен быть массивом.`);
      continue;
    }
    const ids = new Set<string>();
    list.forEach((a: unknown, index) => {
      const error = `${label}: проверь объект scene.${kind}[${index}]`;
      if (!isRecord(a) || !isNonEmptyString(a.id) || ids.has(a.id)) {
        errors.push(`${error}: нужен уникальный id.`);
        return;
      }
      ids.add(a.id);
      const size = kind === 'frogs' ? a.scale : a.widthPx;
      if (
        !Number.isFinite(a.x) ||
        !Number.isFinite(a.y) ||
        typeof size !== 'number' ||
        !Number.isFinite(size) ||
        size <= 0 ||
        (kind === 'props' && !isNonEmptyString(a.src)) ||
        ['phrase', 'tapPhrase', 'label', 'animation', 'emotion', 'tapEmotion'].some(
          (k) => a[k] != null && typeof a[k] !== 'string',
        )
      )
        errors.push(`${error}: координаты, размеры, текст или src.`);
    });
  }
}

/** Проверяет одно задание и возвращает нормализованную копию (или null при ошибках). */
function validateTask(
  rawTask: unknown,
  label: string,
  errors: string[],
): Record<string, unknown> | null {
  if (!isRecord(rawTask)) {
    errors.push(`${label}: задание должно быть объектом.`);
    return null;
  }

  const errorCountBefore = errors.length;
  const task: Record<string, unknown> = { ...rawTask };

  if (task.scene != null) validateScene(task.scene, label, errors);
  if (!isNonEmptyString(task.id)) {
    errors.push(`${label}: отсутствует id задания.`);
  }
  if (!isNonEmptyString(task.petPhrase)) {
    errors.push(`${label}: отсутствует petPhrase.`);
  }
  if (!isNonEmptyString(task.translation)) {
    errors.push(`${label}: отсутствует translation.`);
  }

  const type = task.type ?? 'chunk_builder';
  if (!isTaskType(type)) {
    errors.push(
      `${label}: неизвестный тип задания «${String(task.type)}» (допустимо: ${TASK_TYPES.join(', ')}).`,
    );
    return null;
  }

  if (type === 'word_intro' || type === 'context_choice') {
    validateChoiceOptions(task, label, errors);
  } else if (type === 'chunk_builder') {
    const words = task.words;
    const wordIds = new Set<string>();

    if (!Array.isArray(words) || words.length === 0) {
      errors.push(`${label}: нужно непустое поле words.`);
    } else {
      words.forEach((word, index) => {
        if (!isRecord(word)) {
          errors.push(`${label}: слово words[${index}] должно быть объектом.`);
          return;
        }
        if (!isNonEmptyString(word.id)) {
          errors.push(`${label}: у слова words[${index}] отсутствует id.`);
          return;
        }
        if (!isNonEmptyString(word.text)) {
          errors.push(`${label}: у слова «${word.id}» отсутствует текст.`);
        }
        wordIds.add(word.id);
      });
    }

    const correctWordIds = task.correctWordIds;
    if (!Array.isArray(correctWordIds) || correctWordIds.length === 0) {
      errors.push(`${label}: нужно непустое поле correctWordIds.`);
    } else {
      correctWordIds.forEach((wordId, index) => {
        if (!isNonEmptyString(wordId)) {
          errors.push(`${label}: correctWordIds[${index}] должен быть строкой.`);
        } else if (wordIds.size > 0 && !wordIds.has(wordId)) {
          errors.push(`${label}: correctWordIds[${index}] = «${wordId}» отсутствует в words.`);
        }
      });
    }
  } else if (type === 'fix_error') {
    let sentenceWords = Array.isArray(task.sentenceWords) ? task.sentenceWords : undefined;

    // Старый/краткий формат: слова можно взять из сообщения с ошибкой.
    if ((!sentenceWords || sentenceWords.length === 0) && Array.isArray(task.messages)) {
      const preferredIndex =
        typeof task.errorMessageIndex === 'number' ? task.errorMessageIndex : -1;
      const preferred =
        preferredIndex >= 0 && preferredIndex < task.messages.length
          ? task.messages[preferredIndex]
          : undefined;
      const message =
        isRecord(preferred) && Array.isArray(preferred.words)
          ? preferred
          : task.messages.find(
              (item): item is Record<string, unknown> =>
                isRecord(item) && Array.isArray(item.words),
            );
      if (isRecord(message) && Array.isArray(message.words)) {
        sentenceWords = message.words;
      }
    }

    if (!sentenceWords || sentenceWords.length === 0) {
      errors.push(`${label}: нужно поле sentenceWords (или messages с words).`);
    } else if (!sentenceWords.every(isNonEmptyString)) {
      errors.push(`${label}: sentenceWords должен состоять из непустых строк.`);
    } else {
      task.sentenceWords = sentenceWords;
      const errorWordIndex = task.errorWordIndex;
      if (
        typeof errorWordIndex !== 'number' ||
        !Number.isInteger(errorWordIndex) ||
        errorWordIndex < 0 ||
        errorWordIndex >= sentenceWords.length
      ) {
        errors.push(
          `${label}: errorWordIndex должен быть целым числом от 0 до ${sentenceWords.length - 1}.`,
        );
      }
    }

    const correctionOptions = task.correctionOptions;
    if (!Array.isArray(correctionOptions) || correctionOptions.length === 0) {
      errors.push(`${label}: нужно непустое поле correctionOptions.`);
    } else {
      const optionIds = new Set<string>();
      correctionOptions.forEach((option, index) => {
        if (!isRecord(option)) {
          errors.push(`${label}: correctionOptions[${index}] должно быть объектом.`);
          return;
        }
        if (!isNonEmptyString(option.id)) {
          errors.push(`${label}: у correctionOptions[${index}] отсутствует id.`);
          return;
        }
        if (!isNonEmptyString(option.text)) {
          errors.push(`${label}: у варианта «${option.id}» отсутствует текст.`);
        }
        optionIds.add(option.id);
      });

      const correctOptionId = task.correctOptionId;
      if (!isNonEmptyString(correctOptionId)) {
        errors.push(`${label}: не указан correctOptionId.`);
      } else if (!optionIds.has(correctOptionId)) {
        errors.push(
          `${label}: correctOptionId «${correctOptionId}» отсутствует в correctionOptions.`,
        );
      }
    }

    if (!isNonEmptyString(task.ruleHint)) {
      errors.push(`${label}: отсутствует ruleHint.`);
    }
  } else if (type === 'swipe_check') {
    if (!isNonEmptyString(task.leftLabel)) {
      errors.push(`${label}: отсутствует leftLabel.`);
    }
    if (!isNonEmptyString(task.rightLabel)) {
      errors.push(`${label}: отсутствует rightLabel.`);
    }
    if (task.correctSide !== 'left' && task.correctSide !== 'right') {
      errors.push(`${label}: correctSide должен быть 'left' или 'right'.`);
    }

    if (task.cards !== undefined) {
      if (!Array.isArray(task.cards) || task.cards.length === 0) {
        errors.push(`${label}: cards должно быть непустым массивом.`);
      } else {
        task.cards.forEach((card, index) => {
          if (!isRecord(card)) {
            errors.push(`${label}: cards[${index}] должно быть объектом.`);
            return;
          }
          if (!isNonEmptyString(card.id)) {
            errors.push(`${label}: у cards[${index}] отсутствует id.`);
          }
          if (!isNonEmptyString(card.text)) {
            errors.push(`${label}: у cards[${index}] отсутствует text.`);
          }
          if (card.correctSide !== 'left' && card.correctSide !== 'right') {
            errors.push(`${label}: у cards[${index}] correctSide должен быть 'left' или 'right'.`);
          }
        });
      }
    }
  }

  return errors.length === errorCountBefore ? task : null;
}

/** Проверяет словарь урока (если он есть) и возвращает нормализованный объект. */
function validateDictionary(
  rawDictionary: unknown,
  label: string,
  errors: string[],
): Record<string, unknown> | undefined {
  if (rawDictionary === undefined) {
    return undefined;
  }
  if (!isRecord(rawDictionary)) {
    errors.push(`${label}: dictionary должен быть объектом.`);
    return undefined;
  }

  const result: Record<string, unknown> = {};
  for (const section of ['phrases', 'words'] as const) {
    const source = rawDictionary[section];
    if (source === undefined) {
      continue;
    }
    if (!isRecord(source)) {
      errors.push(`${label}: dictionary.${section} должен быть объектом.`);
      continue;
    }
    const normalized: Record<string, string> = {};
    for (const [key, value] of Object.entries(source)) {
      if (!isNonEmptyString(key) || !isNonEmptyString(value)) {
        errors.push(`${label}: dictionary.${section} содержит пустой ключ или перевод.`);
        continue;
      }
      normalized[key] = value;
    }
    result[section] = normalized;
  }

  return result;
}

/** Проверяет урок целиком и возвращает нормализованную копию (или null). */
function validateLesson(rawLesson: unknown, label: string, errors: string[]): Lesson | null {
  if (!isRecord(rawLesson)) {
    errors.push(`${label}: урок должен быть объектом.`);
    return null;
  }

  const errorCountBefore = errors.length;
  const lessonLabel = isNonEmptyString(rawLesson.id) ? `${label} (${rawLesson.id})` : label;

  if (!isNonEmptyString(rawLesson.id)) {
    errors.push(`${label}: отсутствует id урока.`);
  }
  if (!isNonEmptyString(rawLesson.title)) {
    errors.push(`${lessonLabel}: отсутствует title.`);
  }
  if (!isNonEmptyString(rawLesson.instruction)) {
    errors.push(`${lessonLabel}: отсутствует instruction.`);
  }

  const tasks = rawLesson.tasks;
  let normalizedTasks: Record<string, unknown>[] = [];
  if (!Array.isArray(tasks) || tasks.length === 0) {
    errors.push(`${lessonLabel}: tasks должен быть непустым массивом.`);
  } else {
    normalizedTasks = tasks
      .map((task, index) => validateTask(task, `${lessonLabel}, задание #${index + 1}`, errors))
      .filter((task): task is Record<string, unknown> => task !== null);
  }

  const dictionary = validateDictionary(rawLesson.dictionary, lessonLabel, errors);

  if (rawLesson.xpReward !== undefined && typeof rawLesson.xpReward !== 'number') {
    errors.push(`${lessonLabel}: xpReward должен быть числом.`);
  }
  if (rawLesson.mode !== undefined && rawLesson.mode !== 'choice' && rawLesson.mode !== 'voice') {
    errors.push(`${lessonLabel}: mode должен быть 'choice' или 'voice'.`);
  }
  if (rawLesson.order !== undefined && typeof rawLesson.order !== 'number') {
    errors.push(`${lessonLabel}: order должен быть числом.`);
  }
  if (rawLesson.afterLessonId !== undefined && !isNonEmptyString(rawLesson.afterLessonId)) {
    errors.push(`${lessonLabel}: afterLessonId должен быть непустой строкой.`);
  }
  if (rawLesson.mapX !== undefined) {
    const mapX = rawLesson.mapX;
    if (typeof mapX !== 'number' || !Number.isFinite(mapX) || mapX < 20 || mapX > 268) {
      errors.push(`${lessonLabel}: mapX должен быть конечным числом от 20 до 268.`);
    }
  }

  if (errors.length !== errorCountBefore) {
    return null;
  }

  const lesson: Record<string, unknown> = {
    ...rawLesson,
    tasks: normalizedTasks,
    // Обязательные поля контракта: подставляем дефолты, если их нет в JSON.
    xpReward: typeof rawLesson.xpReward === 'number' ? rawLesson.xpReward : 15,
    mode: rawLesson.mode ?? 'choice',
  };
  if (dictionary !== undefined) {
    lesson.dictionary = dictionary;
  }

  return lesson as unknown as Lesson;
}

/**
 * Разбирает строку JSON с уроком/уроками.
 * Возвращает либо валидные уроки, либо список понятных ошибок на русском.
 */
export function parseLessonsFromJson(rawJson: string): LessonJsonParseResult {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return { ok: false, errors: ['Файл пуст: вставь JSON с уроком или массивом уроков.'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, errors: [`Синтаксическая ошибка JSON: ${message}`] };
  }

  let rawLessons: unknown[];
  if (Array.isArray(parsed)) {
    rawLessons = parsed;
  } else if (isRecord(parsed)) {
    if (parsed.lessons !== undefined) {
      if (!Array.isArray(parsed.lessons)) {
        return { ok: false, errors: ['Поле lessons должно быть массивом уроков.'] };
      }
      rawLessons = parsed.lessons;
    } else if (parsed.lesson !== undefined) {
      rawLessons = [parsed.lesson];
    } else if (parsed.id !== undefined || parsed.tasks !== undefined) {
      // Одиночный объект урока без обёртки.
      rawLessons = [parsed];
    } else {
      return {
        ok: false,
        errors: ['Не найден урок: ожидался объект урока, массив уроков или поле lesson/lessons.'],
      };
    }
  } else {
    return {
      ok: false,
      errors: ['Корень JSON должен быть объектом урока или массивом уроков.'],
    };
  }

  if (rawLessons.length === 0) {
    return { ok: false, errors: ['Список уроков пуст: добавь хотя бы один урок.'] };
  }

  const errors: string[] = [];
  const lessons: Lesson[] = [];
  rawLessons.forEach((rawLesson, index) => {
    const lesson = validateLesson(rawLesson, `Урок #${index + 1}`, errors);
    if (lesson !== null) {
      lessons.push(lesson);
    }
  });

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, lessons };
}
