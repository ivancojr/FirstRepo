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
