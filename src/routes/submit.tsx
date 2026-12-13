import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BrainCircuit, Camera, Gauge, ListChecks, LoaderCircle, LocateFixed, Mic, Phone, Sparkles, Square, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader, Panel } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { submitEmergency } from "@/lib/reports.functions";

export const Route = createFileRoute("/submit")({
  head: () => ({
    meta: [
      { title: "Submit Emergency — LifeLink AI" },
      { name: "description", content: "Report an emergency by text, photo or voice in English or Hindi and get instant AI guidance on what to do next." },
      { property: "og:title", content: "Submit Emergency — LifeLink AI" },
      { property: "og:description", content: "Report an emergency by text, photo or voice in English or Hindi and get instant AI guidance on what to do next." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SubmitPage,
});

const EXAMPLES = [
  { label: "Road accident", text: "A car and an auto-rickshaw collided at the main crossing. Three people are hurt, one is trapped inside the auto and cannot move his leg.", location: "MG Road crossing, Bengaluru" },
  { label: "बाढ़", text: "नदी का पानी गाँव में घुस गया है। करीब 50 लोग स्कूल की छत पर हैं, दो बुज़ुर्ग बीमार हैं और खाने-पीने का सामान नहीं है।", location: "दरभंगा, बिहार" },
  { label: "Medical", text: "My mother suddenly cannot speak properly, her face is drooping on one side and her right arm is weak. It started 15 minutes ago.", location: "Sector 21, Noida" },
  { label: "Missing person", text: "My grandfather, 78, has dementia and left home this morning at 6 am. He is wearing a white kurta and has not returned.", location: "Anna Nagar, Chennai" },
];

// The Web Speech API is not in TypeScript's DOM types.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

async function fileToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

function SubmitPage() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const submit = useServerFn(submitEmergency);

  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [usedVoice, setUsedVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const recognitionRef = useRef<Recognition | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setVoiceSupported(getRecognitionCtor() !== undefined);
    return () => recognitionRef.current?.stop();
  }, []);

  const mutation = useMutation({
    mutationFn: submit,
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(t(result.reason === "credits" ? "errCredits" : result.reason === "busy" ? "errBusy" : "errFailed"));
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      await navigate({ to: "/analysis", search: { id: result.id } });
    },
    onError: () => toast.error(t("errFailed")),
  });

  function toggleVoice() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      toast.error(t("voiceUnsupported"));
      return;
    }
    const recognition = new Ctor();
    recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let spoken = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        spoken += event.results[i]?.[0]?.transcript ?? "";
      }
      if (spoken.trim()) {
        setUsedVoice(true);
        setDescription((prev) => (prev ? `${prev.trimEnd()} ${spoken.trim()}` : spoken.trim()));
      }
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    try {
      setImage(await fileToDataUrl(file));
    } catch {
      toast.error(t("photoFailed"));
    }
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) {
      toast.error(t("locationFailed"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation(`${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`),
      () => toast.error(t("locationFailed")),
    );
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const text = description.trim();
    if (text.length < 5 && !image) {
      toast.error(t("needInput"));
      return;
    }
    recognitionRef.current?.stop();
    mutation.mutate({
      data: {
        description: text,
        location: location.trim(),
        inputType: usedVoice ? "voice" : image && text.length < 5 ? "image" : "text",
        language: lang,
        ...(image ? { imageDataUrl: image } : {}),
      },
    });
  }

  const busy = mutation.isPending;
  const helps = [
    { icon: BrainCircuit, text: t("help1") },
    { icon: Gauge, text: t("help2") },
    { icon: ListChecks, text: t("help3") },
  ];

  return (
    <>
      <PageHeader title={t("submitTitle")} subtitle={t("submitSub")} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <form onSubmit={onSubmit} className="grid gap-5">
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="description" className="text-base font-semibold">
                  {t("fieldDescription")}
                </Label>
                {voiceSupported && (
                  <Button type="button" variant={listening ? "destructive" : "outline"} size="sm" onClick={toggleVoice} disabled={busy}>
                    {listening ? <Square /> : <Mic />}
                    {listening ? t("stopListening") : t("speak")}
                  </Button>
                )}
              </div>
              <Textarea
                id="description"
                rows={7}
                maxLength={4000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t("descPlaceholder")}
                disabled={busy}
                className="text-base"
              />
              <p className="min-h-5 text-sm text-teal-foreground" aria-live="polite">
                {listening ? t("listening") : voiceSupported ? "" : t("voiceUnsupported")}
              </p>
            </div>

            <div className="grid gap-2">
              <p className="text-sm font-medium text-muted-foreground">{t("examples")}</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setDescription(ex.text);
                      setLocation(ex.location);
                      setUsedVoice(false);
                    }}
                    className="rounded-full border bg-background px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="location">{t("fieldLocation")}</Label>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <Input id="location" maxLength={200} value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t("locPlaceholder")} disabled={busy} />
                <Button type="button" variant="outline" onClick={useMyLocation} disabled={busy}>
                  <LocateFixed />
                  <span className="hidden sm:inline">{t("useMyLocation")}</span>
                </Button>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="photo">{t("fieldPhoto")}</Label>
              <input
                ref={fileRef}
                id="photo"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  void onFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {image ? (
                <div className="relative w-fit">
                  <img src={image} alt="" className="max-h-56 rounded-lg border object-contain" />
                  <Button type="button" size="icon" variant="secondary" aria-label={t("removePhoto")} onClick={() => setImage(null)} disabled={busy} className="absolute right-2 top-2 size-8">
                    <X />
                  </Button>
                </div>
              ) : (
                <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={busy} className="h-20 w-full border-dashed">
                  <Camera />
                  {t("addPhoto")}
                </Button>
              )}
            </div>

            <Button type="submit" size="lg" disabled={busy} className="h-12 text-base">
              {busy ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
              {busy ? t("analyzing") : t("analyze")}
            </Button>
          </form>
        </Panel>

        <div className="grid content-start gap-4">
          <a href="tel:112" className="flex items-center gap-3 rounded-xl border border-critical/30 bg-critical/8 p-4 text-sm font-semibold text-critical">
            <Phone className="size-5 shrink-0" />
            {t("call112")}
          </a>
          <Panel title={t("howItHelps")}>
            <ul className="space-y-3">
              {helps.map((h) => (
                <li key={h.text} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 text-sm text-foreground">
                  <span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground">
                    <h.icon className="size-4.5" />
                  </span>
                  {h.text}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{t("disclaimer")}</p>
          </Panel>
        </div>
      </div>
    </>
  );
}
