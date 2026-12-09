import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Card } from "@/components/ui/card";
import {
  Camera,
  Loader2,
  ScanLine,
  X,
  Check,
  Ruler,
  Focus,
  Sun,
  MoveHorizontal,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import GuestSignIn from "@/components/GuestSignIn";

type LookupResult = {
  meta: {
    isbn: string;
    title: string;
    author: string;
    synopsis: string;
    cover_url: string | null;
    page_count: number | null;
    genre: string;
  };
  ai: {
    difficulty_score: number;
    lexical_density: number;
    syntactic_complexity: number;
    abstractness: number;
    reasoning: string;
  };
};

export default function ScanPage() {
  const { user, isGuest } = useAuth();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);

  const [scanning, setScanning] = useState(false);
  const [manualIsbn, setManualIsbn] = useState("");
  const [looking, setLooking] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [difficulty, setDifficulty] = useState(5);
  const [saving, setSaving] = useState(false);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      controlsRef.current?.stop();
    };
  }, []);

  const startScan = async () => {
    setScanning(true);
    try {
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
      ]);
      // TRY_HARDER lets ZXing scan harder for small / distant / blurry barcodes
      hints.set(DecodeHintType.TRY_HARDER, true);

      const reader = new BrowserMultiFormatReader(hints, {
        delayBetweenScanAttempts: 80,
      });

      // Request the rear camera at the highest reasonable resolution with
      // continuous autofocus. This is what makes scanning from further away
      // actually work.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          // @ts-expect-error - non-standard but widely supported
          focusMode: "continuous",
        },
      });

      const video = videoRef.current!;
      video.srcObject = stream;
      video.setAttribute("playsinline", "true");
      await video.play();

      // Try to lock continuous autofocus + macro-friendly settings if supported
      try {
        const track = stream.getVideoTracks()[0];
        const caps: any = track.getCapabilities?.() ?? {};
        const advanced: any[] = [];
        if (caps.focusMode?.includes?.("continuous")) {
          advanced.push({ focusMode: "continuous" });
        }
        if (advanced.length) {
          await track.applyConstraints({ advanced });
        }
      } catch (err) {
        console.warn("Could not apply advanced camera constraints", err);
      }

      const controls = await reader.decodeFromVideoElement(
        video,
        (res, _err, ctrl) => {
          if (res) {
            const code = res.getText();
            ctrl.stop();
            stream.getTracks().forEach((t) => t.stop());
            controlsRef.current = null;
            setScanning(false);
            handleLookup(code);
          }
        },
      );

      controlsRef.current = {
        stop: () => {
          controls.stop();
          stream.getTracks().forEach((t) => t.stop());
        },
      };
    } catch (e: any) {
      console.error("Camera error", e);
      toast({
        title: "Camera unavailable",
        description: e?.message || "Allow camera access or enter ISBN manually.",
        variant: "destructive",
      });
      setScanning(false);
    }
  };

  const stopScan = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setScanning(false);
  };

  const handleLookup = async (isbn: string) => {
    setLooking(true);
    setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("lookup-book", {
        body: { isbn },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResult(data as LookupResult);
      setDifficulty(Number(data.ai.difficulty_score) || 5);
    } catch (e: any) {
      console.error(e);
      toast({
        title: "Lookup failed",
        description: e?.message || "Could not find that book.",
        variant: "destructive",
      });
    } finally {
      setLooking(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualIsbn.replace(/[^0-9Xx]/g, "");
    if (cleaned.length !== 10 && cleaned.length !== 13) {
      toast({
        title: "Invalid ISBN",
        description: "ISBN must be 10 or 13 digits.",
        variant: "destructive",
      });
      return;
    }
    handleLookup(cleaned);
  };

  const handleSave = async (alsoQueue: boolean) => {
    if (!result || !user) return;
    setSaving(true);
    try {
      const { meta, ai } = result;
      const { data: book, error } = await supabase
        .from("books")
        .insert({
          title: meta.title,
          author: meta.author,
          synopsis: meta.synopsis || null,
          cover_url: meta.cover_url,
          genre: meta.genre || "General",
          page_count: meta.page_count,
          difficulty_score: difficulty,
          lexical_density: ai.lexical_density,
          syntactic_complexity: ai.syntactic_complexity,
          abstractness: ai.abstractness,
          added_by: user.id,
        })
        .select()
        .single();
      if (error) throw error;

      if (alsoQueue && book) {
        await supabase.from("reading_queue").insert({
          user_id: user.id,
          book_id: book.id,
        });
      }

      toast({
        title: "Book added",
        description: `${meta.title} is now in your catalog.`,
      });
      navigate(`/book/${book.id}`);
    } catch (e: any) {
      console.error(e);
      toast({
        title: "Save failed",
        description: e?.message || "Could not save book.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // ------- Render -------
  if (isGuest) return <GuestSignIn feature="Scan and add books" />;

  if (result) {
    const { meta, ai } = result;
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Confirm book</h1>

        <Card className="p-4 sm:p-6 space-y-4">
          <div className="flex gap-4">
            {meta.cover_url ? (
              <img
                src={meta.cover_url}
                alt={meta.title}
                className="h-32 w-24 object-cover rounded shadow"
              />
            ) : (
              <div className="h-32 w-24 rounded bg-muted flex items-center justify-center text-xs text-muted-foreground">
                No cover
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-lg leading-tight">{meta.title}</h2>
              <p className="text-sm text-muted-foreground">{meta.author}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {meta.genre} • {meta.page_count ?? "?"} pages
              </p>
              <p className="text-xs text-muted-foreground mt-1">ISBN {meta.isbn}</p>
            </div>
          </div>

          {meta.synopsis && (
            <p className="text-sm text-muted-foreground line-clamp-4">
              {meta.synopsis}
            </p>
          )}

          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <Label>AI-suggested difficulty</Label>
              <span className="text-2xl font-bold text-primary">
                {difficulty.toFixed(1)}
              </span>
            </div>
            <Slider
              value={[difficulty]}
              min={1}
              max={10}
              step={0.1}
              onValueChange={(v) => setDifficulty(v[0])}
            />
            <p className="text-xs text-muted-foreground italic">
              {ai.reasoning}
            </p>
          </div>
        </Card>

        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setResult(null);
              setManualIsbn("");
            }}
            disabled={saving}
            className="flex-1"
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button
            onClick={() => handleSave(false)}
            disabled={saving}
            variant="secondary"
            className="flex-1"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add to catalog"}
          </Button>
          <Button
            onClick={() => handleSave(true)}
            disabled={saving}
            className="flex-1"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Check className="h-4 w-4 mr-2" />
                Add & queue
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ScanLine className="h-6 w-6 text-primary" />
          Scan a book
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Point your camera at a book's barcode (ISBN) to add it to your catalog.
        </p>
      </div>

      <Card className="p-4 space-y-3">
        <div className="relative aspect-[4/3] bg-black rounded-lg overflow-hidden flex items-center justify-center">
          <video
            ref={videoRef}
            className={`w-full h-full object-cover ${scanning ? "" : "hidden"}`}
            playsInline
            muted
          />
          {!scanning && !looking && (
            <div className="text-muted-foreground text-sm flex flex-col items-center gap-2">
              <Camera className="h-10 w-10" />
              <span>Camera off</span>
            </div>
          )}
          {looking && (
            <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white gap-2 z-20">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="text-sm">Looking up book…</span>
            </div>
          )}

          {/* Scanner guide overlay */}
          {scanning && (
            <>
              {/* Corner brackets */}
              <div className="absolute inset-0 z-10 pointer-events-none">
                <div className="absolute left-4 top-4 w-8 h-8 border-l-2 border-t-2 border-primary rounded-tl" />
                <div className="absolute right-4 top-4 w-8 h-8 border-r-2 border-t-2 border-primary rounded-tr" />
                <div className="absolute left-4 bottom-4 w-8 h-8 border-l-2 border-b-2 border-primary rounded-bl" />
                <div className="absolute right-4 bottom-4 w-8 h-8 border-r-2 border-b-2 border-primary rounded-br" />
              </div>

              {/* Laser line */}
              <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-0.5 bg-primary shadow-[0_0_20px_hsl(var(--primary))] animate-pulse z-10" />

              {/* Guide card */}
              <div className="absolute bottom-3 left-3 right-3 z-20">
                <div className="bg-black/70 backdrop-blur-sm rounded-lg p-3 text-white text-xs space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-primary">
                    <ScanLine className="h-4 w-4" />
                    Positioning tips
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                    <div className="flex items-start gap-1.5">
                      <Ruler className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary/80" />
                      <span>Hold 4–8 in (10–20 cm) away</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <MoveHorizontal className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary/80" />
                      <span>Keep barcode flat & parallel</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Focus className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary/80" />
                      <span>Wait for auto-focus lock</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Sun className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary/80" />
                      <span>Avoid glare & heavy shadows</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {scanning ? (
          <Button onClick={stopScan} variant="destructive" className="w-full">
            Stop scanning
          </Button>
        ) : (
          <Button onClick={startScan} disabled={looking} className="w-full">
            <Camera className="h-4 w-4 mr-2" />
            Start camera scan
          </Button>
        )}
      </Card>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">or</span>
        </div>
      </div>

      <form onSubmit={handleManualSubmit} className="space-y-2">
        <Label htmlFor="isbn">Enter ISBN manually</Label>
        <div className="flex gap-2">
          <Input
            id="isbn"
            inputMode="numeric"
            placeholder="9780140449334"
            value={manualIsbn}
            onChange={(e) => setManualIsbn(e.target.value)}
            disabled={looking}
          />
          <Button type="submit" disabled={looking || !manualIsbn}>
            {looking ? <Loader2 className="h-4 w-4 animate-spin" /> : "Look up"}
          </Button>
        </div>
      </form>
    </div>
  );
}
