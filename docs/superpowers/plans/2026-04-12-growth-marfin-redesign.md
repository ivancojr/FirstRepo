# Growth Marfin Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Nike-inspired landing page for growth.marfin.co using React + Vite + Tailwind with Brut Grotesque typography and high-contrast black/off-white aesthetic.

**Architecture:** Single-page React app with 8 section components composed into App.tsx. Shared UI primitives (SectionWrapper, FadeIn, Button, Placeholder) handle layout, animation, and visual consistency. All copy lives in constants.ts.

**Tech Stack:** React 19, Vite, Tailwind CSS v4, Framer Motion, TypeScript

**Spec:** `docs/superpowers/specs/2026-04-12-growth-marfin-redesign.md`

---

## File Map

| File | Responsibility |
|------|---------------|
| `growth-marfin/src/lib/constants.ts` | All page copy, WhatsApp links, section config |
| `growth-marfin/src/index.css` | @font-face declarations, Tailwind imports, base resets |
| `growth-marfin/tailwind.config.ts` | Custom colors, fonts, breakpoints |
| `growth-marfin/src/components/ui/SectionWrapper.tsx` | Full-height section with bg color + padding |
| `growth-marfin/src/components/ui/FadeIn.tsx` | Framer Motion viewport-triggered animation |
| `growth-marfin/src/components/ui/Button.tsx` | CTA button (dark/light variants) |
| `growth-marfin/src/components/ui/Placeholder.tsx` | Gray placeholder image block |
| `growth-marfin/src/components/Navbar.tsx` | Fixed top nav with logo |
| `growth-marfin/src/components/Hero.tsx` | Hero section |
| `growth-marfin/src/components/Problema.tsx` | Problem section |
| `growth-marfin/src/components/Solucao.tsx` | Solution section |
| `growth-marfin/src/components/Diferenciais.tsx` | Differentials 3-col grid |
| `growth-marfin/src/components/Beneficios.tsx` | Benefits section |
| `growth-marfin/src/components/Preco.tsx` | Pricing section |
| `growth-marfin/src/components/Processo.tsx` | Process steps section |
| `growth-marfin/src/components/Footer.tsx` | Footer with tagline |
| `growth-marfin/src/App.tsx` | Root: composes all sections |
| `growth-marfin/src/main.tsx` | React entry point |

---

### Task 1: Scaffold project and configure tooling

**Files:**
- Create: `growth-marfin/package.json`
- Create: `growth-marfin/vite.config.ts`
- Create: `growth-marfin/tailwind.config.ts`
- Create: `growth-marfin/postcss.config.js`
- Create: `growth-marfin/index.html`
- Create: `growth-marfin/src/main.tsx`
- Create: `growth-marfin/src/App.tsx`
- Create: `growth-marfin/src/index.css`
- Create: `growth-marfin/public/fonts/` (copy font files)

- [ ] **Step 1: Create project with Vite**

```bash
cd /Users/Ivan
npm create vite@latest growth-marfin -- --template react-ts
```

- [ ] **Step 2: Install dependencies**

```bash
cd /Users/Ivan/growth-marfin
npm install framer-motion
npm install -D tailwindcss @tailwindcss/vite
```

- [ ] **Step 3: Copy font files**

```bash
mkdir -p /Users/Ivan/growth-marfin/public/fonts
cp /Users/Ivan/Downloads/BureauBrut-TESTVersions/BrutGrotesque/BrutGrotesqueTEST-Black.otf /Users/Ivan/growth-marfin/public/fonts/BrutGrotesque-Black.otf
cp /Users/Ivan/Downloads/BureauBrut-TESTVersions/BrutGrotesque/BrutGrotesqueTEST-Bold.otf /Users/Ivan/growth-marfin/public/fonts/BrutGrotesque-Bold.otf
cp /Users/Ivan/Downloads/BureauBrut-TESTVersions/BrutGrotesque/BrutGrotesqueTEST-Book.otf /Users/Ivan/growth-marfin/public/fonts/BrutGrotesque-Book.otf
cp /Users/Ivan/Downloads/BureauBrut-TESTVersions/BrutGrotesque/BrutGrotesqueTEST-Regular.otf /Users/Ivan/growth-marfin/public/fonts/BrutGrotesque-Regular.otf
```

- [ ] **Step 4: Configure Vite with Tailwind**

Write `growth-marfin/vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

- [ ] **Step 5: Configure Tailwind**

Write `growth-marfin/tailwind.config.ts`:

```ts
import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        black: "#000000",
        white: "#FFFFFF",
        offwhite: "#F5F0EB",
      },
      fontFamily: {
        "brut-black": ['"Brut Grotesque Black"', "sans-serif"],
        "brut-bold": ['"Brut Grotesque Bold"', "sans-serif"],
        "brut-book": ['"Brut Grotesque Book"', "sans-serif"],
        "brut-regular": ['"Brut Grotesque Regular"', "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
```

- [ ] **Step 6: Write index.css with @font-face and Tailwind**

Write `growth-marfin/src/index.css`:

```css
@import "tailwindcss";

@font-face {
  font-family: "Brut Grotesque Black";
  src: url("/fonts/BrutGrotesque-Black.otf") format("opentype");
  font-weight: 900;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Brut Grotesque Bold";
  src: url("/fonts/BrutGrotesque-Bold.otf") format("opentype");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Brut Grotesque Book";
  src: url("/fonts/BrutGrotesque-Book.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Brut Grotesque Regular";
  src: url("/fonts/BrutGrotesque-Regular.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@theme {
  --color-black: #000000;
  --color-white: #FFFFFF;
  --color-offwhite: #F5F0EB;

  --font-brut-black: "Brut Grotesque Black", sans-serif;
  --font-brut-bold: "Brut Grotesque Bold", sans-serif;
  --font-brut-book: "Brut Grotesque Book", sans-serif;
  --font-brut-regular: "Brut Grotesque Regular", sans-serif;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  font-family: var(--font-brut-book);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

- [ ] **Step 7: Write minimal App.tsx and main.tsx**

Write `growth-marfin/src/App.tsx`:

```tsx
export default function App() {
  return (
    <div className="bg-black text-white">
      <h1 className="font-brut-black text-[8vw] uppercase leading-none tracking-[-0.04em] p-16">
        GROWTH AS A SERVICE
      </h1>
    </div>
  );
}
```

Write `growth-marfin/src/main.tsx`:

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 8: Update index.html**

Write `growth-marfin/index.html`:

```html
<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Growth as a Service — Marfin</title>
    <meta name="description" content="Uma assinatura de Growth. Uma metodologia vencedora. Feito para scale-ups." />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 9: Start dev server and verify font renders**

```bash
cd /Users/Ivan/growth-marfin && npm run dev
```

Expected: Page loads with "GROWTH AS A SERVICE" in Brut Grotesque Black, white text on black background.

- [ ] **Step 10: Clean up Vite boilerplate**

Delete `growth-marfin/src/App.css`, `growth-marfin/src/assets/`, and any other Vite starter files not needed.

- [ ] **Step 11: Commit**

```bash
cd /Users/Ivan/growth-marfin
git init && git add -A && git commit -m "feat: scaffold project with Vite + Tailwind + Brut Grotesque fonts"
```

---

### Task 2: Build UI primitives (constants, SectionWrapper, FadeIn, Button, Placeholder)

**Files:**
- Create: `growth-marfin/src/lib/constants.ts`
- Create: `growth-marfin/src/components/ui/SectionWrapper.tsx`
- Create: `growth-marfin/src/components/ui/FadeIn.tsx`
- Create: `growth-marfin/src/components/ui/Button.tsx`
- Create: `growth-marfin/src/components/ui/Placeholder.tsx`

- [ ] **Step 1: Write constants.ts**

```ts
export const WHATSAPP_LINK = "https://wa.me/5511999999999"; // Replace with actual number

export const HERO = {
  title: "Growth as a Service para sua marca ir além.",
  subtitle:
    "Uma assinatura de Growth. Uma metodologia vencedora. Feito para scale-ups.",
  cta: "Quero ver o preço",
};

export const PROBLEMA = {
  title: "Você sabe o que fazer para se tornar uma scale-up?",
  body: [
    "A aquisição e retenção de clientes nunca foram tão complexas.",
    "Escalar um produto e atravessar o abismo dos early-adopters é o maior desafio de uma empresa em crescimento.",
    "E nós resolvemos isso.",
  ],
};

export const SOLUCAO = {
  title: "Apresentamos o Growth as a Service",
  subtitle: "É um time de Growth, mas por assinatura!",
};

export const DIFERENCIAIS = {
  title: "O que nos torna diferentes",
  items: [
    {
      title: "Estratégia Personalizada",
      body: "Cada empresa é única. Não tentamos aplicar a mesma cartilha — criamos uma estratégia única de growth, com execução inclusa. Um squad com profissionais de marketing, análise de dados e SEO.",
    },
    {
      title: "Squad Dedicado",
      body: "Um time completo de growth dedicado ao seu negócio. Profissionais sêniores que entendem seu mercado e trabalham como extensão do seu time.",
    },
    {
      title: "Resultados Mensuráveis",
      body: "Transparência e prestação de contas. KPIs claros e relatórios mensais detalhados. Você não fica apenas 'sentindo' o crescimento — você vê os números.",
    },
  ],
};

export const BENEFICIOS = {
  title: "Liberte-se do peso de criar uma squad de growth",
  items: [
    "Growth full-service",
    "Mensalidade fixa",
    "Sem contratos",
    "Sem dor de cabeça",
  ],
};

export const PRECO = {
  value: "R$ 15K",
  period: "por mês",
  description: "Tudo incluso. Tudo gerenciado por um Growth Expert.",
  features: [
    "Squad de growth dedicado",
    "Estratégia personalizada",
    "Resultados mensuráveis",
    "Sem contratos",
    "Pause quando quiser",
    "Talentos sêniores",
    "Tudo de growth incluso",
  ],
  cta1: "Fale com o Expert",
  cta2: "Agende uma conversa",
};

export const PROCESSO = {
  steps: [
    { number: "01", title: "Consultoria", body: "Entendemos seu negócio, metas e desafios." },
    { number: "02", title: "Implementação", body: "Criamos e executamos a estratégia de growth." },
    { number: "03", title: "Análise", body: "Medimos resultados e fazemos ajustes contínuos." },
    { number: "04", title: "Retenção", body: "Foco em reter e expandir sua base de clientes." },
  ],
};

export const FOOTER = {
  tagline: "Go beyond. Fearless.",
  sub: "Full-service Growth Subscription",
  copyright: "Todos os direitos reservados. Marfin®",
};
```

- [ ] **Step 2: Write SectionWrapper.tsx**

```tsx
import { type ReactNode } from "react";

type SectionWrapperProps = {
  bg: "black" | "offwhite";
  id?: string;
  className?: string;
  children: ReactNode;
};

export default function SectionWrapper({ bg, id, className = "", children }: SectionWrapperProps) {
  const bgClass = bg === "black" ? "bg-black text-white" : "bg-offwhite text-black";
  return (
    <section
      id={id}
      className={`min-h-screen flex flex-col justify-center px-[5%] md:px-[8%] py-20 md:py-28 ${bgClass} ${className}`}
    >
      {children}
    </section>
  );
}
```

- [ ] **Step 3: Write FadeIn.tsx**

```tsx
import { motion } from "framer-motion";
import { type ReactNode } from "react";

type FadeInProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

export default function FadeIn({ children, className = "", delay = 0 }: FadeInProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, ease: "easeOut", delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
```

- [ ] **Step 4: Write Button.tsx**

```tsx
type ButtonProps = {
  variant: "light" | "dark";
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
};

export default function Button({ variant, href, onClick, children }: ButtonProps) {
  const base =
    "inline-block font-brut-bold uppercase tracking-[0.05em] text-sm px-8 py-4 transition-opacity hover:opacity-80";
  const styles =
    variant === "light"
      ? `${base} bg-white text-black`
      : `${base} bg-black text-white`;

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={styles}>
        {children}
      </a>
    );
  }

  return (
    <button onClick={onClick} className={styles}>
      {children}
    </button>
  );
}
```

- [ ] **Step 5: Write Placeholder.tsx**

```tsx
type PlaceholderProps = {
  aspect: "16/9" | "4/3" | "3/2" | "1/1";
  className?: string;
};

export default function Placeholder({ aspect, className = "" }: PlaceholderProps) {
  return (
    <div
      className={`w-full bg-neutral-800 ${className}`}
      style={{ aspectRatio: aspect }}
    />
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: add UI primitives and page constants"
```

---

### Task 3: Build Navbar and Hero

**Files:**
- Create: `growth-marfin/src/components/Navbar.tsx`
- Create: `growth-marfin/src/components/Hero.tsx`
- Modify: `growth-marfin/src/App.tsx`

- [ ] **Step 1: Write Navbar.tsx**

```tsx
export default function Navbar() {
  return (
    <nav className="fixed top-0 left-0 w-full z-50 px-[5%] md:px-[8%] py-5 flex items-center">
      <span className="font-brut-bold text-white text-lg tracking-wide uppercase">
        Marfin
      </span>
    </nav>
  );
}
```

- [ ] **Step 2: Write Hero.tsx**

```tsx
import SectionWrapper from "./ui/SectionWrapper";
import FadeIn from "./ui/FadeIn";
import Button from "./ui/Button";
import { HERO } from "../lib/constants";

export default function Hero() {
  const scrollToPreco = () => {
    document.getElementById("planos")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <SectionWrapper bg="black">
      <div className="max-w-6xl">
        <FadeIn>
          <h1 className="font-brut-black uppercase text-[10vw] md:text-[8vw] leading-[0.9] tracking-[-0.04em]">
            {HERO.title}
          </h1>
        </FadeIn>
        <FadeIn delay={0.2}>
          <p className="font-brut-book text-white/70 text-lg md:text-xl mt-8 max-w-2xl">
            {HERO.subtitle}
          </p>
        </FadeIn>
        <FadeIn delay={0.4}>
          <div className="mt-10">
            <Button variant="light" onClick={scrollToPreco}>
              {HERO.cta}
            </Button>
          </div>
        </FadeIn>
      </div>
    </SectionWrapper>
  );
}
```

- [ ] **Step 3: Update App.tsx**

```tsx
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";

export default function App() {
  return (
    <>
      <Navbar />
      <Hero />
    </>
  );
}
```

- [ ] **Step 4: Verify in browser**

Dev server should show: full-height black hero with large title, subtitle, and white CTA button. Font should be Brut Grotesque Black. Animations should fade in on load.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add Navbar and Hero section"
```

---

### Task 4: Build Problema and Solucao sections

**Files:**
- Create: `growth-marfin/src/components/Problema.tsx`
- Create: `growth-marfin/src/components/Solucao.tsx`
- Modify: `growth-marfin/src/App.tsx`

- [ ] **Step 1: Write Problema.tsx**

```tsx
import SectionWrapper from "./ui/SectionWrapper";
import FadeIn from "./ui/FadeIn";
import Placeholder from "./ui/Placeholder";
import { PROBLEMA } from "../lib/constants";

export default function Problema() {
  return (
    <SectionWrapper bg="offwhite">
      <FadeIn>
        <h2 className="font-brut-black uppercase text-[7vw] md:text-[5vw] leading-[0.95] tracking-[-0.03em] max-w-5xl">
          {PROBLEMA.title}
        </h2>
      </FadeIn>
      <div className="mt-12 md:mt-16 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        <FadeIn delay={0.2}>
          <div className="space-y-6">
            {PROBLEMA.body.map((text, i) => (
              <p
                key={i}
                className={`font-brut-book text-lg md:text-xl leading-relaxed ${
                  i === PROBLEMA.body.length - 1 ? "font-brut-bold text-2xl mt-8" : ""
                }`}
              >
                {text}
              </p>
            ))}
          </div>
        </FadeIn>
        <FadeIn delay={0.3}>
          <Placeholder aspect="4/3" />
        </FadeIn>
      </div>
    </SectionWrapper>
  );
}
```

- [ ] **Step 2: Write Solucao.tsx**

```tsx
import SectionWrapper from "./ui/SectionWrapper";
import FadeIn from "./ui/FadeIn";
import Placeholder from "./ui/Placeholder";
import { SOLUCAO } from "../lib/constants";

export default function Solucao() {
  return (
    <SectionWrapper bg="black" className="items-center text-center">
      <FadeIn>
        <h2 className="font-brut-black uppercase text-[7vw] md:text-[5vw] leading-[0.95] tracking-[-0.03em]">
          {SOLUCAO.title}
        </h2>
      </FadeIn>
      <FadeIn delay={0.2}>
        <p className="font-brut-bold uppercase text-xl md:text-2xl tracking-[-0.02em] mt-4 text-white/80">
          {SOLUCAO.subtitle}
        </p>
      </FadeIn>
      <FadeIn delay={0.3}>
        <div className="mt-12 w-full max-w-4xl mx-auto">
          <Placeholder aspect="3/2" />
        </div>
      </FadeIn>
    </SectionWrapper>
  );
}
```

- [ ] **Step 3: Update App.tsx**

```tsx
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Problema from "./components/Problema";
import Solucao from "./components/Solucao";

export default function App() {
  return (
    <>
      <Navbar />
      <Hero />
      <Problema />
      <Solucao />
    </>
  );
}
```

- [ ] **Step 4: Verify in browser**

Scroll through: Hero (black) → Problema (off-white, split layout) → Solucao (black, centered). Animations trigger on scroll.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add Problema and Solucao sections"
```

---

### Task 5: Build Diferenciais and Beneficios sections

**Files:**
- Create: `growth-marfin/src/components/Diferenciais.tsx`
- Create: `growth-marfin/src/components/Beneficios.tsx`
- Modify: `growth-marfin/src/App.tsx`

- [ ] **Step 1: Write Diferenciais.tsx**

```tsx
import SectionWrapper from "./ui/SectionWrapper";
import FadeIn from "./ui/FadeIn";
import Placeholder from "./ui/Placeholder";
import { DIFERENCIAIS } from "../lib/constants";

export default function Diferenciais() {
  return (
    <SectionWrapper bg="offwhite">
      <FadeIn>
        <h2 className="font-brut-black uppercase text-[7vw] md:text-[5vw] leading-[0.95] tracking-[-0.03em] mb-16">
          {DIFERENCIAIS.title}
        </h2>
      </FadeIn>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 md:gap-12">
        {DIFERENCIAIS.items.map((item, i) => (
          <FadeIn key={item.title} delay={i * 0.15}>
            <div>
              <Placeholder aspect="1/1" className="mb-6" />
              <h3 className="font-brut-bold uppercase text-xl md:text-2xl tracking-[-0.02em] mb-3">
                {item.title}
              </h3>
              <p className="font-brut-book text-base md:text-lg leading-relaxed">
                {item.body}
              </p>
            </div>
          </FadeIn>
        ))}
      </div>
    </SectionWrapper>
  );
}
```

- [ ] **Step 2: Write Beneficios.tsx**

```tsx
import SectionWrapper from "./ui/SectionWrapper";
import FadeIn from "./ui/FadeIn";
import { BENEFICIOS } from "../lib/constants";

export default function Beneficios() {
  return (
    <SectionWrapper bg="black">
      <FadeIn>
        <h2 className="font-brut-black uppercase text-[7vw] md:text-[5vw] leading-[0.95] tracking-[-0.03em] max-w-5xl">
          {BENEFICIOS.title}
        </h2>
      </FadeIn>
      <div className="mt-12 md:mt-16 grid grid-cols-1 md:grid-cols-2 gap-6">
        {BENEFICIOS.items.map((item, i) => (
          <FadeIn key={item} delay={i * 0.1}>
            <p className="font-brut-bold uppercase text-2xl md:text-3xl tracking-[-0.02em]">
              {item}
            </p>
          </FadeIn>
        ))}
      </div>
    </SectionWrapper>
  );
}
```

- [ ] **Step 3: Update App.tsx**

```tsx
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Problema from "./components/Problema";
import Solucao from "./components/Solucao";
import Diferenciais from "./components/Diferenciais";
import Beneficios from "./components/Beneficios";

export default function App() {
  return (
    <>
      <Navbar />
      <Hero />
      <Problema />
      <Solucao />
      <Diferenciais />
      <Beneficios />
    </>
  );
}
```

- [ ] **Step 4: Verify in browser**

Scroll: Diferenciais (off-white, 3-col grid with placeholders) → Beneficios (black, large bold text in 2 columns).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add Diferenciais and Beneficios sections"
```

---

### Task 6: Build Preco and Processo sections

**Files:**
- Create: `growth-marfin/src/components/Preco.tsx`
- Create: `growth-marfin/src/components/Processo.tsx`
- Modify: `growth-marfin/src/App.tsx`

- [ ] **Step 1: Write Preco.tsx**

```tsx
import SectionWrapper from "./ui/SectionWrapper";
import FadeIn from "./ui/FadeIn";
import Button from "./ui/Button";
import { PRECO, WHATSAPP_LINK } from "../lib/constants";

export default function Preco() {
  return (
    <SectionWrapper bg="offwhite" id="planos" className="items-center text-center">
      <FadeIn>
        <p className="font-brut-black uppercase text-[15vw] md:text-[12vw] leading-none tracking-[-0.04em]">
          {PRECO.value}
        </p>
      </FadeIn>
      <FadeIn delay={0.15}>
        <p className="font-brut-bold uppercase text-2xl md:text-3xl tracking-[-0.02em] mt-2">
          {PRECO.period}
        </p>
      </FadeIn>
      <FadeIn delay={0.25}>
        <p className="font-brut-book text-lg md:text-xl mt-6 text-black/70 max-w-xl">
          {PRECO.description}
        </p>
      </FadeIn>
      <FadeIn delay={0.35}>
        <ul className="mt-10 space-y-3 text-left max-w-md mx-auto">
          {PRECO.features.map((f) => (
            <li key={f} className="font-brut-book text-lg flex items-start gap-3">
              <span className="font-brut-bold text-xl leading-none mt-0.5">+</span>
              {f}
            </li>
          ))}
        </ul>
      </FadeIn>
      <FadeIn delay={0.45}>
        <div className="mt-12 flex flex-col sm:flex-row gap-4">
          <Button variant="dark" href={WHATSAPP_LINK}>
            {PRECO.cta1}
          </Button>
          <Button variant="dark" href={WHATSAPP_LINK}>
            {PRECO.cta2}
          </Button>
        </div>
      </FadeIn>
    </SectionWrapper>
  );
}
```

- [ ] **Step 2: Write Processo.tsx**

```tsx
import SectionWrapper from "./ui/SectionWrapper";
import FadeIn from "./ui/FadeIn";
import { PROCESSO } from "../lib/constants";

export default function Processo() {
  return (
    <SectionWrapper bg="black">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-8">
        {PROCESSO.steps.map((step, i) => (
          <FadeIn key={step.number} delay={i * 0.15}>
            <div>
              <p className="font-brut-black text-[15vw] md:text-[6vw] leading-none tracking-[-0.03em] text-white/20">
                {step.number}
              </p>
              <h3 className="font-brut-bold uppercase text-xl md:text-2xl tracking-[-0.02em] mt-4">
                {step.title}
              </h3>
              <p className="font-brut-book text-base md:text-lg text-white/70 mt-2 leading-relaxed">
                {step.body}
              </p>
            </div>
          </FadeIn>
        ))}
      </div>
    </SectionWrapper>
  );
}
```

- [ ] **Step 3: Update App.tsx**

```tsx
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Problema from "./components/Problema";
import Solucao from "./components/Solucao";
import Diferenciais from "./components/Diferenciais";
import Beneficios from "./components/Beneficios";
import Preco from "./components/Preco";
import Processo from "./components/Processo";

export default function App() {
  return (
    <>
      <Navbar />
      <Hero />
      <Problema />
      <Solucao />
      <Diferenciais />
      <Beneficios />
      <Preco />
      <Processo />
    </>
  );
}
```

- [ ] **Step 4: Verify in browser**

Scroll: Preco (off-white, giant "R$ 15K", feature list, two dark CTAs) → Processo (black, 4 columns with big numbers).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add Preco and Processo sections"
```

---

### Task 7: Build Footer and finalize App

**Files:**
- Create: `growth-marfin/src/components/Footer.tsx`
- Modify: `growth-marfin/src/App.tsx`

- [ ] **Step 1: Write Footer.tsx**

```tsx
import FadeIn from "./ui/FadeIn";
import { FOOTER } from "../lib/constants";

export default function Footer() {
  return (
    <footer className="bg-black text-white px-[5%] md:px-[8%] py-20 md:py-28 text-center border-t border-white/10">
      <FadeIn>
        <p className="font-brut-black uppercase text-[8vw] md:text-[5vw] leading-[0.95] tracking-[-0.03em]">
          {FOOTER.tagline}
        </p>
      </FadeIn>
      <FadeIn delay={0.2}>
        <div className="mt-12">
          <p className="font-brut-bold text-lg uppercase tracking-wide">Marfin</p>
          <p className="font-brut-book text-white/50 mt-2">{FOOTER.sub}</p>
          <p className="font-brut-book text-white/30 text-sm mt-6">{FOOTER.copyright}</p>
        </div>
      </FadeIn>
    </footer>
  );
}
```

- [ ] **Step 2: Final App.tsx**

```tsx
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Problema from "./components/Problema";
import Solucao from "./components/Solucao";
import Diferenciais from "./components/Diferenciais";
import Beneficios from "./components/Beneficios";
import Preco from "./components/Preco";
import Processo from "./components/Processo";
import Footer from "./components/Footer";

export default function App() {
  return (
    <>
      <Navbar />
      <Hero />
      <Problema />
      <Solucao />
      <Diferenciais />
      <Beneficios />
      <Preco />
      <Processo />
      <Footer />
    </>
  );
}
```

- [ ] **Step 3: Full scroll test in browser**

Verify all 8 sections + navbar render correctly. Check:
- Font loads properly across all weights
- Background alternates black → offwhite → black consistently
- Animations trigger on scroll
- "QUERO VER O PREÇO" scrolls to #planos
- WhatsApp CTAs open in new tab
- Mobile responsive: stack to 1 column, titles scale

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: add Footer and complete all page sections"
```
