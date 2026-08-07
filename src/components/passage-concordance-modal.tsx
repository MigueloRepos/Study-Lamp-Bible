import React, { useEffect, useState } from "react";
import {
  Languages,
  Search,
  BookOpen,
  Copy,
  Check,
  Sparkles,
  RefreshCw,
  BookMarked,
  Layers,
  ArrowRight,
  Flame,
  FileText,
  Filter,
  PlusCircle,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { cn } from "../lib/utils";
import {
  analyzePassageConcordance,
  type PassageConcordanceItem,
  type PassageConcordanceResponse,
} from "../lib/concordance.functions";
import { loadStrong, lookupStrong, type StrongResult } from "../lib/dictionary";
import { OT_COUNT, type Book, type Verse } from "../lib/bible";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentBook?: Book;
  chapter: number;
  verses: Verse[];
  onSaveToNotes?: (noteText: string) => void;
};

export function PassageConcordanceModal({
  open,
  onOpenChange,
  currentBook,
  chapter,
  verses,
  onSaveToNotes,
}: Props) {
  const [activeTab, setActiveTab] = useState<"passage-strong" | "search-strong" | "guide">(
    "passage-strong",
  );
  const [loadingPassage, setLoadingPassage] = useState(false);
  const [concordanceData, setConcordanceData] = useState<PassageConcordanceResponse | null>(null);
  const [filterQuery, setFilterQuery] = useState("");
  const [selectedVerseFilter, setSelectedVerseFilter] = useState<number | "ALL">("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [noteAddedId, setNoteAddedId] = useState<string | null>(null);

  // Tab 2: General Strong Dictionary lookup
  const [strongSearch, setStrongSearch] = useState("");
  const [strongResults, setStrongResults] = useState<StrongResult[]>([]);
  const [loadingStrongIndex, setLoadingStrongIndex] = useState(false);

  const isOT = Boolean(currentBook && currentBook.bookid <= OT_COUNT);

  // Load passage concordance when opened
  useEffect(() => {
    if (!open || !currentBook || verses.length === 0) return;
    let cancelled = false;
    setLoadingPassage(true);

    analyzePassageConcordance({
      data: {
        bookName: currentBook.name,
        chapter,
        isOT,
        verses: verses.map((v) => ({
          verse: v.verse,
          text: v.text,
        })),
      },
    })
      .then((res) => {
        if (!cancelled) {
          setConcordanceData(res);
        }
      })
      .catch((err) => {
        console.error("Error al cargar concordancia de pasaje:", err);
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingPassage(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, currentBook?.bookid, chapter, verses.length, isOT]);

  // Handle Strong search in Tab 2
  useEffect(() => {
    if (activeTab !== "search-strong" || !strongSearch.trim()) {
      setStrongResults([]);
      return;
    }
    let cancelled = false;
    setLoadingStrongIndex(true);
    loadStrong()
      .then((data) => {
        if (cancelled) return;
        const res = lookupStrong(data, strongSearch);
        setStrongResults(res);
      })
      .catch(() => {
        if (!cancelled) setStrongResults([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingStrongIndex(false);
      });

    return () => {
      cancelled = true;
    };
  }, [strongSearch, activeTab]);

  const handleCopyItem = (item: PassageConcordanceItem) => {
    const textToCopy = `${item.spanishWord} [${item.originalWord} • ${item.transliteration} — ${item.strongCode}]\nDefinición: ${item.definition}\nContexto (${currentBook?.name} ${chapter}): ${item.usageInContext}\nReferencias: ${item.crossReferences.join(", ")}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddToNotes = (item: PassageConcordanceItem) => {
    if (!onSaveToNotes) return;
    const formatted = `• [Strong ${item.strongCode}] ${item.spanishWord} (${item.originalWord} – ${item.transliteration}): ${item.definition}. Uso en ${currentBook?.name} ${chapter}: ${item.usageInContext}`;
    onSaveToNotes(formatted);
    setNoteAddedId(item.id);
    setTimeout(() => setNoteAddedId(null), 2000);
  };

  const filteredItems = (concordanceData?.items ?? []).filter((item) => {
    const matchesQuery =
      !filterQuery.trim() ||
      item.spanishWord.toLowerCase().includes(filterQuery.toLowerCase()) ||
      item.strongCode.toLowerCase().includes(filterQuery.toLowerCase()) ||
      item.transliteration.toLowerCase().includes(filterQuery.toLowerCase()) ||
      item.originalWord.includes(filterQuery);

    const matchesVerse =
      selectedVerseFilter === "ALL" || item.verseReferences.includes(selectedVerseFilter);

    return matchesQuery && matchesVerse;
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] w-full max-w-4xl overflow-hidden bg-parchment p-0 text-ink shadow-2xl">
        {/* Modal Header */}
        <DialogHeader className="border-b border-border/80 bg-card/90 px-6 py-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent shadow-sm">
                <Languages className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="font-serif text-xl sm:text-2xl text-ink">
                  Concordancia Bíblica & Strong del Pasaje
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  {currentBook?.name} — Capítulo {chapter}{" "}
                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-ink/80">
                    {isOT
                      ? "Antiguo Testamento • Hebreo / Arameo"
                      : "Nuevo Testamento • Griego Koiné"}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (!currentBook || verses.length === 0) return;
                  setLoadingPassage(true);
                  analyzePassageConcordance({
                    data: {
                      bookName: currentBook.name,
                      chapter,
                      isOT,
                      verses: verses.map((v) => ({ verse: v.verse, text: v.text })),
                    },
                  })
                    .then((res) => setConcordanceData(res))
                    .finally(() => setLoadingPassage(false));
                }}
                disabled={loadingPassage}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary/80 px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-secondary"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", loadingPassage && "animate-spin")} />
                <span>Actualizar pasaje</span>
              </button>
            </div>
          </div>
        </DialogHeader>

        {/* Navigation Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "passage-strong" | "search-strong" | "guide")}
          className="flex h-[calc(92vh-5rem)] flex-col"
        >
          <div className="border-b border-border/60 bg-secondary/30 px-6 pt-2">
            <TabsList className="grid w-full max-w-xl grid-cols-3 bg-secondary/70">
              <TabsTrigger value="passage-strong" className="gap-1.5 text-xs">
                <Sparkles className="h-3.5 w-3.5 text-gold" />
                <span>Palabras del Pasaje</span>
              </TabsTrigger>
              <TabsTrigger value="search-strong" className="gap-1.5 text-xs">
                <Search className="h-3.5 w-3.5" />
                <span>Diccionario Strong</span>
              </TabsTrigger>
              <TabsTrigger value="guide" className="gap-1.5 text-xs">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Guía Exegética</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* TAB 1: PASSAGE STRONG WORDS */}
          <TabsContent value="passage-strong" className="m-0 flex-1 overflow-y-auto p-6">
            {/* Filter toolbar */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Filtrar por palabra (ej. amor, H157, agape)..."
                  className="w-full rounded-xl border border-border bg-background/80 py-2 pl-9 pr-4 text-sm outline-none placeholder:text-muted-foreground focus:border-accent"
                />
              </div>

              {/* Verse selector filter */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <button
                  onClick={() => setSelectedVerseFilter("ALL")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium transition whitespace-nowrap",
                    selectedVerseFilter === "ALL"
                      ? "bg-accent text-accent-foreground"
                      : "bg-secondary/70 text-ink/80 hover:bg-secondary",
                  )}
                >
                  Todos los versículos
                </button>
                {verses.slice(0, 15).map((v) => (
                  <button
                    key={v.verse}
                    onClick={() => setSelectedVerseFilter(v.verse)}
                    className={cn(
                      "rounded-lg px-2 py-1 text-xs font-medium transition",
                      selectedVerseFilter === v.verse
                        ? "bg-accent text-accent-foreground"
                        : "bg-secondary/70 text-ink/80 hover:bg-secondary",
                    )}
                  >
                    v.{v.verse}
                  </button>
                ))}
              </div>
            </div>

            {/* Loading State */}
            {loadingPassage ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <RefreshCw className="h-8 w-8 animate-spin text-accent mb-3" />
                <p className="font-serif text-lg text-ink">
                  Analizando raíces bíblicas y concordancia...
                </p>
                <p className="text-xs text-muted-foreground max-w-sm mt-1">
                  Estableciendo el significado lexicográfico en {isOT ? "hebreo" : "griego koiné"}{" "}
                  para las palabras clave del pasaje.
                </p>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-8 text-center">
                <p className="text-sm font-medium text-ink">
                  No se encontraron palabras Strong con el filtro actual.
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Prueba a quitar el filtro de búsqueda o seleccionar "Todos los versículos".
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {concordanceData?.summaryMessage && (
                  <div className="rounded-xl border border-gold/30 bg-[color-mix(in_oklab,var(--gold)_10%,transparent)] px-4 py-3 text-xs leading-relaxed text-ink">
                    <span className="font-semibold text-gold mr-1">Resumen Exegético:</span>
                    {concordanceData.summaryMessage}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filteredItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition hover:border-accent/40 hover:shadow-md"
                    >
                      <div>
                        {/* Word title + Strong badge */}
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-serif text-lg font-bold text-ink">
                              {item.spanishWord}
                            </h3>
                            <div className="mt-1 flex items-center gap-2 text-xs">
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-md px-2 py-0.5 font-mono font-semibold",
                                  item.language === "hebreo"
                                    ? "bg-gold/20 text-gold"
                                    : "bg-accent/20 text-accent",
                                )}
                              >
                                {item.strongCode}
                              </span>
                              <span className="font-semibold text-ink">{item.transliteration}</span>
                              <span
                                className="text-base text-muted-foreground font-normal"
                                title="Palabra en grafía original"
                              >
                                ({item.originalWord})
                              </span>
                            </div>
                          </div>

                          {/* Verse badges */}
                          <div className="flex flex-wrap gap-1 justify-end">
                            {item.verseReferences.map((vr) => (
                              <span
                                key={vr}
                                className="rounded-md bg-secondary/80 px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                              >
                                v.{vr}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Lexicographic Definition */}
                        <div className="mt-3 rounded-xl bg-secondary/40 p-3 text-xs leading-relaxed text-ink/90">
                          <span className="font-semibold text-accent mr-1">Definición Strong:</span>
                          {item.definition}
                        </div>

                        {/* Usage in context */}
                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                          <span className="font-semibold text-ink">
                            En {currentBook?.name} {chapter}:
                          </span>{" "}
                          {item.usageInContext}
                        </p>

                        {/* Cross references */}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/40">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mr-1">
                            Concordancia:
                          </span>
                          {item.crossReferences.map((refStr) => (
                            <span
                              key={refStr}
                              className="inline-flex items-center rounded-lg border border-border/80 bg-background px-2 py-0.5 text-[11px] text-ink/90"
                            >
                              {refStr}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Card Footer actions */}
                      <div className="mt-4 flex items-center justify-end gap-2 pt-2 border-t border-border/50">
                        <button
                          onClick={() => handleCopyItem(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-ink transition hover:bg-secondary"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-green-600" />
                              <span className="text-green-600 font-semibold">Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>

                        {onSaveToNotes && (
                          <button
                            onClick={() => handleAddToNotes(item)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition",
                              noteAddedId === item.id
                                ? "bg-green-600 text-white"
                                : "bg-accent/15 text-accent hover:bg-accent hover:text-white",
                            )}
                          >
                            {noteAddedId === item.id ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>En cuaderno</span>
                              </>
                            ) : (
                              <>
                                <PlusCircle className="h-3.5 w-3.5" />
                                <span>+ Cuaderno</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* TAB 2: STRONG DICTIONARY INDEX SEARCH */}
          <TabsContent value="search-strong" className="m-0 flex-1 overflow-y-auto p-6">
            <div className="mx-auto max-w-2xl">
              <div className="mb-6 text-center">
                <h3 className="font-serif text-xl font-bold text-ink">
                  Buscador Exhaustivo del Diccionario Strong
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Busca por palabra en castellano o por número Strong (ej. H157 aháb, G26 agápe,
                  H430 elohím)
                </p>
              </div>

              <div className="relative mb-6">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={strongSearch}
                  onChange={(e) => setStrongSearch(e.target.value)}
                  placeholder="Escribe palabra en español o código Strong (ej. H157, amor, gracia, G26)..."
                  className="w-full rounded-2xl border border-border bg-background py-3 pl-12 pr-4 text-base outline-none focus:border-accent"
                />
              </div>

              {loadingStrongIndex ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  <RefreshCw className="mx-auto h-6 w-6 animate-spin mb-2" />
                  Buscando en el índice Strong...
                </div>
              ) : strongResults.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card/60 p-8 text-center">
                  <p className="text-sm font-medium text-ink">
                    {strongSearch.trim()
                      ? "No se encontraron entradas para esta búsqueda."
                      : "Escribe un término o código para consultar las palabras hebreas y griegas."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {strongResults.map((res, idx) => (
                    <div
                      key={`${res.strong}-${idx}`}
                      className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-md bg-accent/20 px-2.5 py-1 font-mono text-sm font-bold text-accent">
                          {res.strong}
                        </span>
                        {onSaveToNotes && (
                          <button
                            onClick={() => {
                              onSaveToNotes(`• [Strong ${res.strong}]: ${res.text}`);
                              setNoteAddedId(res.strong);
                              setTimeout(() => setNoteAddedId(null), 2000);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-ink transition hover:bg-accent hover:text-white"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span>+ Cuaderno</span>
                          </button>
                        )}
                      </div>
                      <p className="mt-3 text-xs sm:text-sm leading-relaxed text-ink/90 whitespace-pre-wrap">
                        {res.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* TAB 3: EXEGETICAL GUIDE TO STRONG'S CONCORDANCE */}
          <TabsContent value="guide" className="m-0 flex-1 overflow-y-auto p-6">
            <div className="mx-auto max-w-2xl space-y-6">
              <div className="rounded-2xl border border-border bg-card p-6">
                <h3 className="font-serif text-lg font-bold text-ink">
                  ¿Cómo usar la Concordancia Hebrea y Griega en tu estudio?
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                  El sistema numérico único del Dr. James Strong actúa como puente entre el español
                  de Reina-Valera 1960 y las palabras originales en las que fue inspirada la Sagrada
                  Escritura (hebreo y arameo para el Antiguo Testamento, griego koiné para el Nuevo
                  Testamento).
                </p>

                <div className="mt-5 space-y-4">
                  <div className="rounded-xl bg-secondary/50 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-accent">
                      1. El abanico de significados
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-ink/90">
                      Una misma palabra hebrea o griega puede traducirse de varias formas en
                      castellano según el contexto. Estudiar los diferentes matices de una palabra
                      original te permite captar con precisión la riqueza exegética de cada
                      versículo.
                    </p>
                  </div>

                  <div className="rounded-xl bg-secondary/50 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-accent">
                      2. El método inductivo y concordancia
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-ink/90">
                      Observa dónde más el autor bíblico utiliza el mismo término Strong
                      (referencias cruzadas) para dejar que la misma Escritura interprete y
                      profundice el pasaje que estás meditando.
                    </p>
                  </div>

                  <div className="rounded-xl bg-secondary/50 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-accent">
                      3. Números Strong (H y G)
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-ink/90">
                      Los números que inician con <b>H</b> corresponden a las 8,674 raíces hebreas
                      del Antiguo Testamento, mientras que los iniciados con <b>G</b> remiten a los
                      vocablos griegos del Nuevo Testamento.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
