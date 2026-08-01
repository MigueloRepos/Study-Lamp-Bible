import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type DraeSense = {
  raw: string;
  number?: number;
  category?: string;
  description?: string;
};

export type DraeMeaning = {
  origin?: string;
  senses: DraeSense[];
};

export type DraeResult = {
  word: string;
  meanings: DraeMeaning[];
};

function normalize(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-záéíóúüñ-]/gi, "")
    .trim();
}

async function fetchWord(word: string): Promise<DraeResult | null> {
  const res = await fetch(`https://rae-api.com/api/words/${encodeURIComponent(word)}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) return null;
  const json = (await res.json()) as Record<string, unknown>;
  const data = json?.data as Record<string, unknown> | undefined;
  const rawMeanings = data?.meanings as Array<Record<string, unknown>> | undefined;
  if (!rawMeanings?.length) return null;
  const meanings: DraeMeaning[] = rawMeanings.map((m) => {
    const origin = m?.origin as Record<string, unknown> | undefined;
    const rawSenses = (m?.senses ?? []) as Array<Record<string, unknown>>;
    return {
      origin: (origin?.raw as string) || undefined,
      senses: rawSenses
        .map((s) => ({
          raw: String(s?.raw ?? "").trim(),
          number: s?.meaning_number as number | undefined,
          category: (s?.category as string) || undefined,
          description: (s?.description as string) || undefined,
        }))
        .filter((s: DraeSense) => s.raw.length > 0),
    };
  });
  return {
    word: (data?.word as string) ?? word,
    meanings: meanings.filter((m) => m.senses.length),
  };
}

export const lookupDrae = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ word: z.string().min(1).max(60) }).parse(data))
  .handler(async ({ data }): Promise<DraeResult | null> => {
    const base = normalize(data.word);
    if (!base) return null;

    const candidates = new Set<string>([base]);
    if (base.endsWith("es") && base.length > 4) candidates.add(base.slice(0, -2));
    if (base.endsWith("s") && base.length > 3) candidates.add(base.slice(0, -1));
    if (base.endsWith("a")) candidates.add(base.slice(0, -1) + "o");

    for (const candidate of candidates) {
      try {
        const result = await fetchWord(candidate);
        if (result) return result;
      } catch {
        // try next candidate
      }
    }
    return null;
  });
