import { motion } from "framer-motion";
import { CalendarPlus, Share2, BarChart3 } from "lucide-react";

const steps = [
  {
    icon: CalendarPlus,
    title: "Create Event",
    description: "Set up your award event, add categories, and add nominees in minutes.",
  },
  {
    icon: Share2,
    title: "Share Voting Codes",
    description: "Each nominee gets a unique voting code. Share via web or USSD.",
  },
  {
    icon: BarChart3,
    title: "Collect Votes & Revenue",
    description: "Votes count after payment. Track everything in your dashboard.",
  },
];

export const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-20 bg-background relative overflow-hidden">
      {/* Abstract background elements */}
      <motion.div
        className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[hsl(220,80%,60%)] opacity-[0.04] blur-[80px] pointer-events-none"
        animate={{ scale: [1, 1.2, 1], x: [0, 20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-0 -left-20 w-60 h-60 rounded-full bg-[hsl(270,70%,55%)] opacity-[0.04] blur-[60px] pointer-events-none"
        animate={{ scale: [1, 1.15, 1], y: [0, -20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            How It Works
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Get your award event up and running in three simple steps
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: index * 0.15, ease: "easeOut" }}
              className="relative"
            >
              <motion.div
                whileHover={{ y: -6, boxShadow: "0 20px 40px -12px rgba(0,0,0,0.1)" }}
                transition={{ duration: 0.3 }}
                className="bg-card border border-border rounded-2xl p-8 h-full transition-shadow duration-300"
              >
                {/* Step Number */}
                <div className="absolute -top-4 left-8 w-8 h-8 rounded-full bg-foreground flex items-center justify-center text-background font-bold text-sm">
                  {index + 1}
                </div>

                {/* Icon */}
                <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center mb-6 mt-2">
                  <step.icon className="w-7 h-7 text-foreground" />
                </div>

                {/* Content */}
                <h3 className="text-xl font-semibold text-foreground mb-3">
                  {step.title}
                </h3>
                <p className="text-muted-foreground">
                  {step.description}
                </p>
              </motion.div>

              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className="hidden md:block absolute top-1/2 -right-4 w-8 border-t-2 border-dashed border-border" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
