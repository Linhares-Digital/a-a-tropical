import { useState } from "react";

const bowls = [
  { name: "Tropical Clássico", detail: "Açaí, banana e morango", image: "https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=900&q=90", tone: "classic" },
  { name: "Morango Lovers", detail: "Açaí cremoso com morangos", image: "https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=900&q=90", tone: "berry" },
  { name: "Tentação Tropical", detail: "Camadas e toppings especiais", image: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=90", tone: "special" },
];

export function InteractiveAcaiShowcase() {
  const [active, setActive] = useState(0);

  return (
    <div className="hero-art acai-showcase" aria-label="Escolha seu açaí favorito">
      <div className="showcase-aura" />
      <div className="showcase-orbit showcase-orbit-one" />
      <div className="showcase-orbit showcase-orbit-two" />
      <span className="float-fruit fruit-one">🍓</span>
      <span className="float-fruit fruit-two">🍌</span>
      <span className="float-fruit fruit-three">🫐</span>
      <span className="float-fruit fruit-four">🥥</span>
      <div className="acai-selection-stage">
        {bowls.map((bowl, index) => {
          const position = index === active ? "is-center" : index === (active + 1) % bowls.length ? "is-right" : "is-left";
          return (
            <button
              type="button"
              key={bowl.name}
              className={`acai-choice ${position} ${bowl.tone}`}
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onClick={() => setActive(index)}
              aria-pressed={active === index}
              aria-label={`Selecionar ${bowl.name}`}
            >
              <span className="acai-choice-image"><img src={bowl.image} alt={bowl.name} /></span>
              <span className="acai-choice-label"><b>{bowl.name}</b><small>{bowl.detail}</small></span>
            </button>
          );
        })}
      </div>
      <div className="showcase-hint"><span>✦</span> TOQUE OU PASSE O CURSOR PARA ESCOLHER</div>
      <div className="floating-note"><span>💜</span><div><b>{bowls[active].name}</b><small>{bowls[active].detail}</small></div></div>
    </div>
  );
}
