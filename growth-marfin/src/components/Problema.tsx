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
