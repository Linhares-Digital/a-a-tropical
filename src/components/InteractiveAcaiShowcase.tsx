import { useEffect, useState } from "react";

const acaiProducts = [
  {
    name: "Tigela Tropical",
    detail: "Banana fresca e granola crocante",
    image: "https://cdn.imagensempng.com.br/images/tigela-de-acai-com-banana-e-granola-png/preview.webp",
    shape: "bowl",
  },
  {
    name: "Copo Supreme",
    detail: "Açaí cremoso com banana e mel",
    image: "https://cdn.imagensempng.com.br/images/acai-em-copo-com-banana-granola-e-mel-png/preview.webp",
    shape: "cup",
  },
  {
    name: "Bowl Frutas Vermelhas",
    detail: "Morango, mirtilo e granola",
    image: "https://cdn.imagensempng.com.br/images/tigela-de-acai-com-frutas-e-granola-png/preview.webp",
    shape: "bowl",
  },
  {
    name: "Copo Choco Crunch",
    detail: "Chocolate cremoso e crocantes",
    image: "https://cdn.imagensempng.com.br/images/acai-cremoso-com-cobertura-de-chocolate-e-granola-png/preview.webp",
    shape: "cup",
  },
  {
    name: "Bowl Tropical Mix",
    detail: "Manga, morango, banana e blueberries",
    image: "https://cdn.imagensempng.com.br/images/acai-bowl-com-frutas-frescas-e-granola-png/preview.webp",
    shape: "bowl",
  },
  {
    name: "Copo Crocante",
    detail: "Açaí, amendoim e fio de mel",
    image: "https://cdn.imagensempng.com.br/images/copo-de-acai-com-granola-amendoim-e-mel-png/preview.webp",
    shape: "cup",
  },
];

export function InteractiveAcaiShowcase() {
  const [active, setActive] = useState(0);

  // A vitrine avança sozinha, como um carrossel; qualquer toque ou foco
  // também traz o produto escolhido para a frente.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % acaiProducts.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="hero-art acai-showcase" aria-label="Vitrine giratória de açaís">
      <div className="acai-orbit-glow" aria-hidden="true" />
      <div className="acai-orbit-ring" aria-hidden="true" />
      <div className="acai-orbit-stage">
        {acaiProducts.map((product, index) => {
          const relative = (index - active + acaiProducts.length) % acaiProducts.length;
          const position =
            relative === 0
              ? "orbit-active"
              : relative === 1
                ? "orbit-right"
                : relative === 2
                  ? "orbit-far-right"
                  : relative === 3
                    ? "orbit-far-left"
                    : "orbit-left";

          return (
            <button
              type="button"
              key={product.name}
              className={`acai-orbit-item ${position} ${product.shape}`}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setActive(index);
              }}
              onPointerDown={() => setActive(index)}
              onFocus={() => setActive(index)}
              onClick={() => setActive(index)}
              aria-pressed={active === index}
              aria-label={`Destacar ${product.name}`}
              tabIndex={relative > 2 ? -1 : 0}
            >
              <span className="acai-orbit-image">
                <img src={product.image} alt={product.name} draggable={false} loading="eager" />
              </span>
              <span className="acai-orbit-label">
                <b>{product.name}</b>
                <small>{product.detail}</small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="acai-orbit-hint">
        <span>✦</span> VITRINE GIRATÓRIA · TOQUE PARA ESCOLHER
      </div>
    </div>
  );
}
