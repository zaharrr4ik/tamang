import type { Lesson } from '@/types';

/** Награда настроением за верный ответ (зафиксировано контрактом: +4). */
export const LESSON_CORRECT_MOOD_GAIN = 4;

/**
 * Мок-уроки английского языка.
 * Каждый урок — последовательность из 4–5 заданий (Lesson.tasks).
 * Логика задания: питомец «говорит» английскую фразу, игрок собирает её перевод
 * из банка русских слов (в банке есть дистракторы — лишние слова).
 *
 * Правила данных:
 *  - все id слов внутри урока уникальны;
 *  - correctWordIds ссылаются ТОЛЬКО на существующие words.id и задают верный порядок;
 *  - translation совпадает с фразой, собранной из правильных слов в правильном порядке
 *    (слова соединяются через пробел, знаки препинания входят в текст слов).
 *
 * Структура готова к будущему импорту из JSON/админки: урок = метаданные + tasks.
 */
/**
 * Основные уроки главы: кувшинки на тропе карты болота.
 * Именно этот массив задаёт змейку карты и порядок прохождения главы.
 */
export const mainLessons: Lesson[] = [
  {
    id: 'lesson-greetings',
    title: 'Приветствие',
    instruction: 'Собери перевод фразы питомца на русский язык.',
    xpReward: 10,
    mode: 'choice',
    tasks: [
      {
        id: 'greetings-1',
        petPhrase: 'Hello! How are you?',
        translation: 'Привет! Как дела?',
        words: [
          { id: 'greet-1-1', text: 'Привет!' },
          { id: 'greet-1-2', text: 'Как' },
          { id: 'greet-1-3', text: 'дела?' },
          { id: 'greet-1-4', text: 'спасибо' },
          { id: 'greet-1-5', text: 'ты' },
          { id: 'greet-1-6', text: 'хорошо' },
        ],
        correctWordIds: ['greet-1-1', 'greet-1-2', 'greet-1-3'],
      },
      {
        id: 'greetings-2',
        petPhrase: 'Good morning, my friend!',
        translation: 'Доброе утро, мой друг!',
        words: [
          { id: 'greet-2-1', text: 'Доброе' },
          { id: 'greet-2-2', text: 'утро,' },
          { id: 'greet-2-3', text: 'мой' },
          { id: 'greet-2-4', text: 'друг!' },
          { id: 'greet-2-5', text: 'вечер,' },
          { id: 'greet-2-6', text: 'враг!' },
        ],
        correctWordIds: ['greet-2-1', 'greet-2-2', 'greet-2-3', 'greet-2-4'],
      },
      {
        id: 'greetings-3',
        petPhrase: 'What is your name?',
        translation: 'Как тебя зовут?',
        words: [
          { id: 'greet-3-1', text: 'Как' },
          { id: 'greet-3-2', text: 'тебя' },
          { id: 'greet-3-3', text: 'зовут?' },
          { id: 'greet-3-4', text: 'меня' },
          { id: 'greet-3-5', text: 'где' },
          { id: 'greet-3-6', text: 'живёшь?' },
        ],
        correctWordIds: ['greet-3-1', 'greet-3-2', 'greet-3-3'],
      },
      {
        id: 'greetings-4',
        petPhrase: 'Nice to meet you!',
        translation: 'Приятно познакомиться!',
        words: [
          { id: 'greet-4-1', text: 'Приятно' },
          { id: 'greet-4-2', text: 'познакомиться!' },
          { id: 'greet-4-3', text: 'До' },
          { id: 'greet-4-4', text: 'свидания!' },
          { id: 'greet-4-5', text: 'снова' },
        ],
        correctWordIds: ['greet-4-1', 'greet-4-2'],
      },
      {
        id: 'greetings-5',
        petPhrase: 'See you tomorrow!',
        translation: 'До завтра!',
        words: [
          { id: 'greet-5-1', text: 'До' },
          { id: 'greet-5-2', text: 'завтра!' },
          { id: 'greet-5-3', text: 'сегодня!' },
          { id: 'greet-5-4', text: 'встречи' },
        ],
        correctWordIds: ['greet-5-1', 'greet-5-2'],
      },
    ],
  },
  {
    id: 'lesson-breakfast',
    title: 'Завтрак',
    instruction: 'Собери перевод на русский: что хочет сделать питомец?',
    xpReward: 15,
    mode: 'choice',
    tasks: [
      {
        id: 'breakfast-1',
        petPhrase: 'I want to eat an apple.',
        translation: 'Я хочу съесть яблоко.',
        words: [
          { id: 'meal-1-1', text: 'Я' },
          { id: 'meal-1-2', text: 'хочу' },
          { id: 'meal-1-3', text: 'съесть' },
          { id: 'meal-1-4', text: 'яблоко.' },
          { id: 'meal-1-5', text: 'пить' },
          { id: 'meal-1-6', text: 'банан.' },
        ],
        correctWordIds: ['meal-1-1', 'meal-1-2', 'meal-1-3', 'meal-1-4'],
      },
      {
        id: 'breakfast-2',
        petPhrase: 'I drink tea with milk.',
        translation: 'Я пью чай с молоком.',
        words: [
          { id: 'meal-2-1', text: 'Я' },
          { id: 'meal-2-2', text: 'пью' },
          { id: 'meal-2-3', text: 'чай' },
          { id: 'meal-2-4', text: 'с' },
          { id: 'meal-2-5', text: 'молоком.' },
          { id: 'meal-2-6', text: 'кофе,' },
          { id: 'meal-2-7', text: 'без' },
        ],
        correctWordIds: ['meal-2-1', 'meal-2-2', 'meal-2-3', 'meal-2-4', 'meal-2-5'],
      },
      {
        id: 'breakfast-3',
        petPhrase: 'The bread is very tasty.',
        translation: 'Хлеб очень вкусный.',
        words: [
          { id: 'meal-3-1', text: 'Хлеб' },
          { id: 'meal-3-2', text: 'очень' },
          { id: 'meal-3-3', text: 'вкусный.' },
          { id: 'meal-3-4', text: 'сыр' },
          { id: 'meal-3-5', text: 'сладкий' },
          { id: 'meal-3-6', text: 'не' },
        ],
        correctWordIds: ['meal-3-1', 'meal-3-2', 'meal-3-3'],
      },
      {
        id: 'breakfast-4',
        petPhrase: 'Give me some cheese, please.',
        translation: 'Дай мне сыра, пожалуйста.',
        words: [
          { id: 'meal-4-1', text: 'Дай' },
          { id: 'meal-4-2', text: 'мне' },
          { id: 'meal-4-3', text: 'сыра,' },
          { id: 'meal-4-4', text: 'пожалуйста.' },
          { id: 'meal-4-5', text: 'хлеба' },
          { id: 'meal-4-6', text: 'спасибо' },
        ],
        correctWordIds: ['meal-4-1', 'meal-4-2', 'meal-4-3', 'meal-4-4'],
      },
      {
        id: 'breakfast-5',
        petPhrase: 'I like eggs for breakfast.',
        translation: 'Я люблю яйца на завтрак.',
        words: [
          { id: 'meal-5-1', text: 'Я' },
          { id: 'meal-5-2', text: 'люблю' },
          { id: 'meal-5-3', text: 'яйца' },
          { id: 'meal-5-4', text: 'на' },
          { id: 'meal-5-5', text: 'завтрак.' },
          { id: 'meal-5-6', text: 'кашу' },
          { id: 'meal-5-7', text: 'ужин' },
        ],
        correctWordIds: ['meal-5-1', 'meal-5-2', 'meal-5-3', 'meal-5-4', 'meal-5-5'],
      },
    ],
  },
  {
    id: 'lesson-cat',
    title: 'Питомец и кот',
    instruction: 'Собери перевод фразы на русский язык.',
    xpReward: 20,
    mode: 'choice',
    tasks: [
      {
        id: 'cat-1',
        petPhrase: 'My cat likes milk and fish.',
        translation: 'Моя кошка любит молоко и рыбу.',
        words: [
          { id: 'cat-1-1', text: 'Моя' },
          { id: 'cat-1-2', text: 'кошка' },
          { id: 'cat-1-3', text: 'любит' },
          { id: 'cat-1-4', text: 'молоко' },
          { id: 'cat-1-5', text: 'и' },
          { id: 'cat-1-6', text: 'рыбу.' },
          { id: 'cat-1-7', text: 'собака' },
          { id: 'cat-1-8', text: 'мясо.' },
        ],
        correctWordIds: ['cat-1-1', 'cat-1-2', 'cat-1-3', 'cat-1-4', 'cat-1-5', 'cat-1-6'],
      },
      {
        id: 'cat-2',
        petPhrase: 'The dog is sleeping on the sofa.',
        translation: 'Собака спит на диване.',
        words: [
          { id: 'cat-2-1', text: 'Собака' },
          { id: 'cat-2-2', text: 'спит' },
          { id: 'cat-2-3', text: 'на' },
          { id: 'cat-2-4', text: 'диване.' },
          { id: 'cat-2-5', text: 'кошка' },
          { id: 'cat-2-6', text: 'кресле' },
        ],
        correctWordIds: ['cat-2-1', 'cat-2-2', 'cat-2-3', 'cat-2-4'],
      },
      {
        id: 'cat-3',
        petPhrase: 'My pet is very funny.',
        translation: 'Мой питомец очень смешной.',
        words: [
          { id: 'cat-3-1', text: 'Мой' },
          { id: 'cat-3-2', text: 'питомец' },
          { id: 'cat-3-3', text: 'очень' },
          { id: 'cat-3-4', text: 'смешной.' },
          { id: 'cat-3-5', text: 'кот' },
          { id: 'cat-3-6', text: 'грустный' },
        ],
        correctWordIds: ['cat-3-1', 'cat-3-2', 'cat-3-3', 'cat-3-4'],
      },
      {
        id: 'cat-4',
        petPhrase: 'The cat plays with a ball.',
        translation: 'Кошка играет с мячом.',
        words: [
          { id: 'cat-4-1', text: 'Кошка' },
          { id: 'cat-4-2', text: 'играет' },
          { id: 'cat-4-3', text: 'с' },
          { id: 'cat-4-4', text: 'мячом.' },
          { id: 'cat-4-5', text: 'собака' },
          { id: 'cat-4-6', text: 'палкой' },
        ],
        correctWordIds: ['cat-4-1', 'cat-4-2', 'cat-4-3', 'cat-4-4'],
      },
      {
        id: 'cat-5',
        petPhrase: 'We love our pets.',
        translation: 'Мы любим наших питомцев.',
        words: [
          { id: 'cat-5-1', text: 'Мы' },
          { id: 'cat-5-2', text: 'любим' },
          { id: 'cat-5-3', text: 'наших' },
          { id: 'cat-5-4', text: 'питомцев.' },
          { id: 'cat-5-5', text: 'они' },
          { id: 'cat-5-6', text: 'чужих' },
        ],
        correctWordIds: ['cat-5-1', 'cat-5-2', 'cat-5-3', 'cat-5-4'],
      },
    ],
  },
  {
    id: 'lesson-politeness',
    title: 'Вежливость',
    instruction: 'Собери перевод фразы на русский язык.',
    xpReward: 20,
    mode: 'choice',
    tasks: [
      {
        id: 'politeness-1',
        petPhrase: 'Good morning! Thank you for the help.',
        translation: 'Доброе утро! Спасибо за помощь.',
        words: [
          { id: 'polite-1-1', text: 'Доброе' },
          { id: 'polite-1-2', text: 'утро!' },
          { id: 'polite-1-3', text: 'Спасибо' },
          { id: 'polite-1-4', text: 'за' },
          { id: 'polite-1-5', text: 'помощь.' },
          { id: 'polite-1-6', text: 'пожалуйста,' },
          { id: 'polite-1-7', text: 'ночь.' },
        ],
        correctWordIds: [
          'polite-1-1',
          'polite-1-2',
          'polite-1-3',
          'polite-1-4',
          'polite-1-5',
        ],
      },
      {
        id: 'politeness-2',
        petPhrase: 'Please, excuse me.',
        translation: 'Пожалуйста, извините меня.',
        words: [
          { id: 'polite-2-1', text: 'Пожалуйста,' },
          { id: 'polite-2-2', text: 'извините' },
          { id: 'polite-2-3', text: 'меня.' },
          { id: 'polite-2-4', text: 'спасибо' },
          { id: 'polite-2-5', text: 'простите' },
        ],
        correctWordIds: ['polite-2-1', 'polite-2-2', 'polite-2-3'],
      },
      {
        id: 'politeness-3',
        petPhrase: 'Thank you very much!',
        translation: 'Большое спасибо!',
        words: [
          { id: 'polite-3-1', text: 'Большое' },
          { id: 'polite-3-2', text: 'спасибо!' },
          { id: 'polite-3-3', text: 'пожалуйста!' },
          { id: 'polite-3-4', text: 'огромное' },
        ],
        correctWordIds: ['polite-3-1', 'polite-3-2'],
      },
      {
        id: 'politeness-4',
        petPhrase: 'Good evening, madam!',
        translation: 'Добрый вечер, мадам!',
        words: [
          { id: 'polite-4-1', text: 'Добрый' },
          { id: 'polite-4-2', text: 'вечер,' },
          { id: 'polite-4-3', text: 'мадам!' },
          { id: 'polite-4-4', text: 'доброе' },
          { id: 'polite-4-5', text: 'утро!' },
        ],
        correctWordIds: ['polite-4-1', 'polite-4-2', 'polite-4-3'],
      },
      {
        id: 'politeness-5',
        petPhrase: 'I am sorry for being late.',
        translation: 'Извините за опоздание.',
        words: [
          { id: 'polite-5-1', text: 'Извините' },
          { id: 'polite-5-2', text: 'за' },
          { id: 'polite-5-3', text: 'опоздание.' },
          { id: 'polite-5-4', text: 'спасибо' },
          { id: 'polite-5-5', text: 'помощь' },
        ],
        correctWordIds: ['polite-5-1', 'polite-5-2', 'polite-5-3'],
      },
    ],
  },
  {
    id: 'lesson-airport',
    title: 'В аэропорту',
    instruction: 'Собери перевод фразы питомца на русский язык.',
    xpReward: 15,
    mode: 'choice',
    tasks: [
      {
        id: 'airport-1',
        petPhrase: 'Where is my passport?',
        translation: 'Где мой паспорт?',
        words: [
          { id: 'air-1-1', text: 'Где' },
          { id: 'air-1-2', text: 'мой' },
          { id: 'air-1-3', text: 'паспорт?' },
          { id: 'air-1-4', text: 'билет?' },
          { id: 'air-1-5', text: 'твой' },
          { id: 'air-1-6', text: 'чемодан' },
        ],
        correctWordIds: ['air-1-1', 'air-1-2', 'air-1-3'],
      },
      {
        id: 'airport-2',
        petPhrase: 'I have one small bag.',
        translation: 'У меня одна маленькая сумка.',
        words: [
          { id: 'air-2-1', text: 'У' },
          { id: 'air-2-2', text: 'меня' },
          { id: 'air-2-3', text: 'одна' },
          { id: 'air-2-4', text: 'маленькая' },
          { id: 'air-2-5', text: 'сумка.' },
          { id: 'air-2-6', text: 'большая' },
          { id: 'air-2-7', text: 'два' },
        ],
        correctWordIds: ['air-2-1', 'air-2-2', 'air-2-3', 'air-2-4', 'air-2-5'],
      },
      {
        id: 'airport-3',
        petPhrase: 'The plane leaves soon.',
        translation: 'Самолёт скоро улетает.',
        words: [
          { id: 'air-3-1', text: 'Самолёт' },
          { id: 'air-3-2', text: 'скоро' },
          { id: 'air-3-3', text: 'улетает.' },
          { id: 'air-3-4', text: 'поезд' },
          { id: 'air-3-5', text: 'поздно' },
          { id: 'air-3-6', text: 'приехал.' },
        ],
        correctWordIds: ['air-3-1', 'air-3-2', 'air-3-3'],
      },
      {
        id: 'airport-4',
        petPhrase: 'Show your ticket, please.',
        translation: 'Покажите ваш билет, пожалуйста.',
        words: [
          { id: 'air-4-1', text: 'Покажите' },
          { id: 'air-4-2', text: 'ваш' },
          { id: 'air-4-3', text: 'билет,' },
          { id: 'air-4-4', text: 'пожалуйста.' },
          { id: 'air-4-5', text: 'паспорт,' },
          { id: 'air-4-6', text: 'спасибо.' },
        ],
        correctWordIds: ['air-4-1', 'air-4-2', 'air-4-3', 'air-4-4'],
      },
    ],
  },
  {
    id: 'lesson-hotel',
    title: 'В отеле',
    instruction: 'Собери перевод фразы питомца на русский язык.',
    xpReward: 15,
    mode: 'choice',
    tasks: [
      {
        id: 'hotel-1',
        petPhrase: 'I booked a room.',
        translation: 'Я забронировал номер.',
        words: [
          { id: 'hot-1-1', text: 'Я' },
          { id: 'hot-1-2', text: 'забронировал' },
          { id: 'hot-1-3', text: 'номер.' },
          { id: 'hot-1-4', text: 'купил' },
          { id: 'hot-1-5', text: 'дом.' },
          { id: 'hot-1-6', text: 'Мы' },
        ],
        correctWordIds: ['hot-1-1', 'hot-1-2', 'hot-1-3'],
      },
      {
        id: 'hotel-2',
        petPhrase: 'Here is your room key.',
        translation: 'Вот ключ от вашего номера.',
        words: [
          { id: 'hot-2-1', text: 'Вот' },
          { id: 'hot-2-2', text: 'ключ' },
          { id: 'hot-2-3', text: 'от' },
          { id: 'hot-2-4', text: 'вашего' },
          { id: 'hot-2-5', text: 'номера.' },
          { id: 'hot-2-6', text: 'карта' },
          { id: 'hot-2-7', text: 'двери.' },
        ],
        correctWordIds: ['hot-2-1', 'hot-2-2', 'hot-2-3', 'hot-2-4', 'hot-2-5'],
      },
      {
        id: 'hotel-3',
        petPhrase: 'Is breakfast included?',
        translation: 'Завтрак включён?',
        words: [
          { id: 'hot-3-1', text: 'Завтрак' },
          { id: 'hot-3-2', text: 'включён?' },
          { id: 'hot-3-3', text: 'Ужин' },
          { id: 'hot-3-4', text: 'готов?' },
          { id: 'hot-3-5', text: 'нет' },
        ],
        correctWordIds: ['hot-3-1', 'hot-3-2'],
      },
      {
        id: 'hotel-4',
        petPhrase: 'The view is amazing!',
        translation: 'Вид просто потрясающий!',
        words: [
          { id: 'hot-4-1', text: 'Вид' },
          { id: 'hot-4-2', text: 'просто' },
          { id: 'hot-4-3', text: 'потрясающий!' },
          { id: 'hot-4-4', text: 'ужасный!' },
          { id: 'hot-4-5', text: 'город' },
        ],
        correctWordIds: ['hot-4-1', 'hot-4-2', 'hot-4-3'],
      },
    ],
  },
];

/**
 * Бонусные уроки: ответвления от основных кувшинок карты.
 * `node-coins` — слева от узла, `node-loot` — справа; оба открываются за ключики
 * только после прохождения своего `anchorLessonId` и дают награду один раз.
 * Звёзд за них не начисляют — только монеты/XP за прохождение (порог точности 70%).
 */
export const bonusLessons: Lesson[] = [
  {
    id: 'node-coins',
    title: 'Золотая кувшинка',
    instruction: 'Собери перевод фразы питомца на русский язык.',
    xpReward: 0,
    mode: 'choice',
    kind: 'coins',
    anchorLessonId: 'lesson-cat',
    keyCost: 3,
    tasks: [
      {
        id: 'coins-1',
        petPhrase: 'I have five coins.',
        translation: 'У меня пять монет.',
        words: [
          { id: 'coin-1-1', text: 'У' },
          { id: 'coin-1-2', text: 'меня' },
          { id: 'coin-1-3', text: 'пять' },
          { id: 'coin-1-4', text: 'монет.' },
          { id: 'coin-1-5', text: 'четыре' },
          { id: 'coin-1-6', text: 'ключ' },
        ],
        correctWordIds: ['coin-1-1', 'coin-1-2', 'coin-1-3', 'coin-1-4'],
      },
      {
        id: 'coins-2',
        petPhrase: 'This coin is very old.',
        translation: 'Эта монета очень старая.',
        words: [
          { id: 'coin-2-1', text: 'Эта' },
          { id: 'coin-2-2', text: 'монета' },
          { id: 'coin-2-3', text: 'очень' },
          { id: 'coin-2-4', text: 'старая.' },
          { id: 'coin-2-5', text: 'новая' },
          { id: 'coin-2-6', text: 'золотая' },
        ],
        correctWordIds: ['coin-2-1', 'coin-2-2', 'coin-2-3', 'coin-2-4'],
      },
      {
        id: 'coins-3',
        petPhrase: 'Give me the gold, please.',
        translation: 'Дай мне золото, пожалуйста.',
        words: [
          { id: 'coin-3-1', text: 'Дай' },
          { id: 'coin-3-2', text: 'мне' },
          { id: 'coin-3-3', text: 'золото,' },
          { id: 'coin-3-4', text: 'пожалуйста.' },
          { id: 'coin-3-5', text: 'серебро' },
          { id: 'coin-3-6', text: 'спасибо' },
        ],
        correctWordIds: ['coin-3-1', 'coin-3-2', 'coin-3-3', 'coin-3-4'],
      },
      {
        id: 'coins-4',
        petPhrase: 'Money cannot buy friends.',
        translation: 'Деньги не могут купить друзей.',
        words: [
          { id: 'coin-4-1', text: 'Деньги' },
          { id: 'coin-4-2', text: 'не' },
          { id: 'coin-4-3', text: 'могут' },
          { id: 'coin-4-4', text: 'купить' },
          { id: 'coin-4-5', text: 'друзей.' },
          { id: 'coin-4-6', text: 'всё' },
          { id: 'coin-4-7', text: 'купили' },
        ],
        correctWordIds: ['coin-4-1', 'coin-4-2', 'coin-4-3', 'coin-4-4', 'coin-4-5'],
      },
    ],
  },
  {
    id: 'node-loot',
    title: 'Кладовая кувшинка',
    instruction: 'Собери перевод фразы питомца на русский язык.',
    xpReward: 0,
    mode: 'choice',
    kind: 'loot',
    anchorLessonId: 'lesson-cat',
    keyCost: 5,
    tasks: [
      {
        id: 'loot-1',
        petPhrase: 'I found an old map.',
        translation: 'Я нашёл старую карту.',
        words: [
          { id: 'loot-1-1', text: 'Я' },
          { id: 'loot-1-2', text: 'нашёл' },
          { id: 'loot-1-3', text: 'старую' },
          { id: 'loot-1-4', text: 'карту.' },
          { id: 'loot-1-5', text: 'новый' },
          { id: 'loot-1-6', text: 'клад' },
        ],
        correctWordIds: ['loot-1-1', 'loot-1-2', 'loot-1-3', 'loot-1-4'],
      },
      {
        id: 'loot-2',
        petPhrase: 'The chest is full of treasure.',
        translation: 'Сундук полон сокровищ.',
        words: [
          { id: 'loot-2-1', text: 'Сундук' },
          { id: 'loot-2-2', text: 'полон' },
          { id: 'loot-2-3', text: 'сокровищ.' },
          { id: 'loot-2-4', text: 'пуст' },
          { id: 'loot-2-5', text: 'камней' },
        ],
        correctWordIds: ['loot-2-1', 'loot-2-2', 'loot-2-3'],
      },
      {
        id: 'loot-3',
        petPhrase: 'Let us open the chest.',
        translation: 'Давай откроем сундук.',
        words: [
          { id: 'loot-3-1', text: 'Давай' },
          { id: 'loot-3-2', text: 'откроем' },
          { id: 'loot-3-3', text: 'сундук.' },
          { id: 'loot-3-4', text: 'закроем' },
          { id: 'loot-3-5', text: 'карту' },
        ],
        correctWordIds: ['loot-3-1', 'loot-3-2', 'loot-3-3'],
      },
      {
        id: 'loot-4',
        petPhrase: 'The treasure is under the bridge.',
        translation: 'Сокровище под мостом.',
        words: [
          { id: 'loot-4-1', text: 'Сокровище' },
          { id: 'loot-4-2', text: 'под' },
          { id: 'loot-4-3', text: 'мостом.' },
          { id: 'loot-4-4', text: 'над' },
          { id: 'loot-4-5', text: 'кувшинкой' },
        ],
        correctWordIds: ['loot-4-1', 'loot-4-2', 'loot-4-3'],
      },
    ],
  },
];

/** Все уроки игры: основные кувшинки тропы + бонусные ответвления. */
export const lessons: Lesson[] = [...mainLessons, ...bonusLessons];
