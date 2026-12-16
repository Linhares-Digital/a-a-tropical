import { useEffect, useMemo, useState } from "react";
import { InteractiveAcaiShowcase } from "../components/InteractiveAcaiShowcase";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronDown, Clock3, Instagram, MapPin, Menu, Minus, Plus, Search, ShoppingBag, Sparkles, Star, Truck, X, Zap } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Açaí Tropical | Seu momento mais cremoso começa aqui" },
      { name: "description", content: "Açaí, cremes e combinações irresistíveis. Monte seu copo e peça online." },
      { property: "og:title", content: "Açaí Tropical" },
      { property: "og:description", content: "Seu momento mais cremoso começa aqui!" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Index,
});

type Product = { id: string; name: string; description: string; price: number; image: string; tag?: string; category: string };
type CartItem = { key: string; product: Product; quantity: number; note?: string };
const products: Product[] = [
  { id:"acai-classico", name:"Açaí Tropical", description:"Açaí cremoso, banana, morango e leite em pó.", price:19.9, image:"https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=900&q=85", tag:"MAIS PEDIDO", category:"Açaí" },
  { id:"acai-morango", name:"Morango Lovers", description:"Açaí na medida, morangos fresquinhos e creme.", price:22.9, image:"https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=900&q=85", category:"Açaí" },
  { id:"acai-nutella", name:"Tentação de Nutella", description:"Açaí, Nutella generosa e farofa crocante.", price:25.9, image:"https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=85", tag:"IRRESISTÍVEL", category:"Especiais" },
  { id:"barca", name:"Barca Tropical", description:"Uma explosão para compartilhar: açaí e toppings.", price:39.9, image:"https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?auto=format&fit=crop&w=900&q=85", category:"Especiais" },
  { id:"cupuaçu", name:"Creme de Cupuaçu", description:"Leve, azedinho e super cremoso.", price:18.9, image:"https://images.unsplash.com/photo-1488900128323-21503983a07e?auto=format&fit=crop&w=900&q=85", category:"Cremes" },
  { id:"vitamina", name:"Vitamina Tropical", description:"Frutas batidas na hora, geladinha e deliciosa.", price:16.9, image:"https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=900&q=85", category:"Bebidas" },
];

const extras = [
  { name:"Leite em pó", price:2.5 }, { name:"Leite condensado", price:2.5 }, { name:"Nutella", price:4.5 },
  { name:"Morango", price:3 }, { name:"Banana", price:2 }, { name:"Granola", price:2 },
  { name:"Paçoca", price:2 }, { name:"Confetes", price:2 },
];
const money = (v:number) => v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});

function Index() {
  const [catalog,setCatalog] = useState<Product[]>(products);
  const [customExtras,setCustomExtras] = useState(extras);
  const [cart,setCart] = useState<CartItem[]>([]);
  const [cartOpen,setCartOpen] = useState(false);
  const [builderOpen,setBuilderOpen] = useState(false);
  const [mobileMenu,setMobileMenu] = useState(false);
  const [category,setCategory] = useState("Todos");
  const [search,setSearch] = useState("");
  const [size,setSize] = useState("400ml");
  const [selectedExtras,setSelectedExtras] = useState<string[]>(["Leite em pó","Morango"]);
  const [customer,setCustomer] = useState({name:"",phone:"",address:"",delivery:"delivery"});
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [adminOpen,setAdminOpen] = useState(false);
  const [adminToken,setAdminToken] = useState("");
  const [orders,setOrders] = useState<any[]>([]);
  const [adminProducts,setAdminProducts] = useState<any[]>([]);
  const [newProduct,setNewProduct] = useState({name:"",description:"",price:"",category:"Açaí",image_url:""});
  const [adminMessage,setAdminMessage] = useState("");
  const [deliveryFee,setDeliveryFee] = useState(0);
  const [storeOpen,setStoreOpen] = useState(true);
  const total = cart.reduce((sum,item)=>sum+item.product.price*item.quantity,0);
  const filtered = useMemo(()=>catalog.filter(p=>(category==="Todos"||p.category===category)&&(p.name+" "+p.description).toLowerCase().includes(search.toLowerCase())),[catalog,category,search]);
  const builderPrice = (size==="300ml"?16.9:size==="400ml"?21.9:26.9)+customExtras.filter(e=>selectedExtras.includes(e.name)).reduce((s,e)=>s+e.price,0);
  useEffect(()=>{
    fetch("/api/catalog").then(r=>r.ok?r.json():null).then(data=>{
      if(data?.products?.length)setCatalog(data.products.map((p:any)=>({...p,price:Number(p.price)})));
      if(data?.addons?.length)setCustomExtras(data.addons.map((a:any)=>({...a,price:Number(a.price)})));
      if(Number.isFinite(Number(data?.deliveryFee)))setDeliveryFee(Math.max(0,Number(data.deliveryFee)));
      if(typeof data?.storeOpen==="boolean")setStoreOpen(data.storeOpen);
    }).catch(()=>{});
    try {
      const saved=localStorage.getItem("acai-tropical-cart");
      if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed))setCart(parsed);}
      const payment=new URLSearchParams(window.location.search).get("payment");
      if(payment==="success"){setNotice("Pagamento enviado! Estamos confirmando seu pedido.");localStorage.removeItem("acai-tropical-cart");setCart([]);}
      else if(payment==="pending")setNotice("Pagamento pendente. Assim que for confirmado, atualizaremos seu pedido.");
      else if(payment==="failure")setNotice("O pagamento não foi concluído. Sua sacola continua disponível.");
      if(payment)window.history.replaceState({}, "", window.location.pathname);
    } catch { /* armazenamento local indisponível: a loja continua funcionando */ }
  },[]);
  useEffect(()=>{try{localStorage.setItem("acai-tropical-cart",JSON.stringify(cart));}catch{/* armazenamento local opcional */}},[cart]);

  function add(product:Product,note?:string) {
    const key=product.id+(note??"");
    setCart(old=>{const found=old.find(i=>i.key===key);return found?old.map(i=>i.key===key?{...i,quantity:i.quantity+1}:i):[...old,{key,product,quantity:1,note}]});
    setNotice("Adicionado à sacola!");
    setCartOpen(true);
    window.setTimeout(()=>setNotice(""),2200);
  }
  function changeQty(key:string,delta:number) { setCart(old=>old.map(i=>i.key===key?{...i,quantity:i.quantity+delta}:i).filter(i=>i.quantity>0)); }
  function addCustom() {
    const custom:Product={id:"monte-seu-acai",name:"Meu Açaí Personalizado",description:size+" • "+(selectedExtras.join(", ")||"sem adicionais"),price:builderPrice,image:catalog[0]?.image||products[0].image,category:"Personalizado"};
    add(custom,custom.description);setBuilderOpen(false);
  }
  async function checkout() {
    if(!storeOpen){setNotice("A loja está fechada no momento. Volte em nosso próximo horário.");return;}
    if(!customer.name.trim()||!customer.phone.trim()||(customer.delivery==="delivery"&&!customer.address.trim())) {setNotice("Preencha seus dados para continuar.");return;}
    setBusy(true);setNotice("");
    try {
      const response=await fetch("/api/orders",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({customer,items:cart.map(i=>({id:i.product.id,name:i.product.name,quantity:i.quantity,note:i.note}))})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Não foi possível criar o pedido.");
      if(data.checkoutUrl) { window.location.href=data.checkoutUrl; return; }
      if(data.whatsappUrl) { window.location.href=data.whatsappUrl; return; }
      setNotice("Pedido registrado e aguardando confirmação da loja.");setCart([]);setCartOpen(false);
    } catch(e) {
      const lines=cart.map(i=>i.quantity+"x "+i.product.name+(i.note?" ("+i.note+")":"")+" — "+money(i.product.price*i.quantity));
      const message=[
        "Olá, Açaí Tropical! Quero confirmar este pedido:",
        ...lines,
        "Total estimado: "+money(total),
        "Nome: "+customer.name,
        "WhatsApp: "+customer.phone,
        "Recebimento: "+(customer.delivery==="pickup"?"Retirada":"Entrega"),
        "Endereço: "+(customer.address||"Não informado"),
        "Confirme disponibilidade, taxa de entrega e forma de pagamento, por favor."
      ].join("\n");
      setNotice("Abrindo o WhatsApp para concluir seu pedido.");
      window.location.href="https://wa.me/5562994897943?text="+encodeURIComponent(message);
    }
    finally {setBusy(false);}
  }
  async function loadOrders() {
    try {const r=await fetch("/api/admin/orders",{headers:{authorization:"Bearer "+adminToken}});const d=await r.json();if(!r.ok)throw new Error(d.error);setOrders(d.orders||[]);setAdminMessage("");loadProducts();}
    catch(e){setAdminMessage(e instanceof Error?e.message:"Falha ao carregar pedidos.");}
  }
  async function loadProducts() {
    try {const r=await fetch("/api/admin/products",{headers:{authorization:"Bearer "+adminToken}});const d=await r.json();if(!r.ok)throw new Error(d.error);setAdminProducts(d.products||[]);} catch(e){setAdminMessage(e instanceof Error?e.message:"Falha ao carregar produtos.");}
  }
  async function saveProduct() {
    try {const r=await fetch("/api/admin/products",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+adminToken},body:JSON.stringify({...newProduct,price:Number(newProduct.price)})});const d=await r.json();if(!r.ok)throw new Error(d.error);setNewProduct({name:"",description:"",price:"",category:"Açaí",image_url:""});loadProducts();setAdminMessage("Produto cadastrado com sucesso.");} catch(e){setAdminMessage(e instanceof Error?e.message:"Falha ao cadastrar produto.");}
  }
  async function toggleProduct(id:string,active:boolean) {
    const r=await fetch("/api/admin/products/"+id,{method:"PATCH",headers:{"content-type":"application/json",authorization:"Bearer "+adminToken},body:JSON.stringify({active})});if(r.ok)loadProducts();else setAdminMessage("Não foi possível atualizar o produto.");
  }
  async function updateOrder(id:string,status:string) {
    const r=await fetch("/api/admin/orders/"+id,{method:"PATCH",headers:{"content-type":"application/json",authorization:"Bearer "+adminToken},body:JSON.stringify({status})});
    if(r.ok) loadOrders(); else setAdminMessage("Não foi possível atualizar o pedido.");
  }
  async function saveSettings() {
    try {
      const r=await fetch("/api/admin/settings",{method:"PATCH",headers:{"content-type":"application/json",authorization:"Bearer "+adminToken},body:JSON.stringify({storeOpen,deliveryFee})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"Falha ao salvar configurações.");
      setAdminMessage("Configurações da loja salvas."); 
    } catch(e) {setAdminMessage(e instanceof Error?e.message:"Falha ao salvar configurações.");}
  }

  return <main className="tropical-site">
    <div className="announcement"><span>🍓</span> {storeOpen?"A felicidade vem em camadas. Peça seu açaí!":"Estamos fechados no momento — volte em breve."} <span>🍌</span></div>
    <header className="site-header">
      <a href="#" className="brand"><span className="brand-mark">A</span><span>AÇAÍ <b>TROPICAL</b><small>FRESCOR QUE CONTAGIA</small></span></a>
      <button className="mobile-toggle" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Abrir menu">{mobileMenu?<X/>:<Menu/>}</button>
      <nav className={mobileMenu?"nav-links open":"nav-links"}>
        <a href="#inicio" onClick={()=>setMobileMenu(false)}>Início</a><a href="#cardapio" onClick={()=>setMobileMenu(false)}>Cardápio</a><a href="#monte" onClick={()=>{setBuilderOpen(true);setMobileMenu(false)}}>Monte seu açaí</a><a href="#sobre" onClick={()=>setMobileMenu(false)}>Nossa vibe</a>
      </nav>
      <button className="cart-button" onClick={()=>setCartOpen(true)}><ShoppingBag size={18}/> Sacola <span>{cart.reduce((s,i)=>s+i.quantity,0)}</span></button>
    </header>

    <section className="hero" id="inicio">
      <div className="hero-glow"></div><div className="hero-copy">
        <div className="eyebrow"><Sparkles size={15}/> SEU DIA MAIS GOSTOSO</div>
        <h1>SEU MOMENTO<br/>MAIS <em>CREMOSO</em><br/>COMEÇA AQUI<span>!</span></h1>
        <p>Monte seu açaí favorito, escolha seus acompanhamentos e receba essa delícia onde estiver.</p>
        <div className="hero-actions"><a className="btn-yellow" href="#cardapio">PEÇA AGORA <ArrowRight size={18}/></a><button className="btn-outline" onClick={()=>setBuilderOpen(true)}>MONTE SEU AÇAÍ <Zap size={17}/></button></div>
        <div className="hero-proof"><div className="avatar-stack"><i>🍓</i><i>🍌</i><i>🥝</i></div><div><div className="stars">★★★★★</div><small>Feito com carinho em cada colherada</small></div></div>
      </div>
      <InteractiveAcaiShowcase />
      <div className="hero-bottom"><span>FRESQUINHO • CREMOSO • IRRESISTÍVEL</span><span>ROLE PARA DESCOBRIR ↓</span></div>
    </section>

    <section className="benefits"><div><Truck/><span><b>Entrega com carinho</b><small>Até a sua porta</small></span></div><div><Check/><span><b>Ingredientes selecionados</b><small>Qualidade em cada camada</small></span></div><div><Zap/><span><b>Feito na hora</b><small>Sempre fresquinho</small></span></div><div><Star/><span><b>Do seu jeito</b><small>Monte sua combinação</small></span></div></section>

    <section className="section menu-section" id="cardapio">
      <div className="section-heading"><div><span className="eyebrow purple">🌴 ESCOLHAS QUE DÃO ÁGUA NA BOCA</span><h2>Um cardápio de <em>outro mundo.</em></h2><p>Seu próximo favorito está a uma colherada de distância.</p></div><a href="#cardapio" className="text-link">VER CARDÁPIO <ArrowRight size={16}/></a></div>
      <div className="menu-tools"><div className="category-tabs">{["Todos","Açaí","Especiais","Cremes","Bebidas"].map(c=><button key={c} className={category===c?"active":""} onClick={()=>setCategory(c)}>{c}</button>)}</div><label className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar delícia..."/></label></div>
      <div className="product-grid">{filtered.map((p,i)=><article className="product-card" key={p.id}><div className="product-photo"><img src={p.image} alt={p.name}/>{p.tag&&<span className="product-tag">{p.tag}</span>}<button className="quick-add" onClick={()=>add(p)} aria-label={"Adicionar "+p.name}><Plus/></button></div><div className="product-info"><div><span className="product-category">{p.category}</span><h3>{p.name}</h3><p>{p.description}</p></div><div className="product-buy"><b>{money(p.price)}</b><button onClick={()=>add(p)}>Adicionar <Plus size={15}/></button></div></div></article>)}</div>
      {filtered.length===0&&<p className="empty-state">Não encontramos essa delícia. Tente outra busca 💜</p>}
      <p className="catalog-demo-note">Produtos e preços ilustrativos para demonstração. Confirme sabores, disponibilidade e valores pelo WhatsApp.</p>
    </section>

    <section className="builder-banner" id="monte"><div className="builder-art"><img src="https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=1000&q=85" alt="Açaí com frutas"/><span>DO SEU JEITO ✨</span></div><div className="builder-copy"><span className="eyebrow">VOCÊ NO COMANDO DA CREMOSIDADE</span><h2>Seu açaí.<br/><em>Suas regras.</em></h2><p>Escolha o tamanho, combine seus toppings favoritos e crie uma mistura que é a sua cara.</p><button className="btn-yellow" onClick={()=>setBuilderOpen(true)}>CRIAR MEU AÇAÍ <ArrowRight size={18}/></button><small>+8 adicionais deliciosos para escolher</small></div></section>

    <section className="section why-section" id="sobre"><div className="section-heading centered"><div><span className="eyebrow purple">NOSSA RECEITA É SIMPLES</span><h2>Mais sabor. Mais <em>energia.</em></h2><p>A gente acredita que os melhores momentos são feitos de coisas simples e muito gostosas.</p></div></div><div className="why-grid"><div className="why-card"><span>🍇</span><h3>Frutas de verdade</h3><p>Ingredientes selecionados para deixar cada combinação especial.</p></div><div className="why-card"><span>💜</span><h3>Cremosidade perfeita</h3><p>A textura que você ama, preparada com cuidado em cada pedido.</p></div><div className="why-card"><span>🌞</span><h3>Uma dose de alegria</h3><p>Combinações coloridas para transformar qualquer pausa em momento feliz.</p></div></div></section>

    <section className="review-band"><div className="review-emoji">💜</div><div><div className="stars">★★★★★</div><h2>Espalhando felicidade, uma colherada por vez.</h2><p>Seu carinho é o ingrediente que deixa tudo ainda melhor.</p></div><a className="btn-yellow" href="#cardapio">QUERO EXPERIMENTAR <ArrowRight size={18}/></a></section>

    <section className="delivery-section"><div><span className="eyebrow">A GENTE VAI ATÉ VOCÊ</span><h2>Seu cantinho tropical,<br/><em>onde você estiver.</em></h2><p>Escolha receber em casa ou retirar seu pedido. Consulte a disponibilidade e a taxa para sua região no fechamento do pedido.</p><a className="btn-yellow" href="#cardapio">ESCOLHER MEU AÇAÍ <ArrowRight size={18}/></a></div><div className="delivery-visual"><div className="delivery-circle">🛵</div><span className="delivery-chip chip-a">FRESQUINHO</span><span className="delivery-chip chip-b">FEITO PRA VOCÊ</span></div></section>

    <footer className="footer"><div className="footer-main"><a href="#" className="brand footer-brand"><span className="brand-mark">A</span><span>AÇAÍ <b>TROPICAL</b><small>FRESCOR QUE CONTAGIA</small></span></a><p>Um pedacinho do paraíso em cada copo. 💜</p><div className="socials"><a href="https://instagram.com" target="_blank" rel="noreferrer"><Instagram/></a><a href="#cardapio" aria-label="Faça seu pedido online">✆</a></div></div><div className="footer-links"><b>Explore</b><a href="#inicio">Início</a><a href="#cardapio">Cardápio</a><a href="#monte">Monte seu açaí</a></div><div className="footer-links"><b>Atendimento</b><span>Consulte nosso horário</span><span>Consulte regiões atendidas</span><button onClick={()=>setAdminOpen(true)}>Área administrativa</button></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Açaí Tropical. Feito com 💜</span><span>Uma experiência Linhares Digital</span></div></footer>

    {cartOpen&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setCartOpen(false)}}><aside className="drawer"><div className="drawer-head"><div><span className="eyebrow purple">SUA SELEÇÃO</span><h2>Sacolinha <em>tropical</em></h2></div><button className="icon-button" onClick={()=>setCartOpen(false)}><X/></button></div>{cart.length===0?<div className="empty-cart"><span>🛍️</span><h3>Sua sacola está esperando!</h3><p>Adicione uma delícia do nosso cardápio.</p><button className="btn-yellow" onClick={()=>setCartOpen(false)}>VER CARDÁPIO</button></div>:<><div className="cart-items">{cart.map(i=><div className="cart-line" key={i.key}><img src={i.product.image} alt=""/><div className="cart-line-info"><b>{i.product.name}</b><small>{i.note||i.product.description}</small><strong>{money(i.product.price*i.quantity)}</strong><div className="qty"><button onClick={()=>changeQty(i.key,-1)}><Minus size={13}/></button><span>{i.quantity}</span><button onClick={()=>changeQty(i.key,1)}><Plus size={13}/></button></div></div></div>)}</div><div className="checkout"><div className="total-row"><span>Subtotal</span><b>{money(total)}</b></div><div className="total-row"><span>Taxa de entrega</span><b>{customer.delivery==="delivery"?money(deliveryFee):"Grátis"}</b></div><div className="total-row grand-total"><span>Total estimado</span><b>{money(total+(customer.delivery==="delivery"?deliveryFee:0))}</b></div><p className="checkout-hint">O valor final é confirmado pelo servidor antes do pagamento.</p><label>Seu nome<input value={customer.name} onChange={e=>setCustomer({...customer,name:e.target.value})} placeholder="Como podemos te chamar?"/></label><label>WhatsApp<input value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})} placeholder="(00) 00000-0000"/></label><label>Como deseja receber?<select value={customer.delivery} onChange={e=>setCustomer({...customer,delivery:e.target.value})}><option value="delivery">Entrega</option><option value="pickup">Retirar no local</option></select></label>{customer.delivery==="delivery"&&<label>Endereço completo<input value={customer.address} onChange={e=>setCustomer({...customer,address:e.target.value})} placeholder="Rua, número, bairro e cidade"/></label>}<button className="btn-yellow full" disabled={busy||!storeOpen} onClick={checkout}>{busy?"PREPARANDO PEDIDO...":"FINALIZAR PEDIDO"} <ArrowRight size={18}/></button><small className="secure-note">Seu pedido será enviado para confirmação pelo WhatsApp. O pagamento é combinado com a loja.</small></div></>}</aside></div>}
    {builderOpen&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setBuilderOpen(false)}}><div className="builder-modal"><div className="drawer-head"><div><span className="eyebrow purple">CRIE SUA COMBINAÇÃO</span><h2>Monte seu <em>açaí!</em></h2></div><button className="icon-button" onClick={()=>setBuilderOpen(false)}><X/></button></div><div className="builder-modal-body"><div className="builder-preview"><img src={products[0].image} alt="Açaí"/><b>{money(builderPrice)}</b><small>Seu copo personalizado</small></div><div className="builder-options"><b>1. Escolha o tamanho</b><div className="size-options">{["300ml","400ml","500ml"].map(s=><button className={size===s?"chosen":""} onClick={()=>setSize(s)} key={s}>{s}</button>)}</div><b>2. Adicione seus favoritos</b><div className="extras-list">{customExtras.map(e=><label key={e.name}><input type="checkbox" checked={selectedExtras.includes(e.name)} onChange={ev=>setSelectedExtras(old=>ev.target.checked?[...old,e.name]:old.filter(x=>x!==e.name))}/><span>{e.name}</span><small>+ {money(e.price)}</small></label>)}</div><div className="builder-total"><span>Total do seu açaí</span><b>{money(builderPrice)}</b></div><button className="btn-yellow full" onClick={addCustom}>ADICIONAR À SACOLA <Plus size={18}/></button></div></div></div></div>}
    {adminOpen&&<div className="overlay"><div className="admin-modal"><div className="drawer-head"><div><span className="eyebrow purple">ACESSO RESTRITO</span><h2>Painel <em>da loja</em></h2></div><button className="icon-button" onClick={()=>setAdminOpen(false)}><X/></button></div><p>Entre com o token administrativo configurado no Cloudflare.</p><input type="password" value={adminToken} onChange={e=>setAdminToken(e.target.value)} placeholder="Token administrativo"/><button className="btn-yellow full" onClick={loadOrders}>ACESSAR PAINEL</button>{adminMessage&&<p className="admin-message">{adminMessage}</p>}<h3 className="admin-section-title">Pedidos recentes</h3><h3 className="admin-section-title">Funcionamento da loja</h3><div className="admin-settings"><label><input type="checkbox" checked={storeOpen} onChange={e=>setStoreOpen(e.target.checked)}/> Recebendo pedidos</label><label>Taxa de entrega (R$)<input type="number" min="0" max="500" step="0.01" value={deliveryFee} onChange={e=>setDeliveryFee(Math.max(0,Number(e.target.value)||0))}/></label><button className="btn-yellow full" onClick={saveSettings}>SALVAR CONFIGURAÇÕES</button></div><div className="admin-orders">{orders.map(o=><div className="admin-order" key={o.id}><div><b>Pedido #{String(o.id).slice(-6)}</b><small>{o.customer_name} • {o.customer_phone} • {money(o.total)}</small><small>{o.fulfillment==="pickup"?"Retirada no local":o.customer_address}</small><small>Itens: {o.items||"Detalhes indisponíveis"}</small><small>Pagamento: {o.payment_status} • {o.created_at}</small></div><select value={o.status} onChange={e=>updateOrder(o.id,e.target.value)}><option value="received">Recebido</option><option value="paid">Pagamento confirmado</option><option value="preparing">Em preparação</option><option value="out_for_delivery">Saiu para entrega</option><option value="completed">Concluído</option><option value="cancelled">Cancelado</option></select></div>)}</div><h3 className="admin-section-title">Cardápio e produtos</h3><div className="admin-product-form"><input value={newProduct.name} onChange={e=>setNewProduct({...newProduct,name:e.target.value})} placeholder="Nome do produto"/><input value={newProduct.description} onChange={e=>setNewProduct({...newProduct,description:e.target.value})} placeholder="Descrição"/><input type="number" min="0.01" step="0.01" value={newProduct.price} onChange={e=>setNewProduct({...newProduct,price:e.target.value})} placeholder="Preço (R$)"/><input value={newProduct.image_url} onChange={e=>setNewProduct({...newProduct,image_url:e.target.value})} placeholder="URL da imagem"/><select value={newProduct.category} onChange={e=>setNewProduct({...newProduct,category:e.target.value})}><option>Açaí</option><option>Especiais</option><option>Cremes</option><option>Bebidas</option></select><button className="btn-yellow full" onClick={saveProduct} disabled={!newProduct.name.trim()||!newProduct.price||Number(newProduct.price)<=0}>CADASTRAR PRODUTO <Plus size={16}/></button></div><div className="admin-products">{adminProducts.map(p=><div className="admin-product-row" key={p.id}><div><b>{p.name}</b><small>{money(Number(p.price))} • {p.category}</small></div><button onClick={()=>toggleProduct(p.id,!Boolean(p.active))}>{p.active?"Desativar":"Ativar"}</button></div>)}</div></div></div>}
    {notice&&<div className="toast">{notice}</div>}
    <a className="whatsapp-float" href="https://wa.me/5562994897943?text=Ol%C3%A1%2C%20A%C3%A7a%C3%AD%20Tropical!%20Gostaria%20de%20fazer%20um%20pedido." target="_blank" rel="noreferrer" aria-label="WhatsApp">✆</a>
  </main>;
}
