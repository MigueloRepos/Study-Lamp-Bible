// Lazy loader + lookup for the Bible dictionary index.
// Data file: /public/dictionary-index.json (built from
// "Nuevo Diccionario Bíblico Certeza").

export type DictParagraph = { p: number; t: string };
export type DictData = {
  paragraphs: DictParagraph[];
  index: Record<string, number[]>;
};

export type DictEntry = {
  headword: string;
  page: number;
  text: string;
};

let cache: DictData | null = null;
let pending: Promise<DictData> | null = null;

export function normalizeWord(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-zñ0-9\s-]/gi, "")
    .trim();
}

export async function loadDictionary(): Promise<DictData> {
  if (cache) return cache;
  if (!pending) {
    pending = fetch("/dictionary-index.json")
      .then((r) => {
        if (!r.ok) throw new Error("No se pudo cargar el diccionario");
        return r.json() as Promise<DictData>;
      })
      .then((d) => {
        cache = d;
        return d;
      })
      .catch((err) => {
        pending = null;
        throw err;
      });
  }
  return pending;
}

// Try exact then singular/plural then substring key match.
function candidateKeys(word: string): string[] {
  const w = normalizeWord(word);
  if (!w) return [];
  const keys = new Set<string>([w]);
  if (w.endsWith("es") && w.length > 4) keys.add(w.slice(0, -2));
  if (w.endsWith("s") && w.length > 3) keys.add(w.slice(0, -1));
  if (w.endsWith("a") || w.endsWith("o")) {
    keys.add(w.slice(0, -1) + "o");
    keys.add(w.slice(0, -1) + "a");
  }
  return [...keys];
}

export function lookupWord(data: DictData, word: string): DictEntry[] {
  const tried = new Set<number>();
  const results: DictEntry[] = [];

  const push = (headword: string, ids: number[]) => {
    for (const id of ids) {
      if (tried.has(id)) continue;
      tried.add(id);
      const p = data.paragraphs[id];
      if (p) results.push({ headword, page: p.p, text: p.t });
    }
  };

  for (const key of candidateKeys(word)) {
    const ids = data.index[key];
    if (ids && ids.length) push(key, ids);
    if (results.length >= 12) break;
  }

  // Fallback: any indexed key that contains the normalized word
  if (results.length === 0) {
    const w = normalizeWord(word);
    if (w.length >= 4) {
      for (const key of Object.keys(data.index)) {
        if (key.includes(w)) {
          push(key, data.index[key]);
          if (results.length >= 8) break;
        }
      }
    }
  }

  return results.slice(0, 12);
}

// ---- Strong dictionary ----
export type StrongEntry = { s: string; p: number; t: string };
export type StrongData = {
  entries: StrongEntry[];
  index: Record<string, number[]>;
};
export type StrongResult = {
  strong: string; // e.g. H1, G26
  page: number;
  text: string;
};

let strongCache: StrongData | null = null;
let strongPending: Promise<StrongData> | null = null;

export async function loadStrong(): Promise<StrongData> {
  if (strongCache) return strongCache;
  if (!strongPending) {
    strongPending = fetch("/strong-index.json")
      .then((r) => {
        if (!r.ok) throw new Error("No se pudo cargar el diccionario Strong");
        return r.json() as Promise<StrongData>;
      })
      .then((d) => {
        strongCache = d;
        return d;
      })
      .catch((err) => {
        strongPending = null;
        throw err;
      });
  }
  return strongPending;
}

export function lookupStrong(data: StrongData, word: string): StrongResult[] {
  const tried = new Set<number>();
  const results: StrongResult[] = [];
  const push = (ids: number[]) => {
    for (const id of ids) {
      if (tried.has(id)) continue;
      tried.add(id);
      const e = data.entries[id];
      if (e) results.push({ strong: e.s, page: e.p, text: e.t });
      if (results.length >= 12) break;
    }
  };
  for (const key of candidateKeys(word)) {
    const ids = data.index[key];
    if (ids && ids.length) push(ids);
    if (results.length >= 12) break;
  }
  if (results.length === 0) {
    const w = normalizeWord(word);
    if (w.length >= 2) {
      const isNum = /^\d+$/.test(w);
      for (const key of Object.keys(data.index)) {
        if (
          key === w ||
          (isNum && (key === "h" + w || key === "g" + w)) ||
          key.startsWith(w) ||
          (w.length >= 3 && key.includes(w))
        ) {
          push(data.index[key]);
          if (results.length >= 12) break;
        }
      }
    }
  }
  return results.slice(0, 12);
}

// ---- Holman dictionary ----
export type HolmanResult = {
  headword: string;
  page: number;
  text: string;
};

let holmanCache: DictData | null = null;
let holmanPending: Promise<DictData> | null = null;

export async function loadHolman(): Promise<DictData> {
  if (holmanCache) return holmanCache;
  if (!holmanPending) {
    holmanPending = fetch("/holman-index.json")
      .then((r) => {
        if (!r.ok) throw new Error("No se pudo cargar el diccionario Holman");
        return r.json() as Promise<DictData>;
      })
      .then((d) => {
        holmanCache = d;
        return d;
      })
      .catch((err) => {
        holmanPending = null;
        throw err;
      });
  }
  return holmanPending;
}

export function lookupHolman(data: DictData, word: string): HolmanResult[] {
  return lookupWord(data, word).slice(0, 8);
}
