import { motion } from "framer-motion";
import { Shield, Globe, LineChart, Wallet, Eye, MessageSquare } from "lucide-react";

const features = [
  {
    icon: Shield,
    title: "Secure Payment-Based Voting",
    description: "Every vote is verified through secure payment processing.",
  },
  {
    icon: Globe,
    title: "Web & USSD Voting",
    description: "Reach audiences through both web interface and USSD codes.",
  },
  {
    icon: LineChart,
    title: "Real-Time Analytics",
    description: "Track votes, revenue, and performance with live dashboards.",
  },
  {
    icon: Wallet,
    title: "Automated Revenue Split",
    description: "Automatic distribution of funds to organizers and platform.",
  },
  {
    icon: Eye,
    title: "Transparent Fees",
    description: "Clear pricing with no hidden charges. You see what you pay.",
  },
  {
    icon: MessageSquare,
    title: "SMS Notifications",
    description: "Keep voters and organizers informed with real-time SMS updates.",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 40, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: "easeOut" as const },
  },
};

export const FeaturesSection = () => {
  return (
    <section className="py-20 bg-muted/30 relative overflow-hidden">
      {/* Abstract shapes */}
      <motion.div
        className="absolute top-10 right-[10%] w-48 h-48 rounded-full bg-[hsl(40,90%,55%)] opacity-[0.05] blur-[60px] pointer-events-none"
        animate={{ y: [0, -30, 0], scale: [1, 1.2, 1] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-10 left-[5%] w-72 h-72 rounded-full bg-[hsl(220,80%,60%)] opacity-[0.04] blur-[80px] pointer-events-none"
        animate={{ x: [0, 30, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* Small floating dots */}
      <motion.div
        className="absolute top-1/3 left-[15%] w-3 h-3 rounded-full bg-[hsl(270,70%,55%)] opacity-20 pointer-events-none"
        animate={{ y: [0, -20, 0], x: [0, 10, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-2/3 right-[20%] w-2 h-2 rounded-full bg-[hsl(40,90%,55%)] opacity-30 pointer-events-none"
        animate={{ y: [0, 15, 0], x: [0, -8, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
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
            Powerful Features
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Everything you need to run successful award events
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {features.map((feature) => (
            <motion.div
              key={feature.title}
              variants={itemVariants}
              whileHover={{ y: -6, boxShadow: "0 20px 40px -12px rgba(0,0,0,0.08)" }}
              className="bg-card border border-border rounded-xl p-6 hover:border-foreground/20 transition-colors duration-300 group"
            >
              <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center mb-4 group-hover:bg-foreground group-hover:text-background transition-colors">
                <feature.icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};
