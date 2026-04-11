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
