import type { Lesson } from '@/types';

// Use a portable inline image, not a transient blob: URL. Check IHDR before decoding.
export async function loadPng(file: File): Promise<string> {
  const bytes = new DataView(await file.slice(0, 24).arrayBuffer());
  if (
    bytes.byteLength !== 24 ||
    bytes.getUint32(0) !== 0x89504e47 ||
    bytes.getUint32(4) !== 0x0d0a1a0a ||
    bytes.getUint32(12) !== 0x49484452
  )
    throw Error('Выбери файл PNG.');
  if (file.size > 256 * 1024 || Math.max(bytes.getUint32(16), bytes.getUint32(20)) > 1024)
    throw Error('Лимит PNG: 256 КБ и 1024 × 1024.');
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error('Ошибка чтения PNG.'));
    reader.readAsDataURL(file.slice(0, file.size, 'image/png'));
  });
  const img = new Image();
  img.src = data;
  try {
    await img.decode();
  } catch {
    throw Error('Не удалось открыть PNG.');
  }
  return data;
}
export function exportLesson(lesson: Lesson) {
  const blob = new Blob([JSON.stringify({ version: 1, lesson }, null, 2) + '\n'], {
    type: 'application/json;charset=utf-8',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `lesson-${lesson.id}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
