import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Brain, Activity, ShieldCheck, ArrowRight, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Navbar */}
      <nav className="container mx-auto px-6 py-6 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-primary-foreground">
            <Brain className="w-6 h-6" />
          </div>
          <span className="text-2xl font-bold tracking-tight">MS-DIAG AI</span>
        </div>
        <div className="hidden md:flex items-center gap-8">
          <a href="#features" className="text-sm font-medium hover:text-primary transition-colors">Features</a>
          <a href="#technology" className="text-sm font-medium hover:text-primary transition-colors">Technology</a>
          <a href="#about" className="text-sm font-medium hover:text-primary transition-colors">About</a>
        </div>
        <Link href="/login">
          <Button size="lg" className="rounded-full px-8">
            Login Portal
          </Button>
        </Link>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 overflow-hidden">
        <div className="absolute inset-0 bg-[url('/images/hero-medical.jpg')] bg-cover bg-center opacity-10 dark:opacity-20 pointer-events-none" />
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-primary/10 to-transparent pointer-events-none" />
        
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6 border border-primary/20">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                </span>
                New Generation AI Model v2.0 Live
              </div>
              <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-tight mb-6">
                Precision Diagnosis for <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
                  Multiple Sclerosis
                </span>
              </h1>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl leading-relaxed">
                Empowering neurologists with state-of-the-art Deep Learning algorithms (U-Net & CNN) 
                to detect, segment, and analyze MS lesions with 98.2% accuracy.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/login">
                  <Button size="lg" className="h-14 px-8 text-lg rounded-full shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all">
                    Start Diagnosis <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Button variant="outline" size="lg" className="h-14 px-8 text-lg rounded-full border-2">
                  View Demo <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold mb-4">Advanced Clinical Features</h2>
            <p className="text-muted-foreground">
              Designed by medical professionals for medical professionals. 
              Our system integrates seamlessly into your clinical workflow.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Brain,
                title: "Lesion Segmentation",
                desc: "Pixel-perfect segmentation of MS lesions using U-Net architecture on T1, T2, and FLAIR scans."
              },
              {
                icon: Activity,
                title: "Volumetric Analysis",
                desc: "Automated calculation of lesion volume and count to track disease progression over time."
              },
              {
                icon: ShieldCheck,
                title: "Automated Reporting",
                desc: "Generate comprehensive PDF reports with key images and statistics in seconds."
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="bg-card p-8 rounded-3xl border border-border shadow-sm hover:shadow-md transition-all group"
              >
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-6 group-hover:scale-110 transition-transform">
                  <feature.icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {feature.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background border-t border-border py-12">
        <div className="container mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">
              <Brain className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold">MS-DIAG AI</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2026 MS-DIAG AI AI. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
