type PlaceholderProps = {
  aspect: "16/9" | "4/3" | "3/2" | "1/1";
  className?: string;
};

export default function Placeholder({ aspect, className = "" }: PlaceholderProps) {
  return (
    <div
      className={`w-full bg-neutral-800 ${className}`}
      style={{ aspectRatio: aspect }}
    />
  );
}
