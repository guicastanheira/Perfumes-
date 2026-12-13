/* ===== CONFIGURAÇÕES: edite aqui ===== */
const NUMERO = "5551989324566";   // DDI + DDD + número do WhatsApp da loja
const LOJA = "Áurea Perfumaria";
const FRETE_GRATIS = 300;         // frete grátis a partir deste subtotal
const REGIOES = {                 // taxa por região (null = a combinar)
  "Centro": 8, "Zona Norte": 12, "Zona Sul": 12, "Outra região": null
};
const PERFUMES = [
  {id:1,nome:"Rosa Noturna",fam:"Floral",notas:"Rosa, peônia, almíscar",ml:50,preco:189.9,cor:"#c2557a"},
  {id:2,nome:"Jardim de Jasmim",fam:"Floral",notas:"Jasmim, flor de laranjeira, baunilha",ml:100,preco:259.9,cor:"#e3b8c9"},
  {id:3,nome:"Cedro & Brasa",fam:"Amadeirado",notas:"Cedro, vetiver, couro",ml:100,preco:329.9,cor:"#8a5a34"},
  {id:4,nome:"Floresta Úmida",fam:"Amadeirado",notas:"Patchouli, musgo, sândalo",ml:50,preco:219.9,cor:"#4f7a5a"},
  {id:5,nome:"Limão Siciliano",fam:"Cítrico",notas:"Limão, bergamota, gengibre",ml:100,preco:174.9,cor:"#d9c243"},
  {id:6,nome:"Brisa do Mar",fam:"Cítrico",notas:"Toranja, sal marinho, alecrim",ml:100,preco:199.9,cor:"#5fa6c4"},
  {id:7,nome:"Âmbar Real",fam:"Oriental",notas:"Âmbar, incenso, especiarias",ml:50,preco:349.9,cor:"#b5651d"},
  {id:8,nome:"Noite de Oud",fam:"Oriental",notas:"Oud, rosa turca, açafrão",ml:50,preco:429.9,cor:"#5b2a4e"}
];
/* ===== FIM DAS CONFIGURAÇÕES ===== */

const $ = s => document.querySelector(s);
const brl = n => n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const carrinho = {};
let filtro = "Todos";

function frasco(cor,k){
  return `<svg viewBox="0 0 120 150" aria-hidden="true"><defs><linearGradient id="g${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cor}" stop-opacity=".7"/><stop offset="1" stop-color="${cor}"/></linearGradient></defs>
  <rect x="46" y="6" width="28" height="24" rx="3" fill="#a97c3a"/><rect x="52" y="30" width="16" height="10" fill="#d9d2dc"/>
  <rect x="18" y="40" width="84" height="102" rx="14" fill="#fff" fill-opacity=".6" stroke="#2a1f3d" stroke-opacity=".35"/>
  <rect x="24" y="70" width="72" height="66" rx="9" fill="url(#g${k})"/><rect x="28" y="48" width="8" height="84" rx="4" fill="#fff" fill-opacity=".55"/></svg>`;
}
$("#heroArte").innerHTML = frasco("#b4476b","h");

function mostrarCatalogo(){
  const fams = ["Todos",...new Set(PERFUMES.map(p=>p.fam))];
  $("#filtros").innerHTML = fams.map(f=>`<button aria-pressed="${f===filtro}" data-f="${f}">${f}</button>`).join("");
  $("#grade").innerHTML = PERFUMES.filter(p=>filtro==="Todos"||p.fam===filtro).map(p=>`
    <article class="card">
      <div class="foto" style="background:${p.cor}1f">${frasco(p.cor,p.id)}</div>
      <div class="info">
        <span class="fam">${p.fam}</span><h3>${p.nome}</h3>
        <p class="notas">${p.notas}</p>
        <div class="preco"><strong>${brl(p.preco)}</strong><span>${p.ml} ml</span></div>
        <button class="add" data-id="${p.id}">Adicionar ao carrinho</button>
      </div>
    </article>`).join("");
}
$("#filtros").onclick = e => { const f=e.target.dataset.f; if(f){filtro=f;mostrarCatalogo();} };
$("#grade").onclick = e => {
  const id = e.target.dataset.id; if(!id) return;
  carrinho[id] = (carrinho[id]||0)+1; atualizar();
  e.target.textContent = "Adicionado ✓"; setTimeout(()=>e.target.textContent="Adicionar ao carrinho",1100);
};

function abrir(on){
  $("#gaveta").classList.toggle("on",on); $("#veu").classList.toggle("on",on);
  $("#gaveta").setAttribute("aria-hidden",!on);
  if(on) $("#fechar").focus();
}
$("#abrir").onclick = ()=>abrir(true);
$("#fechar").onclick = $("#veu").onclick = ()=>abrir(false);
document.addEventListener("keydown",e=>{ if(e.key==="Escape") abrir(false); });

$("#regiao").innerHTML = Object.entries(REGIOES).map(([r,v])=>`<option value="${r}">${r} ${v===null?"(taxa a combinar)":"— "+brl(v)}</option>`).join("");
const tipo = () => document.querySelector('input[name=tipo]:checked').value;
document.querySelectorAll("input[name=tipo]").forEach(r=>r.onchange=()=>{
  $("#blocoEntrega").classList.toggle("oculto",tipo()!=="entrega"); atualizar();
});
$("#regiao").onchange = atualizar;

$("#itens").onclick = e => {
  const id = e.target.dataset.id, d = e.target.dataset.d; if(!id) return;
  carrinho[id] += +d; if(carrinho[id]<=0) delete carrinho[id]; atualizar();
};

function calcular(){
  const linhas = Object.entries(carrinho).map(([id,q])=>({p:PERFUMES.find(x=>x.id==id),q}));
  const sub = linhas.reduce((s,l)=>s+l.p.preco*l.q,0);
  let frete = 0, txt = "Retirada grátis";
  if(tipo()==="entrega"){
    const taxa = REGIOES[$("#regiao").value];
    if(sub>=FRETE_GRATIS){frete=0;txt="Grátis";}
    else if(taxa===null){frete=0;txt="A combinar";}
    else {frete=taxa;txt=brl(taxa);}
  }
  return {linhas,sub,frete,txt,total:sub+frete};
}

function atualizar(){
  const c = calcular(), n = c.linhas.reduce((s,l)=>s+l.q,0);
  $("#cont").textContent = n;
  $("#itens").innerHTML = c.linhas.length ? c.linhas.map(({p,q})=>`
    <div class="item"><div><strong>${p.nome}</strong><small>${p.ml} ml · ${brl(p.preco)}</small>
      <div class="qtd"><button data-id="${p.id}" data-d="-1" aria-label="Diminuir">−</button><span>${q}</span><button data-id="${p.id}" data-d="1" aria-label="Aumentar">+</button></div></div>
      <strong>${brl(p.preco*q)}</strong></div>`).join("")
    : '<p class="vazio">Seu carrinho está vazio. Adicione um perfume para começar.</p>';
  $("#form").classList.toggle("oculto",!c.linhas.length);
  $("#sub").textContent = brl(c.sub); $("#frete").textContent = c.linhas.length?c.txt:"—"; $("#tot").textContent = brl(c.total);
  $("#enviar").disabled = !c.linhas.length;
  const falta = FRETE_GRATIS-c.sub;
  $("#aviso").textContent = (tipo()==="entrega" && c.linhas.length && falta>0) ? `Faltam ${brl(falta)} para o frete grátis.` : "";
}

$("#enviar").onclick = () => {
  const c = calcular(), nome = $("#nome").value.trim(), end = $("#endereco").value.trim();
  if(!nome){ $("#aviso").textContent="Informe seu nome para enviar o pedido."; $("#nome").focus(); return; }
  if(tipo()==="entrega" && !end){ $("#aviso").textContent="Informe o endereço para a entrega."; $("#endereco").focus(); return; }
  let t = `Olá, ${LOJA}! Quero fazer um pedido:\n\n`;
  c.linhas.forEach(({p,q})=>t+=`• ${q}x ${p.nome} (${p.ml} ml) — ${brl(p.preco*q)}\n`);
  t += `\nSubtotal: ${brl(c.sub)}\n`;
  t += tipo()==="entrega" ? `Entrega (${$("#regiao").value}): ${c.txt}\nEndereço: ${end}\n` : `Retirada na loja\n`;
  t += `*Total: ${brl(c.total)}*\nPagamento: ${$("#pgto").value}\nNome: ${nome}`;
  window.open(`https://wa.me/${NUMERO}?text=${encodeURIComponent(t)}`,"_blank");
};

mostrarCatalogo(); atualizar();
