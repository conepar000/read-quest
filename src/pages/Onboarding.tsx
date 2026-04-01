import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft, BookOpen, Brain, Sparkles } from "lucide-react";
import bookQuestLogo from "@/assets/book-quest-logo.jpg";
import { Button } from "@/components/ui/button";
import { saveOnboarding } from "@/lib/local-profile";

const AGE_RANGES = ['Under 18', '18–24', '25–34', '35–44', '45+'];
const BOOKS_LAST_YEAR = ['0 books', '1–3 books', '4–10 books', '11–20 books', '20+ books'];
const MOTIVATIONS = [
  '📱 Escape screen addiction',
  '🧠 Sharpen my mind',
  '💪 Build discipline & focus',
  '🌍 Understand the world better',
  '😌 Relax & unwind',
  '📈 Personal growth',
];
const GENRES = [
  'Fiction', 'Philosophy', 'Science Fiction', 'Fantasy', 'Classic',
  'Horror', 'Adventure', 'Self-Help', 'History', 'Poetry',
  'Drama', 'Dystopian', 'Gothic', 'Satire',
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [ageRange, setAgeRange] = useState('');
  const [booksLastYear, setBooksLastYear] = useState('');
  const [motivation, setMotivation] = useState<string[]>([]);
  const [genres, setGenres] = useState<string[]>([]);

  const totalSteps = 5;

  const toggleItem = (list: string[], item: string, setter: (v: string[]) => void) => {
    setter(list.includes(item) ? list.filter(x => x !== item) : [...list, item]);
  };

  const canProceed = () => {
    if (step === 0) return true;
    if (step === 1) return ageRange !== '';
    if (step === 2) return booksLastYear !== '';
    if (step === 3) return motivation.length > 0;
    if (step === 4) return genres.length > 0;
    return true;
  };

  const finish = () => {
    saveOnboarding({
      ageRange,
      booksLastYear,
      motivation,
      genres,
      completedAt: new Date().toISOString(),
    });
    navigate('/');
  };

  const slideVariants = {
    enter: { opacity: 0, x: 40 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -40 },
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        {/* Progress dots */}
        <div className="flex justify-center gap-2 mb-8">
          {Array.from({ length: totalSteps }, (_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i <= step ? 'bg-primary w-8' : 'bg-secondary w-4'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="welcome"
              variants={slideVariants}
              initial="enter" animate="center" exit="exit"
              className="text-center space-y-6"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.2 }}
              >
                <img src={bookQuestLogo} alt="Book Quest" className="h-20 rounded-lg mx-auto" />
              </motion.div>
              <h1 className="text-4xl font-black tracking-tight text-foreground">
                Welcome to Book Quest
              </h1>
              <p className="text-muted-foreground text-lg leading-relaxed max-w-md mx-auto">
                Your attention is priceless. Companies spend billions trying to steal it.
                Every scroll, every notification — designed to keep you hooked.
              </p>
              <p className="text-muted-foreground leading-relaxed max-w-md mx-auto">
                Reading is the antidote. It's how you <span className="text-foreground font-semibold">reclaim your focus</span>,
                build mental clarity, and escape the infinite scroll.
              </p>
              <p className="text-sm text-primary font-medium">
                Let's personalize your experience.
              </p>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="age"
              variants={slideVariants}
              initial="enter" animate="center" exit="exit"
              className="space-y-6"
            >
              <div className="text-center">
                <h2 className="text-2xl font-bold text-foreground">How old are you?</h2>
                <p className="text-sm text-muted-foreground mt-1">This helps us calibrate recommendations</p>
              </div>
              <div className="grid gap-3">
                {AGE_RANGES.map(age => (
                  <button
                    key={age}
                    onClick={() => setAgeRange(age)}
                    className={`p-4 rounded-xl text-sm font-medium transition-all border ${
                      ageRange === age
                        ? 'border-primary bg-primary/10 text-foreground shadow-glow'
                        : 'border-border bg-card text-secondary-foreground hover:border-primary/50'
                    }`}
                  >
                    {age}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="books"
              variants={slideVariants}
              initial="enter" animate="center" exit="exit"
              className="space-y-6"
            >
              <div className="text-center">
                <BookOpen className="h-8 w-8 text-primary mx-auto mb-2" />
                <h2 className="text-2xl font-bold text-foreground">How many books did you read last year?</h2>
                <p className="text-sm text-muted-foreground mt-1">Be honest — no judgment here</p>
              </div>
              <div className="grid gap-3">
                {BOOKS_LAST_YEAR.map(b => (
                  <button
                    key={b}
                    onClick={() => setBooksLastYear(b)}
                    className={`p-4 rounded-xl text-sm font-medium transition-all border ${
                      booksLastYear === b
                        ? 'border-primary bg-primary/10 text-foreground shadow-glow'
                        : 'border-border bg-card text-secondary-foreground hover:border-primary/50'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="motivation"
              variants={slideVariants}
              initial="enter" animate="center" exit="exit"
              className="space-y-6"
            >
              <div className="text-center">
                <Brain className="h-8 w-8 text-primary mx-auto mb-2" />
                <h2 className="text-2xl font-bold text-foreground">Why do you want to read more?</h2>
                <p className="text-sm text-muted-foreground mt-1">Select all that apply</p>
              </div>
              <div className="grid gap-3">
                {MOTIVATIONS.map(m => (
                  <button
                    key={m}
                    onClick={() => toggleItem(motivation, m, setMotivation)}
                    className={`p-4 rounded-xl text-sm font-medium transition-all border text-left ${
                      motivation.includes(m)
                        ? 'border-primary bg-primary/10 text-foreground shadow-glow'
                        : 'border-border bg-card text-secondary-foreground hover:border-primary/50'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="genres"
              variants={slideVariants}
              initial="enter" animate="center" exit="exit"
              className="space-y-6"
            >
              <div className="text-center">
                <Sparkles className="h-8 w-8 text-primary mx-auto mb-2" />
                <h2 className="text-2xl font-bold text-foreground">What genres interest you?</h2>
                <p className="text-sm text-muted-foreground mt-1">Pick at least one</p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                {GENRES.map(g => (
                  <button
                    key={g}
                    onClick={() => toggleItem(genres, g, setGenres)}
                    className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      genres.includes(g)
                        ? 'bg-primary text-primary-foreground shadow-glow'
                        : 'bg-card text-secondary-foreground border border-border hover:border-primary/50'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8">
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep(s => s - 1)} className="gap-1">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          ) : <div />}

          {step < totalSteps - 1 ? (
            <Button
              onClick={() => setStep(s => s + 1)}
              disabled={!canProceed()}
              className="gap-2 rounded-xl shadow-glow"
              size="lg"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={finish}
              disabled={!canProceed()}
              className="gap-2 rounded-xl shadow-glow"
              size="lg"
            >
              Start Reading <Sparkles className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
