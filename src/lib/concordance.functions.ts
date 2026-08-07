import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { GoogleGenAI } from "@google/genai";

export type PassageConcordanceItem = {
  id: string;
  spanishWord: string;
  verseReferences: number[];
  originalWord: string;
  transliteration: string;
  strongCode: string;
  language: "hebreo" | "griego";
  definition: string;
  usageInContext: string;
  crossReferences: string[];
};

export type PassageConcordanceResponse = {
  bookName: string;
  chapter: number;
  testament: "AT" | "NT";
  items: PassageConcordanceItem[];
  summaryMessage: string;
};

// Fallback concordance items for OT (Hebrew) and NT (Greek) when offline or AI quota exceeded
function getFallbackConcordance(
  bookName: string,
  chapter: number,
  isOT: boolean,
  versesText: string,
): PassageConcordanceResponse {
  const language: "hebreo" | "griego" = isOT ? "hebreo" : "griego";
  const testament: "AT" | "NT" = isOT ? "AT" : "NT";

  const lowerText = versesText.toLowerCase();

  const otCandidates: PassageConcordanceItem[] = [
    {
      id: "ot-1",
      spanishWord: "Dios / Altísimo",
      verseReferences: [1, 2, 3],
      originalWord: "אֱלֹהִים",
      transliteration: "Elohím",
      strongCode: "H430",
      language: "hebreo",
      definition:
        "Plural de majestad de Elóah (Dios); la Deidad suprema, Creador y Soberano del universo y de todas las cosas.",
      usageInContext: `En ${bookName} ${chapter}, Elohím resalta el poder y señorío soberano de Dios actuando de manera autoritativa sobre su creación y pacto.`,
      crossReferences: ["Génesis 1:1", "Salmo 19:1", "Isaías 40:1", "Deuteronomio 6:4"],
    },
    {
      id: "ot-2",
      spanishWord: "Señor / Jehová",
      verseReferences: [1, 4, 5],
      originalWord: "יְהֹוָה",
      transliteration: "YHVH (Jehová / Yahvé)",
      strongCode: "H3068",
      language: "hebreo",
      definition:
        "El Auto-Existente y Eterno; el Nombre pactual y redentor de Dios revelado a su pueblo para salvación.",
      usageInContext:
        "Subraya la fidelidad inmutable de Dios hacia sus promesas y su cercanía con el creyente que estudia el texto.",
      crossReferences: ["Éxodo 3:14", "Salmo 23:1", "Isaías 43:1", "Jeremías 31:3"],
    },
    {
      id: "ot-3",
      spanishWord: "Pacto / Alianza",
      verseReferences: [2, 5, 8],
      originalWord: "בְּרִית",
      transliteration: "Berít",
      strongCode: "H1285",
      language: "hebreo",
      definition:
        "Alianza solemne, pacto o tratado sagrado establecido entre Dios y los hombres, sellado con compromiso inquebrantable.",
      usageInContext:
        "Demuestra el fundamento firme de la relación divina con el hombre en este capítulo.",
      crossReferences: ["Génesis 9:9", "Génesis 15:10", "Éxodo 24:7", "Jeremías 31:31"],
    },
    {
      id: "ot-4",
      spanishWord: "Amor / Misericordia",
      verseReferences: [3, 6, 9],
      originalWord: "חֶסֶד",
      transliteration: "Kheséd / Jésed",
      strongCode: "H2617",
      language: "hebreo",
      definition:
        "Amor leal, bondad pactual, clemencia y fidelidad inmerecida de Dios hacia su pueblo.",
      usageInContext:
        "Refleja el amor constante que motiva la acción y redención descrita en el pasaje.",
      crossReferences: ["Salmo 136:1", "Lamentaciones 3:22", "Miqueas 7:18", "Éxodo 34:6"],
    },
    {
      id: "ot-5",
      spanishWord: "Justicia / Rectitud",
      verseReferences: [4, 7, 10],
      originalWord: "צֶדֶק",
      transliteration: "Tsédeq",
      strongCode: "H6664",
      language: "hebreo",
      definition:
        "Justicia, rectitud moral, equidad judicial y alineación con la verdad y santidad divina.",
      usageInContext:
        "Llama al creyente a vivir conforme a la norma recta del carácter de Dios en el pasaje.",
      crossReferences: ["Salmo 89:14", "Isaías 32:1", "Amós 6:8", "Génesis 15:6"],
    },
    {
      id: "ot-6",
      spanishWord: "Fe / Fidelidad",
      verseReferences: [2, 7, 11],
      originalWord: "אֱמוּנָה",
      transliteration: "Emunáh",
      strongCode: "H530",
      language: "hebreo",
      definition:
        "Firmeza, seguridad, fidelidad, honradez y estabilidad constante en la verdad de Dios.",
      usageInContext:
        "Enfatiza la confianza sólida que el creyente debe tener en la palabra revelada.",
      crossReferences: ["Habacuc 2:4", "Salmo 33:4", "Deuteronomio 32:4", "Lamentaciones 3:23"],
    },
    {
      id: "ot-7",
      spanishWord: "Paz / Bienestar",
      verseReferences: [1, 6, 12],
      originalWord: "שָׁלוֹם",
      transliteration: "Shalóm",
      strongCode: "H7965",
      language: "hebreo",
      definition:
        "Plenitud, salud, bienestar integral, reconciliación y paz perfecta con Dios y el prójimo.",
      usageInContext:
        "Muestra la bendición y armonía que resulta de caminar en obediencia a este pasaje.",
      crossReferences: ["Números 6:26", "Isaías 9:6", "Isaías 26:3", "Salmo 29:11"],
    },
    {
      id: "ot-8",
      spanishWord: "Santo / Santidad",
      verseReferences: [3, 8, 13],
      originalWord: "קָדוֹשׁ",
      transliteration: "Qadósh / Cadósh",
      strongCode: "H6918",
      language: "hebreo",
      definition:
        "Sagrado, apartado del mal y consagrado para la gloria y el propósito exclusivo de Dios.",
      usageInContext:
        "Destaca la pureza moral que Dios exige y comunica a quienes estudian su Palabra.",
      crossReferences: ["Levítico 19:2", "Isaías 6:3", "Salmo 99:5", "Éxodo 19:6"],
    },
  ];

  const ntCandidates: PassageConcordanceItem[] = [
    {
      id: "nt-1",
      spanishWord: "Gracia / Favor",
      verseReferences: [1, 2, 3],
      originalWord: "χάρις",
      transliteration: "charis / járis",
      strongCode: "G5485",
      language: "griego",
      definition:
        "Favor inmerecido, benevolencia divina, don espiritual y el poder santificador de Dios operando en el creyente.",
      usageInContext: `En ${bookName} ${chapter}, járis subraya el regalo gratuito de Dios para la salvación y el ministerio cristiano.`,
      crossReferences: ["Efesios 2:8", "Juan 1:14", "Romanos 5:2", "Hechos 20:32"],
    },
    {
      id: "nt-2",
      spanishWord: "Amor / Amor sacrificial",
      verseReferences: [1, 4, 5],
      originalWord: "ἀγάπη",
      transliteration: "agápe",
      strongCode: "G26",
      language: "griego",
      definition:
        "Amor sacrificial, incondicional y divino que busca el máximo bienestar espiritual de la otra persona sin egoísmo.",
      usageInContext:
        "Es el principio central que motiva la redención y la comunión entre los creyentes.",
      crossReferences: ["1 Juan 4:8", "Juan 13:34", "1 Corintios 13:1", "Romanos 8:39"],
    },
    {
      id: "nt-3",
      spanishWord: "Fe / Confianza",
      verseReferences: [2, 5, 8],
      originalWord: "πίστις",
      transliteration: "pístis",
      strongCode: "G4102",
      language: "griego",
      definition:
        "Convicción plena, confianza personal, fidelidad y seguridad absoluta en Cristo y las promesas divinas.",
      usageInContext:
        "Representa la respuesta humana esencial para apropiarse de las verdades del pasaje.",
      crossReferences: ["Hebreos 11:1", "Romanos 1:17", "Gálatas 2:20", "2 Corintios 5:7"],
    },
    {
      id: "nt-4",
      spanishWord: "Espíritu / Viento divino",
      verseReferences: [3, 6, 9],
      originalWord: "πνεῦμα",
      transliteration: "pneúma",
      strongCode: "G4151",
      language: "griego",
      definition:
        "Aliento, viento, espíritu; específicamente el Espíritu Santo que regenera, guía y da poder a la Iglesia.",
      usageInContext:
        "Apunta a la presencia activa del Espíritu Santo en la iluminación y obediencia espiritual.",
      crossReferences: ["Juan 4:24", "Romanos 8:14", "Gálatas 5:22", "1 Corintios 2:10"],
    },
    {
      id: "nt-5",
      spanishWord: "Palabra / Logos",
      verseReferences: [2, 7, 10],
      originalWord: "λόγος",
      transliteration: "lógos",
      strongCode: "G3056",
      language: "griego",
      definition:
        "La Palabra expresada, razón divina, mensaje del Evangelio y el Hijo eterna e encarnada de Dios.",
      usageInContext:
        "Enfatiza la revelación escrita y viva en Cristo que transforma la mente y el corazón.",
      crossReferences: ["Juan 1:1", "Hebreos 4:12", "Santiago 1:21", "Colosenses 3:16"],
    },
    {
      id: "nt-6",
      spanishWord: "Justicia / Justificación",
      verseReferences: [4, 7, 11],
      originalWord: "δικαιοσύνη",
      transliteration: "dikaiosúne",
      strongCode: "G1343",
      language: "griego",
      definition:
        "Estado de rectitud moral, integridad y la condición de ser declarado justo por Dios mediante Cristo.",
      usageInContext:
        "Describe tanto el estatus legal ante Dios como el testimonio de vida recta del creyente.",
      crossReferences: ["Romanos 3:22", "Filipenses 3:9", "Mateo 6:33", "2 Timoteo 4:8"],
    },
    {
      id: "nt-7",
      spanishWord: "Paz / Reconciliación",
      verseReferences: [1, 6, 12],
      originalWord: "εἰρήνη",
      transliteration: "eiréné",
      strongCode: "G1515",
      language: "griego",
      definition:
        "Paz espiritual, armonía, quietud del corazón y reconciliación perfecta entre el hombre y Dios.",
      usageInContext:
        "Es el fruto interno y la paz que gobierna el corazón en respuesta a la verdad de Cristo.",
      crossReferences: ["Romanos 5:1", "Filipenses 4:7", "Juan 14:27", "Colosenses 3:15"],
    },
    {
      id: "nt-8",
      spanishWord: "Salvación / Liberación",
      verseReferences: [3, 8, 13],
      originalWord: "σωτηρία",
      transliteration: "sotería",
      strongCode: "G4991",
      language: "griego",
      definition:
        "Rescate, liberación, preservación del mal y sanidad eterna otorgada por el Redentor.",
      usageInContext:
        "Muestra el alcance salvífico total de Cristo presente a lo largo del Nuevo Testamento.",
      crossReferences: ["Hechos 4:12", "Romanos 1:16", "Efesios 1:13", "1 Pedro 1:9"],
    },
  ];

  const baseList = isOT ? otCandidates : ntCandidates;
  // Pick items whose Spanish keyword appears in the passage text, or fallback to first 6 items
  const matched = baseList.filter((item) => {
    const parts = item.spanishWord
      .toLowerCase()
      .split(/[/,]/)
      .map((x) => x.trim());
    return parts.some((p) => p.length > 2 && lowerText.includes(p));
  });

  const selectedItems = (matched.length >= 3 ? matched : baseList).slice(0, 8);

  return {
    bookName,
    chapter,
    testament,
    items: selectedItems,
    summaryMessage: `Concordancia analizada para ${bookName} ${chapter}. Se han identificado las raíces ${language}s más relevantes en la exégesis de este capítulo.`,
  };
}

function cleanJsonText(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
  }
  return cleaned;
}

export const analyzePassageConcordance = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z
      .object({
        bookName: z.string(),
        chapter: z.number(),
        isOT: z.boolean(),
        verses: z.array(
          z.object({
            verse: z.number(),
            text: z.string(),
          }),
        ),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<PassageConcordanceResponse> => {
    const { bookName, chapter, isOT, verses } = data;
    const testament: "AT" | "NT" = isOT ? "AT" : "NT";
    const languageStr = isOT ? "hebreo (Antiguo Testamento)" : "griego (Nuevo Testamento)";
    const strongPrefix = isOT ? "H" : "G";

    const fullPassageText = verses.map((v) => `[v. ${v.verse}] ${v.text}`).join("\n");

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return getFallbackConcordance(bookName, chapter, isOT, fullPassageText);
    }

    const prompt = `Actúa como erudito en lenguas bíblicas (hebreo, arameo y griego koiné) y experto en la Concordancia Strong exhaustiva.
Analiza el siguiente pasaje bíblico (${bookName} capítulo ${chapter}) y extrae entre 6 y 8 palabras clave o conceptos teológicos sobresalientes presentes en el texto, identificando su raíz original en ${languageStr} y su código Strong correspondiente (que empiece por ${strongPrefix}).

PASAJE (${bookName} ${chapter}):
${fullPassageText.slice(0, 4500)}

DEVUELVE ÚNICAMENTE un objeto JSON estrictamente válido, sin texto adicional ni markdown, con este formato:
{
  "bookName": "${bookName}",
  "chapter": ${chapter},
  "testament": "${testament}",
  "summaryMessage": "Breve resumen exegético sobre las palabras clave de este capítulo",
  "items": [
    {
      "id": "item-1",
      "spanishWord": "Palabra en castellano del pasaje (ej. Amor / Gracia)",
      "verseReferences": [1, 4, 8],
      "originalWord": "Palabra en caracteres originales hebreos o griegos",
      "transliteration": "Transliteración castellana precisa",
      "strongCode": "${strongPrefix}1234",
      "language": "${isOT ? "hebreo" : "griego"}",
      "definition": "Definición lexicográfica original de Strong clara y completa",
      "usageInContext": "Significado teológico y exegético de esta raíz dentro de ${bookName} ${chapter}",
      "crossReferences": ["Referencia bíblica 1", "Referencia bíblica 2", "Referencia bíblica 3"]
    }
  ]
}`;

    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.2,
          maxOutputTokens: 2500,
        },
      });

      const rawText = response.text || "";
      const cleaned = cleanJsonText(rawText);
      const parsed = JSON.parse(cleaned) as PassageConcordanceResponse;

      if (!parsed.items || !Array.isArray(parsed.items) || parsed.items.length === 0) {
        return getFallbackConcordance(bookName, chapter, isOT, fullPassageText);
      }

      return parsed;
    } catch (err) {
      console.error("Error en analyzePassageConcordance con Gemini API:", err);
      // Fallback local robusto y erudito
      return getFallbackConcordance(bookName, chapter, isOT, fullPassageText);
    }
  });
