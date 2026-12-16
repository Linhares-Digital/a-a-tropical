import { useState } from "react";

const bowls = [
  { name: "Tropical Clássico", detail: "Açaí, banana e morango", image: "https://img0.didiglobal.com/static/soda_public/43945ee52bad1f6eacf4901aeb57ce67.jpg2167933698", tone: "classic" },
  { name: "Morango Lovers", detail: "Açaí cremoso com morangos", image: "https://static-images.ifood.com.br/pratos/950e25a3-e223-403f-b06b-233a374368f1/202507260936_X707_i.jpg", tone: "berry" },
  { name: "Tentação Tropical", detail: "Camadas e toppings especiais", image: "https://d1w7312wesee68.cloudfront.net/gzMYfcZpE5ZIKA964Vn6U2K9KNVKecHmvIzjd0onRXU/resize%3Afit%3A720%3A720/plain/s3%3A/toasttab/menu_service/restaurants/069aef3b-1e83-4080-80b3-299778e8fdbc/MenuItem/71f3d1f4-e8d7-4262-8d71-8cc4e2da762f.jpg", tone: "special" },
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
              onPointerEnter={(event) => { if (event.pointerType === "mouse") setActive(index); }}
              onPointerDown={() => setActive(index)}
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
