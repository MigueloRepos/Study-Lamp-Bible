import { useEffect, useState } from "react";
import { BookMarked, Languages, Library, Loader2, ScrollText } from "lucide-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet";
import { ScrollArea } from "./ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  loadDictionary,
  loadHolman,
  loadStrong,
  lookupHolman,
  lookupStrong,
  lookupWord,
  type DictEntry,
  type HolmanResult,
  type StrongResult,
} from "../lib/dictionary";
import { lookupDrae, type DraeResult } from "../lib/drae.functions";

type Props = {
  word: string | null;
  onClose: () => void;
};

export function DictionarySheet({ word, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<DictEntry[]>([]);
  const [strong, setStrong] = useState<StrongResult[]>([]);
  const [holman, setHolman] = useState<HolmanResult[]>([]);
  const [drae, setDrae] = useState<DraeResult | null>(null);
  const [draeLoading, setDraeLoading] = useState(false);

  useEffect(() => {
    if (!word) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setEntries([]);
    setStrong([]);
    setHolman([]);
    setDrae(null);
    setDraeLoading(true);
    lookupDrae({ data: { word } })
      .then((res) => {
        if (!cancelled) setDrae(res);
      })
      .catch(() => {
        if (!cancelled) setDrae(null);
      })
      .finally(() => {
        if (!cancelled) setDraeLoading(false);
      });

    Promise.allSettled([loadDictionary(), loadStrong(), loadHolman()])
      .then(([certeza, strongRes, holmanRes]) => {
        if (cancelled) return;
        if (certeza.status === "fulfilled") {
          setEntries(lookupWord(certeza.value, word));
        }
        if (strongRes.status === "fulfilled") {
          setStrong(lookupStrong(strongRes.value, word));
        }
        if (holmanRes.status === "fulfilled") {
          setHolman(lookupHolman(holmanRes.value, word));
        }
        if (
          certeza.status === "rejected" &&
          strongRes.status === "rejected" &&
          holmanRes.status === "rejected"
        ) {
          setError("No se pudieron cargar los diccionarios");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [word]);

  const open = Boolean(word);

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full max-w-lg bg-parchment text-ink sm:max-w-xl">
        <SheetHeader className="text-left">
          <SheetTitle className="flex items-center gap-2 font-serif text-2xl">
            <BookMarked className="h-5 w-5 text-gold" />
            <span className="capitalize">{word ?? ""}</span>
          </SheetTitle>
          <SheetDescription>Consulta en cuatro diccionarios de referencia</SheetDescription>
        </SheetHeader>

        {loading && (
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Buscando definiciones…
          </div>
        )}
        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

        {!loading && !error && (
          <Tabs defaultValue="certeza" className="mt-4">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="certeza">Certeza ({entries.length})</TabsTrigger>
              <TabsTrigger value="strong">Strong ({strong.length})</TabsTrigger>
              <TabsTrigger value="holman">Holman ({holman.length})</TabsTrigger>
              <TabsTrigger value="drae">RAE</TabsTrigger>
            </TabsList>

            <TabsContent value="certeza">
              <ScrollArea className="h-[calc(100vh-12rem)] pr-4">
                {entries.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Sin entradas para <span className="font-semibold">«{word}»</span> en el Nuevo
                    Diccionario Bíblico Certeza.
                  </p>
                )}
                <ul className="space-y-5">
                  {entries.map((entry, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-border/50 bg-white/40 p-4 shadow-sm"
                    >
                      <div className="mb-2 flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-lg font-semibold uppercase tracking-wide text-scarlet">
                          {entry.headword}
                        </h3>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                          pág. {entry.page}
                        </span>
                      </div>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90">
                        {entry.text}
                      </p>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="strong">
              <ScrollArea className="h-[calc(100vh-12rem)] pr-4">
                {strong.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Sin coincidencias para <span className="font-semibold">«{word}»</span> en el
                    Diccionario Strong.
                  </p>
                )}
                <ul className="space-y-5">
                  {strong.map((entry, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-border/50 bg-white/40 p-4 shadow-sm"
                    >
                      <div className="mb-2 flex items-baseline justify-between gap-2">
                        <h3 className="flex items-center gap-2 font-serif text-lg font-semibold uppercase tracking-wide text-scarlet">
                          <ScrollText className="h-4 w-4 text-gold" />
                          Strong {entry.strong}
                        </h3>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                          pág. {entry.page}
                        </span>
                      </div>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90">
                        {entry.text}
                      </p>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="holman">
              <ScrollArea className="h-[calc(100vh-12rem)] pr-4">
                {holman.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Sin entradas para <span className="font-semibold">«{word}»</span> en el
                    Diccionario Bíblico Ilustrado Holman.
                  </p>
                )}
                <ul className="space-y-5">
                  {holman.map((entry, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-border/50 bg-white/40 p-4 shadow-sm"
                    >
                      <div className="mb-2 flex items-baseline justify-between gap-2">
                        <h3 className="flex items-center gap-2 font-serif text-lg font-semibold uppercase tracking-wide text-scarlet">
                          <Library className="h-4 w-4 text-gold" />
                          {entry.headword}
                        </h3>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                          pág. {entry.page}
                        </span>
                      </div>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90">
                        {entry.text}
                      </p>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="drae">
              <ScrollArea className="h-[calc(100vh-12rem)] pr-4">
                {draeLoading && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Consultando el Diccionario de la Real Academia Española…
                  </div>
                )}
                {!draeLoading && !drae && (
                  <p className="text-sm text-muted-foreground">
                    Sin entradas para <span className="font-semibold">«{word}»</span> en el
                    Diccionario de la lengua española (RAE).
                  </p>
                )}
                {!draeLoading && drae && (
                  <ul className="space-y-5">
                    {drae.meanings.map((meaning, i) => (
                      <li
                        key={i}
                        className="rounded-lg border border-border/50 bg-white/40 p-4 shadow-sm"
                      >
                        <div className="mb-2 flex items-baseline justify-between gap-2">
                          <h3 className="flex items-center gap-2 font-serif text-lg font-semibold uppercase tracking-wide text-scarlet">
                            <Languages className="h-4 w-4 text-gold" />
                            {drae.word}
                          </h3>
                          <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                            acep. {i + 1}
                          </span>
                        </div>
                        {meaning.origin && (
                          <p className="mb-2 font-serif text-xs italic text-muted-foreground">
                            {meaning.origin}
                          </p>
                        )}
                        <ol className="space-y-2">
                          {meaning.senses.map((sense, j) => (
                            <li key={j} className="text-sm leading-relaxed text-ink/90">
                              {sense.raw}
                            </li>
                          ))}
                        </ol>
                      </li>
                    ))}
                  </ul>
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>
        )}
      </SheetContent>
    </Sheet>
  );
}
