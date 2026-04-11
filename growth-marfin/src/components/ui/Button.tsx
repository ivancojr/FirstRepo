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
