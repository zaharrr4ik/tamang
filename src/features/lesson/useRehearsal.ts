import { useState } from 'react';
import { createStore, useStore } from 'zustand';
import { isTaskAnswerCorrect, useLessonStore, type LessonStoreState } from '@/store';
import type { Lesson } from '@/types';

type Playback = Pick<
  LessonStoreState,
  | 'status'
  | 'currentTaskIndex'
  | 'selectedWordIds'
  | 'taskStatuses'
  | 'answerRun'
  | 'selectChoice'
  | 'selectWord'
  | 'clearAnswer'
  | 'removeWordAt'
  | 'checkAnswer'
  | 'nextTask'
>;

// Synchronous select + check (one event) like the real session, but this store
// has no persistence, key costs, rewards or access to player progression.
function sandbox(lesson: Lesson) {
  return createStore<Playback & { seek: (index: number) => void }>((set, get) => ({
    currentTaskIndex: 0,
    status: 'assembling',
    selectedWordIds: [],
    taskStatuses: lesson.tasks.map(() => 'pending'),
    answerRun: 0,
    seek: (index) => set({ currentTaskIndex: index, selectedWordIds: [], status: 'assembling' }),
    selectChoice: (id) => set({ selectedWordIds: [id] }),
    selectWord: (id) => set((s) => ({ selectedWordIds: [...new Set([...s.selectedWordIds, id])] })),
    clearAnswer: () => set({ selectedWordIds: [], status: 'assembling' }),
    removeWordAt: (index) =>
      set((s) => ({ selectedWordIds: s.selectedWordIds.filter((_, i) => i !== index) })),
    checkAnswer: () => {
      const { currentTaskIndex, selectedWordIds, taskStatuses, answerRun } = get();
      const correct = isTaskAnswerCorrect(lesson.tasks[currentTaskIndex], selectedWordIds);
      const status = correct ? 'correct' : 'wrong';
      set({
        status,
        answerRun: correct ? answerRun + 1 : 0,
        taskStatuses: taskStatuses.map((s, i) => (i === currentTaskIndex ? status : s)),
      });
      return correct;
    },
    nextTask: () => get().seek((get().currentTaskIndex + 1) % lesson.tasks.length),
  }));
}
export function useRehearsal(lesson: Lesson, isModerator: boolean) {
  const player = useLessonStore();
  const [store] = useState(() => sandbox(lesson));
  const test = useStore(store);
  const [mode, set] = useState<'live' | 'edit' | 'preview'>('live');
  const active = isModerator ? mode : 'live';
  function switchMode(next: typeof mode) {
    if (!isModerator) return;
    test.seek(active === 'live' ? player.currentTaskIndex : test.currentTaskIndex);
    if (active === 'live')
      store.setState({ answerRun: 0, taskStatuses: lesson.tasks.map(() => 'pending') });
    set(next);
  }
  return { playback: active === 'live' ? player : test, mode: active, switchMode, seek: test.seek };
}
