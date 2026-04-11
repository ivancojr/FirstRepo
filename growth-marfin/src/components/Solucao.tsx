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
