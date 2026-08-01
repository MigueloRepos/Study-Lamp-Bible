import React, { useState } from "react";
import {
  BookOpen,
  Sparkles,
  ScrollText,
  Flame,
  Copy,
  Check,
  Printer,
  RefreshCw,
  ArrowRight,
  Lightbulb,
  Award,
  BookMarked,
  HeartHandshake,
  Layers,
  ChevronRight,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { cn } from "../lib/utils";
import {
  analyzePassageForSermon,
  buildSermonFromTheme,
  type PassageAnalysisResult,
  type SermonTheme,
  type GeneratedSermon,
} from "../lib/sermon.functions";
import type { Book } from "../lib/bible";

type SermonType = "expositivo" | "tematico" | "textual" | "doctrinal" | "biografico";

const SERMON_TYPES: {
  id: SermonType;
  label: string;
  badge: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "expositivo",
    label: "Expositivo",
    badge: "Estructural & Secuencial",
    description:
      "Explica el pasaje versículo a versículo, derivando los puntos principales directamente de la estructura y orden del texto bíblico.",
    icon: <Layers className="h-4 w-4 text-accent" />,
  },
  {
    id: "tematico",
    label: "Temático",
    badge: "Desarrollo Teológico",
    description:
      "Toma un tema principal o idea central del pasaje y lo desarrolla homiléticamente con apoyo de escrituras afines en toda la Biblia.",
    icon: <Flame className="h-4 w-4 text-scarlet" />,
  },
  {
    id: "textual",
    label: "Textual",
    badge: "Análisis de Frases",
    description:
      "Toma un versículo o declaración específica como columna vertebral y divide sus palabras o frases exactas en los puntos del sermón.",
    icon: <FileText className="h-4 w-4 text-gold" />,
  },
  {
    id: "doctrinal",
    label: "Doctrinal",
    badge: "Verdad Cardinal",
    description:
      "Profundiza con rigor teológico en la doctrina fundamental (gracia, salvación, santidad, cristología) revelada en el texto.",
    icon: <Award className="h-4 w-4 text-accent" />,
  },
  {
    id: "biografico",
    label: "Biográfico",
    badge: "Carácter & Lecciones",
    description:
      "Analiza las virtudes, fallas, fe y carácter de los personajes del pasaje, extrayendo aplicaciones prácticas para el creyente.",
    icon: <HeartHandshake className="h-4 w-4 text-scarlet" />,
  },
];

interface SermonBuilderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentBook?: Book;
  chapter: number;
  verses: { verse: number; text: string }[];
  keyVerses: number[];
  onSaveToNotes?: (textSummary: string) => void;
}

export function SermonBuilderModal({
  open,
  onOpenChange,
  currentBook,
  chapter,
  verses,
  keyVerses,
  onSaveToNotes,
}: SermonBuilderModalProps) {
  // Step: 1 (Analysis / Theme Selection), 2 (Sermon Generation & Reading)
  const [step, setStep] = useState<1 | 2>(1);

  // Passage selection state
  const [useOnlyKeyVerses, setUseOnlyKeyVerses] = useState(false);
  const [customNotes, setCustomNotes] = useState("");

  // Analysis result state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PassageAnalysisResult | null>(null);

  // Selected theme & sermon type
  const [selectedTheme, setSelectedTheme] = useState<SermonTheme | null>(null);
  const [sermonType, setSermonType] = useState<SermonType>("expositivo");
  const [targetAudience, setTargetAudience] = useState("Congregación general / Culto principal");
  const [customInstructions, setCustomInstructions] = useState("");

  // Sermon generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [sermon, setSermon] = useState<GeneratedSermon | null>(null);

  // Copy success feedback
  const [copied, setCopied] = useState(false);
  const [savedToNotes, setSavedToNotes] = useState(false);

  const getPassageText = () => {
    if (!verses || verses.length === 0) return "";
    if (useOnlyKeyVerses && keyVerses.length > 0) {
      return verses
        .filter((v) => keyVerses.includes(v.verse))
        .map((v) => `v.${v.verse} ${v.text}`)
        .join("\n");
    }
    return verses.map((v) => `v.${v.verse} ${v.text}`).join("\n");
  };

  const handleAnalyze = async () => {
    if (!currentBook) return;
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const passageText = getPassageText();
      const res = await analyzePassageForSermon({
        data: {
          bookName: currentBook.name,
          chapter,
          versesText: passageText,
          selectedVerses:
            useOnlyKeyVerses && keyVerses.length > 0 ? keyVerses.map((v) => `v.${v}`) : undefined,
          customNotes: customNotes.trim() || undefined,
        },
      });
      setAnalysis(res);
      if (res.suggestedThemes.length > 0) {
        const first = res.suggestedThemes[0];
        setSelectedTheme(first);
        if (first.recommendedType) {
          setSermonType(first.recommendedType);
        }
      }
    } catch (err) {
      console.error(err);
      setAnalysisError(
        "No se pudo analizar el pasaje. Verifica tu conexión a internet e inténtalo de nuevo.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleBuildSermon = async () => {
    if (!currentBook || !analysis || !selectedTheme) return;
    setIsGenerating(true);
    setGenerationError(null);
    try {
      const passageText = getPassageText();
      const res = await buildSermonFromTheme({
        data: {
          bookName: currentBook.name,
          chapter,
          versesText: passageText,
          centralIdea: analysis.centralIdea,
          selectedThemeTitle: selectedTheme.title,
          selectedThemeDescription: selectedTheme.description,
          sermonType,
          targetAudience: targetAudience.trim() || undefined,
          customInstructions: customInstructions.trim() || undefined,
        },
      });
      setSermon(res);
      setStep(2);
    } catch (err) {
      console.error(err);
      setGenerationError("Ocurrió un error al construir el sermón. Por favor, intenta nuevamente.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopySermonText = () => {
    if (!sermon) return;
    const lines: string[] = [];
    lines.push(`TITULO: ${sermon.title}`);
    lines.push(`TEXTO BÍBLICO: ${sermon.scriptureReference}`);
    lines.push(`TIPO DE SERMÓN: ${sermon.typeLabel}`);
    lines.push(`IDEA CENTRAL (PROPOSICIÓN): ${sermon.homileticalProposition}`);
    lines.push(`OBJETIVO DEL SERMÓN: ${sermon.sermonObjective}`);
    lines.push("");
    lines.push("=== INTRODUCCIÓN ===");
    lines.push(`• Gancho: ${sermon.introduction.hook}`);
    lines.push(`• Contexto: ${sermon.introduction.context}`);
    lines.push(`• Transición: ${sermon.introduction.transition}`);
    lines.push("");
    lines.push("=== CUERPO DEL SERMÓN ===");
    sermon.mainPoints.forEach((pt) => {
      lines.push(`PUNTO ${pt.number}: ${pt.title} (${pt.scriptureSupport})`);
      lines.push(`  Explicación: ${pt.explanation}`);
      lines.push(`  Ilustración: ${pt.illustration}`);
      lines.push(`  Aplicación: ${pt.application}`);
      lines.push("");
    });
    lines.push("=== CONCLUSIÓN & LLAMADO ===");
    lines.push(`• Resumen: ${sermon.conclusion.summary}`);
    lines.push(`• Desafío Pastoral: ${sermon.conclusion.challenge}`);
    lines.push(`• Oración de Cierre: ${sermon.conclusion.closingPrayer}`);
    lines.push("");
    if (sermon.oratoryTips && sermon.oratoryTips.length > 0) {
      lines.push("=== CONSEJOS DE ORATORIA SAGRADA ===");
      sermon.oratoryTips.forEach((tip, idx) => {
        lines.push(`${idx + 1}. ${tip}`);
      });
    }

    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSaveToNotes = () => {
    if (!sermon || !onSaveToNotes) return;
    const md = `
### Sermón: ${sermon.title} (${sermon.typeLabel})
**Texto:** ${sermon.scriptureReference}
**Idea Central:** ${sermon.homileticalProposition}
**Objetivo:** ${sermon.sermonObjective}

**Puntos Principales:**
${sermon.mainPoints
  .map((p) => `1. **${p.title}** (${p.scriptureSupport}): ${p.explanation.slice(0, 160)}...`)
  .join("\n")}

**Desafío Final:** ${sermon.conclusion.challenge}
`.trim();

    onSaveToNotes(md);
    setSavedToNotes(true);
    setTimeout(() => setSavedToNotes(false), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleReset = () => {
    setStep(1);
    setSermon(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] w-[96vw] max-w-5xl overflow-y-auto bg-card p-0 shadow-2xl">
        {/* Modal Header */}
        <DialogHeader className="sticky top-0 z-20 border-b border-border/80 bg-background/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent shadow-sm">
                <ScrollText className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="font-serif text-xl text-ink sm:text-2xl">
                  Taller de Homilética & Oratoria Bíblica
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  {currentBook ? `${currentBook.name} ${chapter}` : "Reina-Valera 1960"} ·{" "}
                  {step === 1 ? "Paso 1: Idea Central y Temas" : "Paso 2: Sermón Homilético"}
                </p>
              </div>
            </div>

            {step === 2 && (
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/80 px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-secondary"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Cambiar tema o tipo
              </button>
            )}
          </div>
        </DialogHeader>

        {/* STEP 1: PASSAGE ANALYSIS & THEME SELECTION */}
        {step === 1 && (
          <div className="space-y-6 px-6 py-6">
            {/* Passage scope box */}
            <div className="rounded-xl border border-border/70 bg-secondary/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-serif text-sm font-semibold text-ink">
                    Pasaje base: {currentBook?.name} {chapter}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {useOnlyKeyVerses && keyVerses.length > 0
                      ? `Analizando únicamente tus ${keyVerses.length} versículo(s) marcados (${keyVerses.join(", ")})`
                      : "Analizando el capítulo completo."}
                  </p>
                </div>
                {keyVerses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setUseOnlyKeyVerses(!useOnlyKeyVerses)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition",
                      useOnlyKeyVerses
                        ? "border-scarlet bg-scarlet/10 text-scarlet"
                        : "border-border bg-card text-muted-foreground hover:text-ink",
                    )}
                  >
                    <BookMarked className="h-3.5 w-3.5" />
                    {useOnlyKeyVerses
                      ? "Usando versículos marcados"
                      : "Usar solo versículos marcados"}
                  </button>
                )}
              </div>

              {/* Optional custom notes */}
              <div className="mt-3">
                <input
                  type="text"
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="Opcional: nota para enfocar el análisis (ej: 'Concéntrate en el nuevo nacimiento de Nicodemo')"
                  className="w-full rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-ink placeholder:text-muted-foreground/70 focus:border-accent focus:outline-none"
                />
              </div>

              {!analysis && !isAnalyzing && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={handleAnalyze}
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground shadow-sm transition hover:bg-accent/90"
                  >
                    <Sparkles className="h-4 w-4" />
                    Analizar Pasaje y Extraer Idea Central
                  </button>
                </div>
              )}
            </div>

            {/* Loading Analysis state */}
            {isAnalyzing && (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-12 text-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                <p className="mt-3 font-serif text-base text-ink">Exponiendo el texto sagrado…</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Extrayendo idea central exegética y orientaciones homiléticas de{" "}
                  {currentBook?.name} {chapter}.
                </p>
              </div>
            )}

            {analysisError && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {analysisError}
              </div>
            )}

            {/* Analysis Result & Themes */}
            {analysis && !isAnalyzing && (
              <div className="space-y-6">
                {/* Central Idea Banner */}
                <div className="rounded-2xl border border-gold/40 bg-[color-mix(in_oklab,var(--gold)_12%,transparent)] p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gold">
                    <Sparkles className="h-4 w-4" />
                    Idea Central del Pasaje (Proposición Homilética)
                  </div>
                  <p className="mt-2 font-serif text-lg leading-relaxed text-ink sm:text-xl">
                    “{analysis.centralIdea}”
                  </p>
                  {analysis.contextualSummary && (
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-semibold text-ink/90">Contexto:</span>{" "}
                      {analysis.contextualSummary}
                    </p>
                  )}
                </div>

                {/* Suggested Themes Selector */}
                <div>
                  <h4 className="mb-3 flex items-center gap-2 font-serif text-base font-semibold text-ink">
                    <Flame className="h-4 w-4 text-scarlet" />
                    1. Selecciona un Tema o Ángulo para tu Sermón:
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {analysis.suggestedThemes.map((theme) => {
                      const isSelected = selectedTheme?.title === theme.title;
                      return (
                        <button
                          key={theme.id || theme.title}
                          type="button"
                          onClick={() => {
                            setSelectedTheme(theme);
                            if (theme.recommendedType) {
                              setSermonType(theme.recommendedType);
                            }
                          }}
                          className={cn(
                            "group relative flex flex-col justify-between rounded-xl border p-4 text-left transition",
                            isSelected
                              ? "border-accent bg-accent/10 ring-2 ring-accent/30"
                              : "border-border bg-card hover:border-accent/60 hover:bg-secondary/40",
                          )}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <h5 className="font-serif text-base font-semibold text-ink group-hover:text-accent">
                                {theme.title}
                              </h5>
                              {isSelected && (
                                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                                  <Check className="h-3 w-3" />
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                              {theme.description}
                            </p>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2 text-[11px]">
                            <span className="italic text-ink/70">Enfoque: {theme.focus}</span>
                            <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-ink">
                              Tipo sugerido:{" "}
                              <span className="capitalize text-accent">
                                {theme.recommendedType}
                              </span>
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sermon Type Selector */}
                <div>
                  <h4 className="mb-3 flex items-center gap-2 font-serif text-base font-semibold text-ink">
                    <ScrollText className="h-4 w-4 text-accent" />
                    2. Elige el Tipo de Sermón:
                  </h4>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                    {SERMON_TYPES.map((type) => {
                      const isSelected = sermonType === type.id;
                      return (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => setSermonType(type.id)}
                          className={cn(
                            "flex flex-col items-start justify-between rounded-xl border p-3 text-left transition",
                            isSelected
                              ? "border-accent bg-accent text-accent-foreground shadow-sm"
                              : "border-border bg-card hover:border-accent/40 hover:bg-secondary/40",
                          )}
                        >
                          <div className="w-full">
                            <div className="flex items-center justify-between">
                              <span
                                className={cn(
                                  "font-serif text-sm font-semibold",
                                  isSelected ? "text-accent-foreground" : "text-ink",
                                )}
                              >
                                {type.label}
                              </span>
                              <span
                                className={cn(
                                  "flex h-6 w-6 items-center justify-center rounded-full",
                                  isSelected
                                    ? "bg-accent-foreground/20 text-accent-foreground"
                                    : "bg-secondary text-ink",
                                )}
                              >
                                {type.icon}
                              </span>
                            </div>
                            <span
                              className={cn(
                                "mt-0.5 block text-[10px] font-medium uppercase tracking-wider",
                                isSelected ? "text-accent-foreground/80" : "text-muted-foreground",
                              )}
                            >
                              {type.badge}
                            </span>
                            <p
                              className={cn(
                                "mt-1.5 text-[11px] leading-snug",
                                isSelected ? "text-accent-foreground/90" : "text-muted-foreground",
                              )}
                            >
                              {type.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Target Audience & Additional Options */}
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-border/70 bg-secondary/30 p-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-ink">
                      Audiencia o Tipo de Culto
                    </label>
                    <input
                      type="text"
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value)}
                      placeholder="Ej: Congregación general / Culto dominical"
                      className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink">
                      Énfasis u orientación especial (opcional)
                    </label>
                    <input
                      type="text"
                      value={customInstructions}
                      onChange={(e) => setCustomInstructions(e.target.value)}
                      placeholder="Ej: Incluir una ilustración sobre perseverancia..."
                      className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                {/* Build Sermon Action */}
                {generationError && (
                  <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {generationError}
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-border pt-4">
                  <span className="text-xs text-muted-foreground">
                    {selectedTheme
                      ? `Tema seleccionado: "${selectedTheme.title}" (${sermonType.toUpperCase()})`
                      : "Selecciona un tema para continuar"}
                  </span>
                  <button
                    onClick={handleBuildSermon}
                    disabled={isGenerating || !selectedTheme}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-md transition",
                      isGenerating || !selectedTheme
                        ? "cursor-not-allowed bg-muted text-muted-foreground"
                        : "bg-accent text-accent-foreground hover:bg-accent/90",
                    )}
                  >
                    {isGenerating ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-accent-foreground border-t-transparent" />
                        Construyendo sermón homilético…
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Construir Sermón Homilético
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: GENERATED SERMON VIEW */}
        {step === 2 && sermon && (
          <div className="space-y-6 px-6 py-6">
            {/* Top Toolbar (Copy, Save, Print) */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-secondary/40 px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Award className="h-4 w-4 text-gold" />
                <span>
                  Sermón generado desde{" "}
                  <strong className="text-ink">{sermon.scriptureReference}</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCopySermonText}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-secondary"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-green-600" />
                      <span>¡Copiado al portapapeles!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Copiar texto</span>
                    </>
                  )}
                </button>

                {onSaveToNotes && (
                  <button
                    onClick={handleSaveToNotes}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-secondary"
                  >
                    {savedToNotes ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-green-600" />
                        <span>¡Guardado en tus notas!</span>
                      </>
                    ) : (
                      <>
                        <BookMarked className="h-3.5 w-3.5 text-accent" />
                        <span>Guardar en Cuaderno Inductivo</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-secondary"
                  title="Vista de impresión o PDF"
                >
                  <Printer className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Imprimir</span>
                </button>
              </div>
            </div>

            {/* Sermon Main Document */}
            <article className="sermon-doc space-y-8 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-10">
              {/* Header Title & Scripture */}
              <div className="border-b border-border/70 pb-6 text-center">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-accent">
                  <Flame className="h-3.5 w-3.5" />
                  {sermon.typeLabel || `Sermón ${sermonType.toUpperCase()}`}
                </div>
                <h2 className="mt-3 font-serif text-2xl font-bold text-ink sm:text-4xl">
                  {sermon.title}
                </h2>
                <p className="mt-2 text-sm font-medium text-muted-foreground">
                  Texto base: <span className="text-ink">{sermon.scriptureReference}</span>
                </p>
              </div>

              {/* Homiletical Proposition & Objective */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-gold/40 bg-[color-mix(in_oklab,var(--gold)_10%,transparent)] p-5 sm:grid-cols-2">
                <div>
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold">
                    <Sparkles className="h-3.5 w-3.5" />
                    Proposición Homilética (Idea Central)
                  </h4>
                  <p className="mt-1.5 font-serif text-base leading-relaxed text-ink">
                    “{sermon.homileticalProposition}”
                  </p>
                </div>
                <div className="border-t border-gold/20 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold">
                    <Award className="h-3.5 w-3.5" />
                    Objetivo del Sermón
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink/90">
                    {sermon.sermonObjective}
                  </p>
                </div>
              </div>

              {/* Introduction */}
              <section className="space-y-3">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-ink">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-xs font-sans font-semibold text-ink">
                    I
                  </span>
                  Introducción
                </h3>
                <div className="space-y-2.5 rounded-xl border border-border/60 bg-secondary/20 p-4 text-sm leading-relaxed text-ink">
                  <p>
                    <strong className="text-accent">Gancho de atención:</strong>{" "}
                    {sermon.introduction.hook}
                  </p>
                  <p>
                    <strong className="text-ink/80">Contexto bíblico:</strong>{" "}
                    {sermon.introduction.context}
                  </p>
                  <p className="border-t border-border/50 pt-2 font-medium italic text-ink/90">
                    <strong className="not-italic text-accent">Transición:</strong>{" "}
                    {sermon.introduction.transition}
                  </p>
                </div>
              </section>

              {/* Main Points */}
              <section className="space-y-6">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-ink">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-xs font-sans font-semibold text-ink">
                    II
                  </span>
                  Cuerpo del Sermón (Desarrollo Homilético)
                </h3>

                <div className="space-y-6">
                  {sermon.mainPoints.map((pt) => (
                    <div
                      key={pt.number}
                      className="rounded-xl border border-border bg-card p-5 shadow-sm transition hover:border-accent/40"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-3">
                        <h4 className="font-serif text-lg font-bold text-ink">
                          <span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent text-sm font-sans font-bold text-accent-foreground">
                            {pt.number}
                          </span>
                          {pt.title}
                        </h4>
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-accent">
                          {pt.scriptureSupport}
                        </span>
                      </div>

                      <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Explicación Bíblica & Exégesis
                          </p>
                          <p className="mt-1">{pt.explanation}</p>
                        </div>

                        {pt.illustration && (
                          <div className="rounded-lg border-l-2 border-gold bg-[color-mix(in_oklab,var(--gold)_10%,transparent)] p-3 text-ink/90">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                              💡 Ilustración / Analogía
                            </p>
                            <p className="mt-1 italic">{pt.illustration}</p>
                          </div>
                        )}

                        {pt.application && (
                          <div className="rounded-lg border border-border/80 bg-secondary/30 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                              🙏 Aplicación Práctica
                            </p>
                            <p className="mt-1">{pt.application}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Conclusion & Call to Action */}
              <section className="space-y-3">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-ink">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-xs font-sans font-semibold text-ink">
                    III
                  </span>
                  Conclusión & Desafío Pastoral
                </h3>
                <div className="space-y-3 rounded-xl border border-border bg-secondary/30 p-5 text-sm leading-relaxed text-ink">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Recapitulación de Puntos
                    </p>
                    <p className="mt-1 font-medium">{sermon.conclusion.summary}</p>
                  </div>

                  <div className="border-t border-border/60 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-scarlet">
                      Desafío / Llamado a la Acción
                    </p>
                    <p className="mt-1 font-semibold text-ink">{sermon.conclusion.challenge}</p>
                  </div>

                  <div className="rounded-lg border border-gold/40 bg-card p-4 font-serif italic text-ink/90">
                    <p className="text-xs not-italic font-semibold uppercase tracking-wider text-gold">
                      Oración de Cierre
                    </p>
                    <p className="mt-1">“{sermon.conclusion.closingPrayer}”</p>
                  </div>
                </div>
              </section>

              {/* Oratory & Delivery Tips */}
              {sermon.oratoryTips && sermon.oratoryTips.length > 0 && (
                <section className="rounded-xl border border-border/80 bg-secondary/20 p-5">
                  <h4 className="flex items-center gap-2 font-serif text-base font-semibold text-ink">
                    <Lightbulb className="h-4 w-4 text-gold" />
                    Consejos de Oratoria Sagrada & Entrega
                  </h4>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Recomendaciones para el predicador al exponer este sermón ante la congregación:
                  </p>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink/90">
                    {sermon.oratoryTips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent/20 text-[10px] font-bold text-accent">
                          {idx + 1}
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </article>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
