import type { SpeciesKind } from "@/lib/pets";

interface Props {
  kind: Exclude<SpeciesKind, "outro">;
  // Cor dos olhos, focinho etc. É a cor do fundo do avatar, para parecerem vazados.
  featureColor: string;
  size: number;
}

// Ilustrações simples de cada espécie, desenhadas em 48x48. O corpo usa a cor do
// texto (currentColor, branco no avatar) e os detalhes usam featureColor.
export function PetIllustration({ kind, featureColor: f, size }: Props) {
  const line = {
    stroke: f,
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {kind === "cao" && (
        <>
          <ellipse cx="9.5" cy="22" rx="5.2" ry="10.5" transform="rotate(10 9.5 22)" />
          <ellipse cx="38.5" cy="22" rx="5.2" ry="10.5" transform="rotate(-10 38.5 22)" />
          <path
            d="M24 8c8 0 11 5 11 12v8c0 8-5 13-11 13s-11-5-11-13v-8c0-7 3-12 11-12z"
            stroke={f}
            strokeWidth="1.5"
          />
          <circle cx="19" cy="23" r="2" fill={f} />
          <circle cx="29" cy="23" r="2" fill={f} />
          <ellipse cx="24" cy="30.5" rx="3.6" ry="2.6" fill={f} />
          <path d="M24 33v3m-3.6.8c1.2 1.6 2.4 2.2 3.6 2.2s2.4-.6 3.6-2.2" {...line} />
        </>
      )}

      {kind === "gato" && (
        <>
          <path d="M9 7.5l9 7.5q6-1.8 12 0l9-7.5.8 17c0 10.5-6 16.5-15.8 16.5S8.2 35 8.2 24.5z" />
          <path d="M12 13.5l4 3.2-3.6 2.4zM36 13.5l-4 3.2 3.6 2.4z" fill={f} />
          <ellipse cx="18" cy="25" rx="2" ry="2.7" fill={f} />
          <ellipse cx="30" cy="25" rx="2" ry="2.7" fill={f} />
          <path d="M22.2 30h3.6L24 32.2z" fill={f} />
          <path d="M24 32.2v1.8c-1.2 1.6-2.8 1.9-4.2 1m4.2-1c1.2 1.6 2.8 1.9 4.2 1" {...line} />
          <path
            d="M7.5 28.5L1.5 27M7.5 31.5L1.8 33M40.5 28.5l6-1.5M40.5 31.5l5.7 1.5"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </>
      )}

      {kind === "ave" && (
        <>
          <ellipse cx="21" cy="29" rx="14" ry="10" transform="rotate(-18 21 29)" />
          <circle cx="31" cy="17" r="7.5" />
          <path d="M10.5 33L1.5 40.5 13 38.5z" />
          <path d="M37.5 15.2l9 3.3-9 2.7z" />
          <circle cx="33" cy="15.5" r="1.7" fill={f} />
          <path d="M14 29.5c5 4 12 3.2 17-3" {...line} />
          <path
            d="M20 38.5v5m6-6v5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}

      {kind === "roedor" && (
        <>
          <circle cx="12.5" cy="13" r="6" />
          <circle cx="35.5" cy="13" r="6" />
          <circle cx="12.5" cy="13" r="3.2" fill={f} opacity="0.45" />
          <circle cx="35.5" cy="13" r="3.2" fill={f} opacity="0.45" />
          <ellipse cx="24" cy="28" rx="17" ry="14.5" />
          <circle cx="17.5" cy="25.5" r="2" fill={f} />
          <circle cx="30.5" cy="25.5" r="2" fill={f} />
          <ellipse cx="24" cy="30.2" rx="2.1" ry="1.6" fill={f} />
          <path d="M24 31.8v1.6c-1.2 1.4-2.6 1.6-3.7.8m3.7-.8c1.2 1.4 2.6 1.6 3.7.8" {...line} />
          <rect
            x="22.3"
            y="33.8"
            width="3.4"
            height="3.6"
            rx="0.9"
            fill="currentColor"
            stroke={f}
            strokeWidth="1.2"
          />
        </>
      )}

      {kind === "reptil" && (
        <>
          <path d="M6 32c0-12 8-19 18-19s18 7 18 19z" />
          <path d="M24 13v19M14.5 32c.6-7 4-12 9.5-12.5M33.5 32c-.6-7-4-12-9.5-12.5" {...line} />
          <rect x="11" y="31" width="8" height="8" rx="3" />
          <rect x="29" y="31" width="8" height="8" rx="3" />
          <ellipse cx="42" cy="28" rx="5.5" ry="4.2" />
          <circle cx="43.6" cy="26.8" r="1.1" fill={f} />
          <path d="M6.5 32L1 35l6.5 1z" />
          <rect x="6" y="30" width="36" height="3.6" rx="1.8" />
        </>
      )}
    </svg>
  );
}
