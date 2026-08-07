import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Feather,
  Highlighter,
  Search,
  Sparkles,
  NotebookPen,
  Compass,
  Heart,
  Library,
  ListOrdered,
  Flame,
  Languages,
} from "lucide-react";

import { fetchBooks, fetchChapter, OT_COUNT, type Book } from "../lib/bible";
import { useStudyNotes } from "../lib/study-notes";
import { cn } from "../lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { DictionarySheet } from "../components/dictionary-sheet";
import { SermonBuilderModal } from "../components/sermon-builder-modal";
import { PassageConcordanceModal } from "../components/passage-concordance-modal";
import { normalizeWord } from "../lib/dictionary";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lumen — Estudio Bíblico Inductivo (RVR1960)" },
      {
        name: "description",
        content:
          "Lee la Reina-Valera 1960 y practica el método inductivo: observación, interpretación y aplicación.",
      },
      { property: "og:title", content: "Lumen — Estudio Bíblico Inductivo" },
      {
        property: "og:description",
        content: "Un cuaderno digital para estudiar la Biblia con profundidad.",
      },
    ],
  }),
  component: StudioPage,
});

type MobileSheet = null | "books" | "chapters" | "notes";

function StudioPage() {
  const booksQuery = useQuery({ queryKey: ["books"], queryFn: fetchBooks, staleTime: Infinity });

  const [bookId, setBookId] = useState<number>(43); // Juan
  const [chapter, setChapter] = useState<number>(3);
  const [search, setSearch] = useState("");
  const [dictWord, setDictWord] = useState<string | null>(null);
  const [mobileSheet, setMobileSheet] = useState<MobileSheet>(null);
  const [sermonModalOpen, setSermonModalOpen] = useState(false);
  const [concordanceModalOpen, setConcordanceModalOpen] = useState(false);

  const handleWordLookup = (e: React.MouseEvent<HTMLElement>) => {
    const selection = window.getSelection?.()?.toString() ?? "";
    let word = selection.trim();
    if (!word) {
      const target = e.target as HTMLElement;
      word = (target.textContent ?? "").trim().split(/\s+/)[0] ?? "";
    }
    word = word.split(/\s+/)[0].replace(/[^\p{L}-]/gu, "");
    const normalized = normalizeWord(word);
    if (normalized.length >= 2) setDictWord(word);
  };

  const currentBook: Book | undefined = useMemo(
    () => booksQuery.data?.find((b) => b.bookid === bookId),
    [booksQuery.data, bookId],
  );

  const chapterQuery = useQuery({
    queryKey: ["chapter", bookId, chapter],
    queryFn: () => fetchChapter(bookId, chapter),
    enabled: !!bookId,
  });

  const { notes, update, toggleKeyVerse } = useStudyNotes(bookId, chapter);

  useEffect(() => {
    if (currentBook && chapter > currentBook.chapters) setChapter(1);
  }, [currentBook, chapter]);

  const filteredBooks = useMemo(() => {
    if (!booksQuery.data) return [];
    const q = search.trim().toLowerCase();
    return q ? booksQuery.data.filter((b) => b.name.toLowerCase().includes(q)) : booksQuery.data;
  }, [booksQuery.data, search]);

  const ot = filteredBooks.filter((b) => b.bookid <= OT_COUNT);
  const nt = filteredBooks.filter((b) => b.bookid > OT_COUNT);

  const goPrev = () => {
    if (!booksQuery.data) return;
    if (chapter > 1) return setChapter(chapter - 1);
    const idx = booksQuery.data.findIndex((b) => b.bookid === bookId);
    if (idx > 0) {
      const prev = booksQuery.data[idx - 1];
      setBookId(prev.bookid);
      setChapter(prev.chapters);
    }
  };
  const goNext = () => {
    if (!booksQuery.data || !currentBook) return;
    if (chapter < currentBook.chapters) return setChapter(chapter + 1);
    const idx = booksQuery.data.findIndex((b) => b.bookid === bookId);
    if (idx < booksQuery.data.length - 1) {
      const next = booksQuery.data[idx + 1];
      setBookId(next.bookid);
      setChapter(1);
    }
  };

  const booksPanel = (
    <BooksPanel
      search={search}
      setSearch={setSearch}
      ot={ot}
      nt={nt}
      activeId={bookId}
      loading={booksQuery.isLoading}
      onPick={(b) => {
        setBookId(b.bookid);
        setChapter(1);
        setMobileSheet(null);
      }}
    />
  );

  const studyPanel = (
    <StudyPanel
      notes={notes}
      update={update}
      onOpenSermonBuilder={() => setSermonModalOpen(true)}
      onOpenConcordance={() => setConcordanceModalOpen(true)}
    />
  );

  return (
    <div className="min-h-screen">
      <Header
        currentBook={currentBook}
        chapter={chapter}
        onOpenSermonBuilder={() => setSermonModalOpen(true)}
        onOpenConcordance={() => setConcordanceModalOpen(true)}
      />
      <div className="mx-auto grid max-w-[1500px] grid-cols-1 gap-6 px-4 pb-28 pt-6 lg:grid-cols-[280px_minmax(0,1fr)_360px] lg:px-8 lg:pb-16">
        {/* Sidebar: books (desktop) */}
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:h-[calc(100vh-8rem)]">
          {booksPanel}
        </aside>

        {/* Reader */}
        <main>
          <div className="rounded-2xl border border-border bg-card shadow-[var(--shadow-page)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:text-xs">
                  Reina-Valera 1960
                </p>
                <h2 className="mt-1 truncate font-serif text-2xl text-ink sm:text-3xl">
                  {currentBook?.name ?? "…"} <span className="text-accent">{chapter}</span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setConcordanceModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-accent/40 bg-[color-mix(in_oklab,var(--accent)_15%,transparent)] px-3 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent hover:text-white"
                  title="Concordancia bíblica y diccionario Strong del pasaje"
                >
                  <Languages className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Concordancia</span> Strong
                </button>
                <button
                  onClick={() => setSermonModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 bg-[color-mix(in_oklab,var(--gold)_15%,transparent)] px-3 py-1.5 text-xs font-semibold text-gold transition hover:bg-gold hover:text-white"
                  title="Generar un sermón homilético de este pasaje"
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Construir</span> Sermón
                </button>
                <div className="hidden items-center gap-1 sm:flex">
                  <button
                    onClick={goPrev}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-ink transition hover:bg-secondary"
                    aria-label="Capítulo anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={goNext}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-ink transition hover:bg-secondary"
                    aria-label="Capítulo siguiente"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Chapter grid — desktop only, mobile uses bottom sheet */}
            {currentBook && (
              <div className="hidden border-b border-border/70 px-6 py-4 lg:block">
                <p className="mb-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Capítulos
                </p>
                <ChapterGrid
                  total={currentBook.chapters}
                  active={chapter}
                  onPick={(c) => setChapter(c)}
                />
              </div>
            )}

            <article className="scripture px-5 py-8 sm:px-10 sm:py-10">
              {chapterQuery.isLoading && <p className="text-muted-foreground">Cargando pasaje…</p>}
              {chapterQuery.error && (
                <p className="text-destructive">No se pudo cargar el capítulo.</p>
              )}
              <div className="max-w-2xl text-lg leading-loose text-ink">
                {chapterQuery.data?.map((v, i) => {
                  const marked = notes.keyVerses.includes(v.verse);
                  return (
                    <span key={v.pk} className={cn(i === 0 && "drop-cap")}>
                      <sup
                        className={cn(
                          "mr-1 cursor-pointer select-none font-sans text-[0.68em] font-semibold transition",
                          marked ? "text-scarlet" : "text-accent hover:text-scarlet",
                        )}
                        onClick={() => toggleKeyVerse(v.verse)}
                        title="Marcar como versículo clave"
                      >
                        {v.verse}
                      </sup>
                      <span
                        className={cn(
                          "cursor-text",
                          marked &&
                            "bg-[color-mix(in_oklab,var(--gold)_28%,transparent)] rounded px-0.5",
                        )}
                        onDoubleClick={handleWordLookup}
                        title="Doble clic sobre una palabra para ver su definición"
                      >
                        {v.text.trim()}
                      </span>{" "}
                    </span>
                  );
                })}
              </div>
              <p className="mt-4 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5 text-gold" />
                Consejo: haz doble clic sobre una palabra para consultar el diccionario
              </p>
              {notes.keyVerses.length > 0 && (
                <p className="mt-8 flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  <Highlighter className="h-3.5 w-3.5 text-gold" />
                  {notes.keyVerses.length} versículo(s) clave marcados
                </p>
              )}
            </article>
          </div>

          <Footer />
        </main>

        {/* Study panel (desktop) */}
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:h-[calc(100vh-8rem)]">
          {studyPanel}
        </aside>
      </div>

      {/* Mobile thumb-first bottom nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/95 backdrop-blur lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Navegación principal"
      >
        <div className="mx-auto grid max-w-lg grid-cols-6 items-stretch">
          <ThumbButton
            label="Libros"
            icon={<Library className="h-5 w-5" />}
            onClick={() => setMobileSheet("books")}
          />
          <ThumbButton
            label="Anterior"
            icon={<ChevronLeft className="h-5 w-5" />}
            onClick={goPrev}
          />
          <ThumbButton
            label={`Cap. ${chapter}`}
            icon={<ListOrdered className="h-5 w-5" />}
            highlight
            onClick={() => setMobileSheet("chapters")}
          />
          <ThumbButton
            label="Siguiente"
            icon={<ChevronRight className="h-5 w-5" />}
            onClick={goNext}
          />
          <ThumbButton
            label="Strong"
            icon={<Languages className="h-5 w-5 text-accent" />}
            onClick={() => setConcordanceModalOpen(true)}
          />
          <ThumbButton
            label="Sermón"
            icon={<Flame className="h-5 w-5 text-scarlet" />}
            onClick={() => setSermonModalOpen(true)}
          />
          <ThumbButton
            label="Notas"
            icon={<NotebookPen className="h-5 w-5" />}
            badge={notes.observation || notes.interpretation || notes.application ? "•" : undefined}
            onClick={() => setMobileSheet("notes")}
          />
        </div>
      </nav>

      {/* Books sheet (mobile) */}
      <Sheet open={mobileSheet === "books"} onOpenChange={(v) => !v && setMobileSheet(null)}>
        <SheetContent side="left" className="w-[88vw] max-w-sm bg-sidebar p-0">
          <SheetHeader className="border-b border-border/60 px-4 py-3 text-left">
            <SheetTitle className="font-serif text-lg">Libros</SheetTitle>
          </SheetHeader>
          <div className="h-[calc(100vh-3.5rem)] p-3">{booksPanel}</div>
        </SheetContent>
      </Sheet>

      {/* Chapters sheet (mobile) */}
      <Sheet open={mobileSheet === "chapters"} onOpenChange={(v) => !v && setMobileSheet(null)}>
        <SheetContent side="bottom" className="max-h-[75vh] bg-card">
          <SheetHeader className="text-left">
            <SheetTitle className="font-serif text-lg">{currentBook?.name} — Capítulos</SheetTitle>
          </SheetHeader>
          <div className="mt-4 max-h-[55vh] overflow-y-auto pr-1">
            {currentBook && (
              <ChapterGrid
                total={currentBook.chapters}
                active={chapter}
                large
                onPick={(c) => {
                  setChapter(c);
                  setMobileSheet(null);
                }}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Notes sheet (mobile) */}
      <Sheet open={mobileSheet === "notes"} onOpenChange={(v) => !v && setMobileSheet(null)}>
        <SheetContent side="bottom" className="max-h-[90vh] bg-card">
          <SheetHeader className="text-left">
            <SheetTitle className="font-serif text-lg">Cuaderno inductivo</SheetTitle>
          </SheetHeader>
          <div className="mt-3 h-[70vh]">{studyPanel}</div>
        </SheetContent>
      </Sheet>

      <DictionarySheet word={dictWord} onClose={() => setDictWord(null)} />
      <SermonBuilderModal
        open={sermonModalOpen}
        onOpenChange={setSermonModalOpen}
        currentBook={currentBook}
        chapter={chapter}
        verses={chapterQuery.data ?? []}
        keyVerses={notes.keyVerses}
        onSaveToNotes={(summary) => {
          update({
            application: (notes.application ? notes.application + "\n\n" : "") + summary,
          });
        }}
      />
      <PassageConcordanceModal
        open={concordanceModalOpen}
        onOpenChange={setConcordanceModalOpen}
        currentBook={currentBook}
        chapter={chapter}
        verses={chapterQuery.data ?? []}
        onSaveToNotes={(noteText) => {
          update({
            observation: (notes.observation ? notes.observation + "\n\n" : "") + noteText,
          });
        }}
      />
    </div>
  );
}

function ThumbButton({
  label,
  icon,
  onClick,
  highlight,
  badge,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  highlight?: boolean;
  badge?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative flex min-h-14 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium tracking-wide transition active:scale-95",
        highlight ? "text-accent" : "text-muted-foreground hover:text-ink",
      )}
    >
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-full",
          highlight && "bg-accent/15 text-accent",
        )}
      >
        {icon}
      </span>
      <span className="truncate">{label}</span>
      {badge && <span className="absolute right-3 top-1 h-1.5 w-1.5 rounded-full bg-scarlet" />}
    </button>
  );
}

function ChapterGrid({
  total,
  active,
  onPick,
  large,
}: {
  total: number;
  active: number;
  onPick: (c: number) => void;
  large?: boolean;
}) {
  return (
    <div className={cn("flex flex-wrap", large ? "gap-2" : "gap-1.5")}>
      {Array.from({ length: total }, (_, i) => i + 1).map((c) => (
        <button
          key={c}
          onClick={() => onPick(c)}
          className={cn(
            "rounded-md border font-medium transition",
            large ? "h-11 min-w-11 px-3 text-sm" : "h-8 min-w-8 px-2 text-xs",
            c === active
              ? "border-accent bg-accent text-accent-foreground"
              : "border-border bg-background/60 text-muted-foreground hover:border-accent/50 hover:text-ink",
          )}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

function BooksPanel({
  search,
  setSearch,
  ot,
  nt,
  activeId,
  loading,
  onPick,
}: {
  search: string;
  setSearch: (v: string) => void;
  ot: Book[];
  nt: Book[];
  activeId: number;
  loading: boolean;
  onPick: (b: Book) => void;
}) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-sidebar/70 p-4 backdrop-blur">
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar libro…"
          className="w-full rounded-lg border border-border bg-background/70 py-2 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        <BookGroup label="Antiguo Testamento" books={ot} activeId={activeId} onPick={onPick} />
        <BookGroup label="Nuevo Testamento" books={nt} activeId={activeId} onPick={onPick} />
        {loading && <p className="px-2 text-xs text-muted-foreground">Cargando canon…</p>}
      </div>
    </div>
  );
}

function StudyPanel({
  notes,
  update,
  onOpenSermonBuilder,
  onOpenConcordance,
}: {
  notes: ReturnType<typeof useStudyNotes>["notes"];
  update: ReturnType<typeof useStudyNotes>["update"];
  onOpenSermonBuilder?: () => void;
  onOpenConcordance?: () => void;
}) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card/80 p-5 shadow-[var(--shadow-page)] backdrop-blur">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <NotebookPen className="h-4 w-4 text-accent" />
          <h3 className="font-serif text-lg text-ink">Cuaderno inductivo</h3>
        </div>
        <div className="flex items-center gap-1.5">
          {onOpenConcordance && (
            <button
              onClick={onOpenConcordance}
              className="inline-flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-medium text-ink transition hover:bg-accent hover:text-white"
              title="Abrir Concordancia Strong del Pasaje"
            >
              <Languages className="h-3.5 w-3.5 text-accent" />
              <span>Concordancia</span>
            </button>
          )}
          {onOpenSermonBuilder && (
            <button
              onClick={onOpenSermonBuilder}
              className="inline-flex items-center gap-1 rounded-lg bg-accent/15 px-2.5 py-1 text-[11px] font-medium text-accent transition hover:bg-accent hover:text-accent-foreground"
              title="Abrir Taller Homilético de Sermones"
            >
              <Flame className="h-3.5 w-3.5 text-scarlet" />
              <span>Sermones</span>
            </button>
          )}
        </div>
      </div>
      <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
        El método inductivo se apoya en tres pasos: <b>observar</b> el texto, <b>interpretar</b> su
        significado y <b>aplicar</b> su verdad.
      </p>

      <Tabs defaultValue="observation" className="flex flex-1 flex-col">
        <TabsList className="grid grid-cols-4 bg-secondary/60">
          <TabsTrigger value="observation" className="gap-1 text-xs">
            <Search className="h-3.5 w-3.5" /> Obs.
          </TabsTrigger>
          <TabsTrigger value="interpretation" className="gap-1 text-xs">
            <Compass className="h-3.5 w-3.5" /> Interp.
          </TabsTrigger>
          <TabsTrigger value="application" className="gap-1 text-xs">
            <Heart className="h-3.5 w-3.5" /> Aplic.
          </TabsTrigger>
          <TabsTrigger
            value="sermon"
            className="gap-1 text-xs text-scarlet data-[state=active]:text-scarlet"
          >
            <Flame className="h-3.5 w-3.5" /> Sermón
          </TabsTrigger>
        </TabsList>

        <TabsContent value="observation" className="mt-4 flex-1">
          <StudyField
            hint="¿Qué dice el texto? Personajes, lugares, repeticiones, contrastes, conectores."
            value={notes.observation}
            onChange={(v) => update({ observation: v })}
          />
        </TabsContent>
        <TabsContent value="interpretation" className="mt-4 flex-1">
          <StudyField
            hint="¿Qué significa? Contexto histórico, propósito del autor, referencias cruzadas."
            value={notes.interpretation}
            onChange={(v) => update({ interpretation: v })}
          />
        </TabsContent>
        <TabsContent value="application" className="mt-4 flex-1">
          <StudyField
            hint="¿Qué debo hacer? Un paso concreto para hoy: creer, obedecer, orar, compartir."
            value={notes.application}
            onChange={(v) => update({ application: v })}
          />
        </TabsContent>
        <TabsContent value="sermon" className="mt-4 flex-1">
          <div className="flex h-full flex-col justify-between rounded-xl border border-border/80 bg-secondary/20 p-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-scarlet">
                <Flame className="h-4 w-4" />
                Taller Homilético Bíblico
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink/90">
                Construye un sermón estructurado a partir de la <b>idea central</b> de tu pasaje
                actual.
              </p>
              <ul className="mt-3 space-y-1.5 text-[11px] text-muted-foreground">
                <li>
                  • <b>Expositivo:</b> Secuencial y estructural
                </li>
                <li>
                  • <b>Temático:</b> Desarrollo teológico por temas
                </li>
                <li>
                  • <b>Textual:</b> Frases y versículos columna
                </li>
                <li>
                  • <b>Doctrinal:</b> Verdades cristológicas y doctrinales
                </li>
                <li>
                  • <b>Biográfico:</b> Carácter y lecciones de fe
                </li>
              </ul>
            </div>

            {onOpenSermonBuilder && (
              <button
                onClick={onOpenSermonBuilder}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground shadow-sm transition hover:bg-accent/90"
              >
                <Sparkles className="h-4 w-4" />
                Abrir Constructor de Sermones
              </button>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {notes.updatedAt > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Sparkles className="h-3 w-3 text-gold" />
          Guardado automáticamente ·{" "}
          {new Date(notes.updatedAt).toLocaleTimeString("es", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      )}
    </div>
  );
}

function Header({
  currentBook,
  chapter,
  onOpenSermonBuilder,
  onOpenConcordance,
}: {
  currentBook?: Book;
  chapter: number;
  onOpenSermonBuilder?: () => void;
  onOpenConcordance?: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3 px-4 py-3 lg:px-8 lg:py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
            <Feather className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-serif text-xl leading-none text-ink">Lumen</p>
            <p className="truncate text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
              {currentBook ? `${currentBook.name} ${chapter}` : "Estudio bíblico inductivo"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onOpenConcordance && (
            <button
              onClick={onOpenConcordance}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-[color-mix(in_oklab,var(--accent)_15%,transparent)] px-3.5 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent hover:text-white"
              title="Concordancia bíblica y diccionario Strong del pasaje"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>Concordancia</span>
            </button>
          )}
          {onOpenSermonBuilder && (
            <button
              onClick={onOpenSermonBuilder}
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-[color-mix(in_oklab,var(--gold)_15%,transparent)] px-3.5 py-1.5 text-xs font-semibold text-gold transition hover:bg-gold hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Construir Sermón</span>
            </button>
          )}
          <div className="hidden items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground sm:flex">
            <BookOpen className="h-3.5 w-3.5 text-accent" />
            Reina-Valera 1960
          </div>
        </div>
      </div>
    </header>
  );
}

function BookGroup({
  label,
  books,
  activeId,
  onPick,
}: {
  label: string;
  books: Book[];
  activeId: number;
  onPick: (b: Book) => void;
}) {
  if (!books.length) return null;
  return (
    <div>
      <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </p>
      <ul className="space-y-0.5">
        {books.map((b) => (
          <li key={b.bookid}>
            <button
              onClick={() => onPick(b)}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition",
                b.bookid === activeId
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-ink hover:bg-sidebar-accent",
              )}
            >
              <span className="truncate">{b.name}</span>
              <span
                className={cn(
                  "ml-2 text-[10px]",
                  b.bookid === activeId ? "text-primary-foreground/70" : "text-muted-foreground",
                )}
              >
                {b.chapters}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StudyField({
  value,
  onChange,
  hint,
}: {
  value: string;
  onChange: (v: string) => void;
  hint: string;
}) {
  return (
    <div className="flex h-full flex-col">
      <p className="mb-2 text-[11px] leading-relaxed text-muted-foreground">{hint}</p>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Escribe aquí…"
        className="min-h-[180px] flex-1 resize-none rounded-lg border border-border bg-background/70 p-3 font-serif text-[15px] leading-relaxed text-ink outline-none placeholder:text-muted-foreground/70 focus:border-accent focus:ring-2 focus:ring-accent/30"
      />
    </div>
  );
}

function Footer() {
  return (
    <p className="mt-4 text-center text-[11px] text-muted-foreground">
      Texto bíblico Reina-Valera © 1960 Sociedades Bíblicas Unidas · Servido por bolls.life
    </p>
  );
}
