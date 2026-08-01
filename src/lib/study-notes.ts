import { useEffect, useMemo, useState } from "react";

export type StudyNotes = {
  observation: string;
  interpretation: string;
  application: string;
  keyVerses: number[]; // marked verse numbers
  updatedAt: number;
};

const empty = (): StudyNotes => ({
  observation: "",
  interpretation: "",
  application: "",
  keyVerses: [],
  updatedAt: 0,
});

const keyFor = (bookId: number, chapter: number) => `lumen:study:${bookId}:${chapter}`;

export function useStudyNotes(bookId: number | null, chapter: number | null) {
  const storageKey = useMemo(
    () => (bookId && chapter ? keyFor(bookId, chapter) : null),
    [bookId, chapter],
  );
  const [notes, setNotes] = useState<StudyNotes>(empty);

  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(storageKey);
      setNotes(raw ? { ...empty(), ...JSON.parse(raw) } : empty());
    } catch {
      setNotes(empty());
    }
  }, [storageKey]);

  const update = (patch: Partial<StudyNotes>) => {
    setNotes((prev) => {
      const next = { ...prev, ...patch, updatedAt: Date.now() };
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          /* ignore quota */
        }
      }
      return next;
    });
  };

  const toggleKeyVerse = (verse: number) => {
    const set = new Set(notes.keyVerses);
    if (set.has(verse)) set.delete(verse);
    else set.add(verse);
    update({ keyVerses: [...set].sort((a, b) => a - b) });
  };

  return { notes, update, toggleKeyVerse };
}

export function listAllStudies(): Array<{ bookId: number; chapter: number; notes: StudyNotes }> {
  const out: Array<{ bookId: number; chapter: number; notes: StudyNotes }> = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith("lumen:study:")) continue;
    const [, , b, c] = k.split(":");
    try {
      const notes = JSON.parse(localStorage.getItem(k) || "{}") as StudyNotes;
      out.push({ bookId: Number(b), chapter: Number(c), notes });
    } catch {
      /* skip */
    }
  }
  return out.sort((a, b) => b.notes.updatedAt - a.notes.updatedAt);
}
