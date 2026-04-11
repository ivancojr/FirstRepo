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
