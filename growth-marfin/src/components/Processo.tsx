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
