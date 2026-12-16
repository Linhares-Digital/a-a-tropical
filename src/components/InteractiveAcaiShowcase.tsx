import { useEffect, useRef, useState } from "react";

const bowls = [
  { name: "Tropical Clássico", detail: "Açaí com banana e granola", image: "https://cdn.imagensempng.com.br/images/copo-de-acai-com-granola-e-banana-png/preview.webp", tone: "classic" },
  { name: "Morango Lovers", detail: "Açaí cremoso com morangos", image: "https://cdn.imagensempng.com.br/images/acai-em-copo-com-banana-granola-e-mel-png/preview.webp", tone: "berry" },
  { name: "Tentação Tropical", detail: "Açaí com toppings especiais", image: "https://cdn.imagensempng.com.br/images/copo-de-acai-com-granola-amendoim-e-mel-png/preview.webp", tone: "special" },
];

export function InteractiveAcaiShowcase() {
  const [active, setActive] = useState(0);
  const showcaseRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const showcase = showcaseRef.current;
    const stage = stageRef.current;
    if (!showcase || !stage) return;

    let frame = 0;
    const updateScrollMotion = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = showcase.getBoundingClientRect();
        const viewportCenter = window.innerHeight / 2;
        const showcaseCenter = rect.top + rect.height / 2;
        const shift = Math.max(-38, Math.min(38, (viewportCenter - showcaseCenter) * 0.075));
        stage.style.setProperty("--scroll-shift", `${shift.toFixed(1)}px`);
      });
    };

    updateScrollMotion();
    window.addEventListener("scroll", updateScrollMotion, { passive: true });
    window.addEventListener("resize", updateScrollMotion);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateScrollMotion);
      window.removeEventListener("resize", updateScrollMotion);
    };
  }, []);

  return (
    <div ref={showcaseRef} className="hero-art acai-showcase" aria-label="Escolha seu açaí favorito">
      <div className="showcase-aura" aria-hidden="true" />
      <div className="acai-selection-stage" ref={stageRef}>
        {bowls.map((bowl, index) => {
          const position =
            index === active
              ? "is-center"
              : index === (active + 1) % bowls.length
                ? "is-right"
                : "is-left";

          return (
            <button
              type="button"
              key={bowl.name}
              className={`acai-choice ${position} ${bowl.tone}`}
              onMouseEnter={() => setActive(index)}
              onPointerDown={(event) => {
                if (event.pointerType !== "mouse") setActive(index);
              }}
              onFocus={() => setActive(index)}
              onClick={() => setActive(index)}
              aria-pressed={active === index}
              aria-label={`Escolher ${bowl.name}`}
            >
              <span className="acai-choice-image">
                <img src={bowl.image} alt={bowl.name} draggable={false} loading="eager" />
              </span>
              <span className="acai-choice-label">
                <b>{bowl.name}</b>
                <small>{bowl.detail}</small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="showcase-hint">
        <span>✦</span> TOQUE OU PASSE O CURSOR PARA ESCOLHER
      </div>
    </div>
  );
}
