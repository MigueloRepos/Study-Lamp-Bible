import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { GoogleGenAI } from "@google/genai";

export type SermonTheme = {
  id: string;
  title: string;
  description: string;
  focus: string;
  recommendedType: "expositivo" | "tematico" | "textual" | "doctrinal" | "biografico";
};

export type PassageAnalysisResult = {
  centralIdea: string;
  contextualSummary: string;
  suggestedThemes: SermonTheme[];
};

export type SermonPoint = {
  number: number;
  title: string;
  scriptureSupport: string;
  explanation: string;
  illustration: string;
  application: string;
};

export type GeneratedSermon = {
  title: string;
  typeLabel: string;
  scriptureReference: string;
  homileticalProposition: string;
  sermonObjective: string;
  introduction: {
    hook: string;
    context: string;
    transition: string;
  };
  mainPoints: SermonPoint[];
  conclusion: {
    summary: string;
    challenge: string;
    closingPrayer: string;
  };
  oratoryTips: string[];
};

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Falta la clave API de Gemini (process.env.GEMINI_API_KEY no está configurada).",
    );
  }
  return new GoogleGenAI({ apiKey });
}

function cleanJsonResponse(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json/i, "");
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```/, "");
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  return cleaned.trim();
}

export const analyzePassageForSermon = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        bookName: z.string().min(1),
        chapter: z.number().int().min(1),
        versesText: z.string().min(1),
        selectedVerses: z.array(z.string()).optional(),
        customNotes: z.string().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<PassageAnalysisResult> => {
    const ai = getAIClient();

    const selectedVersesInfo =
      data.selectedVerses && data.selectedVerses.length > 0
        ? `Versículos resaltados especialmente por el usuario: ${data.selectedVerses.join(", ")}`
        : "Se está analizando el pasaje o capítulo completo proporcionado.";

    const notesInfo = data.customNotes
      ? `Notas adicionales u observaciones del usuario sobre el texto: ${data.customNotes}`
      : "";

    const prompt = `
Actúa como un experto maestro en homilética bíblica, hermenéutica, exégesis y oratoria sagrada.
Analiza con rigor espiritual y teológico el siguiente pasaje de la Biblia (Reina-Valera 1960):

Libro y Capítulo: ${data.bookName} ${data.chapter}
Texto bíblico:
---
${data.versesText}
---
${selectedVersesInfo}
${notesInfo}

Tu misión es:
1. Extraer la IDEA CENTRAL del pasaje (Proposición Homilética / Idea Exegética), formulada en una oración clara, profunda y fiel al autor bíblico.
2. Proporcionar un breve resumen contextual (histórico, literario y teológico).
3. Sugerir entre 4 y 6 TEMAS POSIBLES de predicación que surgen orgánicamente del texto. Para cada tema, sugiere el TIPO DE SERMÓN más recomendable entre:
   - "expositivo": Análisis secuencial del pasaje respetando su estructura.
   - "tematico": Desarrollo de un tema teológico presente en el pasaje.
   - "textual": Centrado en una declaración o versículo clave del pasaje.
   - "doctrinal": Profundización en una doctrina cardinal (soteriología, gracia, santidad, etc.).
   - "biografico": Análisis del carácter, vida o lecciones de algún personaje bíblico en el texto.

DEVUELVE ÚNICAMENTE UN OBJETO JSON VÁLIDO con esta estructura exacta:
{
  "centralIdea": "La idea central / proposición homilética del pasaje...",
  "contextualSummary": "Resumen del contexto literario e histórico...",
  "suggestedThemes": [
    {
      "id": "theme-1",
      "title": "Título del tema 1",
      "description": "Descripción homilética explicativa de cómo abordar este tema...",
      "focus": "Por qué este tema resplandece en el pasaje...",
      "recommendedType": "expositivo" // o "tematico", "textual", "doctrinal", "biografico"
    }
  ]
}
No incluyas texto de introducción ni de cierre, solo el JSON.
`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      });

      const text = response.text || "";
      const cleaned = cleanJsonResponse(text);
      const parsed = JSON.parse(cleaned) as PassageAnalysisResult;
      return parsed;
    } catch (err) {
      console.error("Error en analyzePassageForSermon:", err);
      // Fallback a gemini-3.6-flash si hubiese problema
      const fallbackResponse = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      });
      const text = fallbackResponse.text || "";
      const cleaned = cleanJsonResponse(text);
      return JSON.parse(cleaned) as PassageAnalysisResult;
    }
  });

export const buildSermonFromTheme = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        bookName: z.string().min(1),
        chapter: z.number().int().min(1),
        versesText: z.string().min(1),
        centralIdea: z.string().min(1),
        selectedThemeTitle: z.string().min(1),
        selectedThemeDescription: z.string().min(1),
        sermonType: z.enum(["expositivo", "tematico", "textual", "doctrinal", "biografico"]),
        targetAudience: z.string().optional(),
        customInstructions: z.string().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<GeneratedSermon> => {
    const ai = getAIClient();

    const audienceStr = data.targetAudience || "Congregación general / Culto principal";
    const customStr = data.customInstructions
      ? `Instrucciones adicionales del predicador: ${data.customInstructions}`
      : "";

    const prompt = `
Actúa como un experto maestro en homilética, hermenéutica bíblica, exégesis y oratoria sagrada, al estilo de los grandes expositores bíblicos (como G. Campbell Morgan, Charles Spurgeon o John Stott).
Construye un SERMÓN COMPLETO y PROFUNDO basado en el pasaje de ${data.bookName} ${data.chapter}.

DATOS BASE DEL SERMÓN:
- Pasaje bíblico: ${data.bookName} ${data.chapter} (Reina-Valera 1960)
- Idea Central del pasaje (Proposición): ${data.centralIdea}
- Tema seleccionado: "${data.selectedThemeTitle}" — ${data.selectedThemeDescription}
- Tipo de Sermón solicitado: ${data.sermonType.toUpperCase()}
- Audiencia objetivo: ${audienceStr}
${customStr}

TEXTO DEL PASAJE:
---
${data.versesText}
---

REGLAS SEGÚN EL TIPO DE SERMÓN:
- Si es EXPOSITIVO: Extrae los puntos principales de la estructura natural de los versículos del pasaje.
- Si es TEMÁTICO: Desarrolla el tema conectando las verdades del pasaje con principios y escrituras afines de la Biblia.
- Si es TEXTUAL: Toma una frase o versículo específico como columna vertebral y divide sus declaraciones en los puntos principales.
- Si es DOCTRINAL: Profundiza con rigor teológico en la doctrina que el pasaje revela, explicando su significado cristiano y práctico.
- Si es BIOGRÁFICO: Analiza los rasgos de carácter, decisiones, fe o fallas del personaje presente y sus lecciones espirituales.

ESTRUCTURA DEL SERMÓN (DEVUELVE ÚNICAMENTE UN JSON VÁLIDO CON ESTE FORMATO):
{
  "title": "Título atractivo, reverente y memorizable del sermón",
  "typeLabel": "Sermón Expositivo" // Ejemplo según el tipo
  "scriptureReference": "${data.bookName} ${data.chapter} (Reina-Valera 1960)",
  "homileticalProposition": "La verdad central sintetizada en una oración poderosa que se predica",
  "sermonObjective": "Que la congregación logre comprender, sentir y poner en acción...",
  "introduction": {
    "hook": "Gancho inicial de atención: ilustración, pregunta cautivante o anécdota pastoral",
    "context": "Contexto histórico, cultural o literario del texto",
    "transition": "Transición clara que conecta con la idea central y anticipa los puntos"
  },
  "mainPoints": [
    {
      "number": 1,
      "title": "Enunciado homilético del punto I (claro y en voz activa)",
      "scriptureSupport": "Versículos específicos del pasaje o referencias clave",
      "explanation": "Desarrollo exegético y teológico profundo de este punto...",
      "illustration": "Una ilustración, analogía o ejemplo práctico de la vida real",
      "application": "Aplicación directa a la vida del creyente hoy"
    },
    {
      "number": 2,
      "title": "Enunciado homilético del punto II",
      "scriptureSupport": "Versículos de respaldo",
      "explanation": "Desarrollo exegético...",
      "illustration": "Ilustración o analogía",
      "application": "Aplicación pastoral"
    },
    {
      "number": 3,
      "title": "Enunciado homilético del punto III",
      "scriptureSupport": "Versículos de respaldo",
      "explanation": "Desarrollo exegético...",
      "illustration": "Ilustración o analogía",
      "application": "Aplicación pastoral"
    }
  ],
  "conclusion": {
    "summary": "Recapitulación clara de los puntos principales",
    "challenge": "Llamado a la acción, desafío pastoral o invitación personal",
    "closingPrayer": "Oración final en primera persona del plural, guiando a la congregación en respuesta a la Palabra"
  },
  "oratoryTips": [
    "Consejo 1 sobre tono de voz, ritmo o pausas sugeridas para la introducción...",
    "Consejo 2 sobre énfasis vocal y contacto visual en los puntos clave...",
    "Consejo 3 sobre cómo modular el tono en el llamado final..."
  ]
}
Asegúrate de que los contenidos sean ricos, profundos y dignos de un estudio pastoral o predicación real. No incluyas nada fuera del JSON.
`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.5,
        },
      });

      const text = response.text || "";
      const cleaned = cleanJsonResponse(text);
      return JSON.parse(cleaned) as GeneratedSermon;
    } catch (err) {
      console.error("Error en buildSermonFromTheme:", err);
      // Fallback a gemini-3.6-flash si hubiese problema
      const fallbackResponse = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.5,
        },
      });
      const text = fallbackResponse.text || "";
      const cleaned = cleanJsonResponse(text);
      return JSON.parse(cleaned) as GeneratedSermon;
    }
  });
