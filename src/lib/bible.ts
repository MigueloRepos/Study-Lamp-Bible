// Bible API wrapper (bolls.life — RV1960 Reina-Valera 1960)
// Docs: https://bolls.life/api/

export type Book = {
  bookid: number;
  name: string;
  chapters: number;
  chronorder: number;
};

export type Verse = {
  pk: number;
  verse: number;
  text: string;
};

const API = "https://bolls.life";
const TRANSLATION = "RV1960";

// Canonical order: first 39 = AT, rest = NT
export const OT_COUNT = 39;

export async function fetchBooks(): Promise<Book[]> {
  const res = await fetch(`${API}/get-books/${TRANSLATION}/`);
  if (!res.ok) throw new Error("No se pudieron cargar los libros");
  return res.json();
}

export async function fetchChapter(bookId: number, chapter: number): Promise<Verse[]> {
  const res = await fetch(`${API}/get-chapter/${TRANSLATION}/${bookId}/${chapter}/`);
  if (!res.ok) throw new Error("No se pudo cargar el capítulo");
  return res.json();
}
