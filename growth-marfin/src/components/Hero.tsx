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
