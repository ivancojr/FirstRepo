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
