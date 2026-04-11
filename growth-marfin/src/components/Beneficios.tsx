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
