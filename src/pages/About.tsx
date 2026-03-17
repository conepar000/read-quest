import { motion } from "framer-motion";
import { Brain, Eye, Moon, BookOpen, Zap, Shield, Sparkles } from "lucide-react";

const sections = [
  {
    icon: Eye,
    title: "Your Attention Is Priceless",
    body: "Companies spend billions engineering apps designed to steal your focus. Every notification, every infinite scroll — it's all designed to keep you hooked. Your attention is the most valuable asset you own, and it's under constant attack.",
  },
  {
    icon: Brain,
    title: "The Brain Rot Epidemic",
    body: "Excessive screen time and doomscrolling lead to decreased focus, shortened attention spans, and a constant need for stimulation. You've probably noticed it — the inability to sit with your own thoughts, the restlessness, the need to always be consuming something. This is what the modern attention economy does to your brain.",
  },
  {
    icon: BookOpen,
    title: "Reading Is The Antidote",
    body: "A physical book offers a healthy escape from the infinite scroll. It forces your brain to slow down, focus on one thing, and engage deeply. Reading builds the neural pathways that social media destroys. It's not just entertainment — it's a long-term investment in your mental clarity.",
  },
  {
    icon: Shield,
    title: "Build Focus Like a Muscle",
    body: "Approach reading as training for your attention. Start with whatever genuinely interests you — whether that's Harry Potter, self-help, or philosophy. The goal isn't to impress anyone. It's to rebuild your ability to concentrate and think deeply.",
  },
  {
    icon: Sparkles,
    title: "Develop Your Perspective",
    body: "Reading classics helps develop personality and perspective. It lets you zoom out and realize that your problems, anxieties, and questions have been shared by people throughout all of human history. You're not alone — and the answers are in these pages.",
  },
  {
    icon: Moon,
    title: "Better Sleep, Better Life",
    body: "Reading before bed instead of scrolling your phone dramatically improves sleep quality. Reducing blue light exposure before sleep leads to better rest, higher energy during the day, and improved cognitive function. Swap the screen for a book — your body will thank you.",
  },
  {
    icon: Zap,
    title: "Become Smarter, More Confident",
    body: "Learning new things and expanding your vocabulary doesn't just make you more knowledgeable — it makes you feel smarter and more confident in conversations, at work, and in life. Every book you finish is a permanent upgrade to your mind.",
  },
];

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-12 pb-12">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-4"
      >
        <h1 className="text-4xl font-black tracking-tight text-foreground">
          Why Reading Matters
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
          In a world designed to distract you, reading is the most powerful act of rebellion.
        </p>
      </motion.div>

      <div className="space-y-6">
        {sections.map((section, i) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="rounded-2xl bg-card p-6 shadow-depth"
          >
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-primary/10 p-3 shrink-0">
                <section.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground mb-2">{section.title}</h2>
                <p className="text-muted-foreground leading-relaxed">{section.body}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="rounded-2xl bg-primary/5 border border-primary/20 p-8 text-center space-y-3"
      >
        <p className="text-2xl font-black text-foreground">Stop Scrolling. Start Ascending.</p>
        <p className="text-muted-foreground">
          Find books that genuinely interest you. Enjoy the process of learning.
          Don't be terrified of boredom — embrace it. That's where growth begins.
        </p>
      </motion.div>
    </div>
  );
}
