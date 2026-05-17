interface Props {
  size?: "sm" | "md" | "lg";
}

export function WordMark({ size = "md" }: Props): React.ReactNode {
  const fontSize = size === "lg" ? 40 : size === "sm" ? 18 : 26;
  return (
    <span
      className="text-engraved-light text-[var(--ink)]"
      style={{
        fontFamily: "var(--font-italic)",
        fontStyle: "italic",
        fontWeight: 600,
        fontSize,
        letterSpacing: "0.005em",
        lineHeight: 1,
      }}
    >
      Cribbage<span style={{ color: "var(--brass-hi)" }}>Club</span>
    </span>
  );
}
