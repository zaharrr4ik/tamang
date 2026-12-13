import { useLayoutEffect, useRef, useState } from 'react';
import type { Lesson, TaskScene, SceneFrogActor, ScenePropItem } from '@/types';
import { StageObject, type Actor } from './StageObject';
import { SceneInspector } from './SceneInspector';
import './scene.css';

interface Props {
  scene: TaskScene;
  isEditMode: boolean;
  lesson: Lesson;
  index: number;
  seek: (i: number) => void;
  preview: () => void;
  onChangeScene: (scene: TaskScene | undefined) => void;
}
const keyOf = (item: Actor) => ('src' in item ? 'prop:' : 'frog:') + item.id;
export function TaskSceneOverlay({
  scene,
  isEditMode: edit,
  lesson,
  index,
  seek,
  preview,
  onChangeScene,
}: Props) {
  const [id, pick] = useState('');
  const [grid, setGrid] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(4);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const resize = () =>
      setScale(
        Math.max(
          2,
          Math.min(
            5,
            Math.floor(el.clientWidth / 75),
            Math.floor((el.clientHeight * 0.77 - 62) / 21),
          ),
        ),
      );
    resize();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const manual = lesson.tasks[index].scene != null;
  const actors: Actor[] = [
    ...(scene.frogs ?? []).map((f) => (manual ? f : { ...f, scale })),
    ...(scene.props ?? []).map((p) => (manual ? p : { ...p, widthPx: scale * 6 })),
  ];
  const current = actors.find((a) => keyOf(a) === id) ?? actors[0];
  function commit(next: Actor[]) {
    onChangeScene({
      ...scene,
      frogs: next.filter((a): a is SceneFrogActor => 'scale' in a),
      props: next.filter((a): a is ScenePropItem => 'src' in a),
    });
  }
  function add(item: Actor) {
    commit([...actors, item]);
    pick(keyOf(item));
  }
  function save(next: Actor) {
    commit(actors.map((a) => (keyOf(a) === keyOf(next) ? next : a)));
  }
  return (
    <>
      <div ref={ref} className={`scene-canvas ${edit && grid ? 'scene-grid' : ''}`}>
        {actors.map((actor, i) => (
          <StageObject
            key={keyOf(actor)}
            actor={actor}
            primary={i === 0}
            edit={edit}
            selected={edit && current === actor}
            grid={grid}
            save={save}
            onPick={() => pick(keyOf(actor))}
          />
        ))}
      </div>
      {edit && (
        <SceneInspector
          {...{ lesson, index, seek, preview, actors, current, add, save, grid, setGrid }}
          pick={(i) => pick(keyOf(actors[i]))}
          remove={() => commit(actors.filter((a) => a !== current))}
          reset={() => {
            pick('');
            onChangeScene(undefined);
          }}
        />
      )}
    </>
  );
}
