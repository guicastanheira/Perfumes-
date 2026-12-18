/* ==========================================================================
   ÁUREA PERFUMARIA · script.js

   SUMÁRIO
    1. Configurações (edite aqui)
    2. Utilitários e estado
    3. Desenho do frasco (SVG)
    4. Catálogo: filtros, busca e cards
    5. Detalhe do perfume
    6. Carrinho: cálculo e exibição
    7. Entrega: CEP
    8. Pagamento e troco
    9. Envio do pedido para o WhatsApp
   10. Eventos
   11. Início
   ========================================================================== */


/* 1. CONFIGURAÇÕES --------------------------------------------------------- */
const NUMERO = "5551992979051";   // DDI + DDD + número do WhatsApp da loja
const LOJA = "Áurea Perfumaria";
const FRETE_GRATIS = 300;         // frete grátis a partir deste subtotal
// Taxa de entrega por faixa de CEP
const FAIXAS_CEP = [             // taxa por faixa de CEP (null = a combinar)
  // Faixas mais específicas vão ANTES da faixa geral. Exemplo (tire as barras para usar):
  // {nome:"Centro Histórico", de:"90010-000", ate:"90035-999", taxa:8},
  {nome:"Porto Alegre", de:"90000-000", ate:"91999-999", taxa:12}
];                                // CEP fora de todas as faixas = taxa a combinar
// Perfumes do catálogo (id precisa ser único)
const PERFUMES = [
  {id:9,nome:"Jean Paul Gaultier Le Beau Narcisse",fam:"Oriental",notas:"Bergamota, almíscar empoado, fava-tonka",ml:125,preco:670,cor:"#2f5fa8",foto:"le-beau-narcisse.jpg",desc:"Eau de Parfum masculino de perfil âmbar, almiscarado e amadeirado, quente e sedutor. O frasco tem a silhueta de um torso com lenço dourado.",topo:"Bergamota",coracao:"Almíscar empoado",fundo:"Fava-tonka"},
  {id:1,nome:"Rosa Noturna",fam:"Floral",notas:"Rosa, peônia, almíscar",ml:50,preco:189.9,cor:"#9c3d54",desc:"Floral envolvente para a noite, com rosa aveludada e fundo suave.",topo:"Pimenta rosa, bergamota",coracao:"Rosa, peônia",fundo:"Almíscar, âmbar claro"},
  {id:2,nome:"Jardim de Jasmim",fam:"Floral",notas:"Jasmim, flor de laranjeira, baunilha",ml:100,preco:259.9,cor:"#d9c8a8",desc:"Um buquê branco e cremoso, delicado e elegante para o dia a dia.",topo:"Pera, mandarina",coracao:"Jasmim, flor de laranjeira",fundo:"Baunilha, sândalo"},
  {id:3,nome:"Cedro & Brasa",fam:"Amadeirado",notas:"Cedro, vetiver, couro",ml:100,preco:329.9,cor:"#8a5a34",desc:"Amadeirado seco e marcante, com toque defumado de couro.",topo:"Cardamomo, pimenta-preta",coracao:"Cedro, vetiver",fundo:"Couro, fava-tonka"},
  {id:4,nome:"Floresta Úmida",fam:"Amadeirado",notas:"Patchouli, musgo, sândalo",ml:50,preco:219.9,cor:"#4f7a5a",desc:"Fresco e terroso, lembra uma caminhada na mata depois da chuva.",topo:"Folhas verdes, lima",coracao:"Patchouli, musgo",fundo:"Sândalo, terra úmida"},
  {id:5,nome:"Limão Siciliano",fam:"Cítrico",notas:"Limão, bergamota, gengibre",ml:100,preco:174.9,cor:"#d9c243",desc:"Cítrico vibrante e leve, ótimo para o calor e para o trabalho.",topo:"Limão siciliano, bergamota",coracao:"Gengibre, erva-doce",fundo:"Cedro branco, almíscar"},
  {id:6,nome:"Brisa do Mar",fam:"Cítrico",notas:"Toranja, sal marinho, alecrim",ml:100,preco:199.9,cor:"#5fa6c4",desc:"Aquático e salgado, com frescor de manhã na praia.",topo:"Toranja, sal marinho",coracao:"Alecrim, sálvia",fundo:"Madeira flutuante, âmbar"},
  {id:7,nome:"Âmbar Real",fam:"Oriental",notas:"Âmbar, incenso, especiarias",ml:50,preco:349.9,cor:"#b5651d",desc:"Oriental quente e intenso, com especiarias e incenso.",topo:"Canela, cardamomo",coracao:"Incenso, âmbar",fundo:"Resina, baunilha"},
  {id:8,nome:"Noite de Oud",fam:"Oriental",notas:"Oud, rosa turca, açafrão",ml:50,preco:429.9,cor:"#5b2a4e",desc:"Sofisticado e profundo, com oud e rosa sobre um fundo adocicado.",topo:"Açafrão, cardamomo",coracao:"Oud, rosa turca",fundo:"Patchouli, âmbar"}
];


/* 2. UTILITÁRIOS E ESTADO -------------------------------------------------- */
const $  = seletor => document.querySelector(seletor);
const $$ = seletor => document.querySelectorAll(seletor);
const brl = n => n.toLocaleString("pt-BR", {style:"currency", currency:"BRL"});
const soNumeros = texto => texto.replace(/\D/g, "");

const carrinho = {};     // { idDoPerfume: quantidade }
let filtro = "Todos";    // família selecionada no catálogo
let cepAtual = null;     // { cep, taxa, nome } do CEP digitado, ou null


/* 3. DESENHO DO FRASCO (SVG) ----------------------------------------------- */
function frasco(cor, k){
  return `<svg viewBox="0 0 120 150" aria-hidden="true">
    <defs>
      <linearGradient id="g${k}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${cor}" stop-opacity=".7"/>
        <stop offset="1" stop-color="${cor}"/>
      </linearGradient>
    </defs>
    <rect x="46" y="6" width="28" height="24" rx="3" fill="#a97c3a"/>
    <rect x="52" y="30" width="16" height="10" fill="#e6c77a"/>
    <rect x="18" y="40" width="84" height="102" rx="14" fill="#fff" fill-opacity=".1" stroke="#e6c77a" stroke-opacity=".7"/>
    <rect x="24" y="70" width="72" height="66" rx="9" fill="url(#g${k})"/>
    <rect x="28" y="48" width="8" height="84" rx="4" fill="#fff" fill-opacity=".55"/>
  </svg>`;
}


/* 4. CATÁLOGO: FILTROS, BUSCA E CARDS -------------------------------------- */

// Perfumes que passam pelo filtro e pela busca, já ordenados
function listarPerfumes(){
  const busca = $("#busca").value.trim().toLowerCase();
  const ordem = $("#ordem").value;

  const lista = PERFUMES.filter(p => {
    const familiaOk = filtro === "Todos" || p.fam === filtro;
    const buscaOk = !busca || (p.nome + " " + p.notas + " " + p.fam).toLowerCase().includes(busca);
    return familiaOk && buscaOk;
  });

  if(ordem === "menor") lista.sort((a, b) => a.preco - b.preco);
  if(ordem === "maior") lista.sort((a, b) => b.preco - a.preco);
  if(ordem === "nome")  lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return lista;
}

// Foto do perfume (se tiver) ou frasco desenhado
function visualPerfume(p, classe, k){
  if(p.foto){
    const altura = classe === "foto" ? 172 : 230;   // px: card e janela de detalhes
    return `<div class="${classe} com-foto"><img src="${p.foto}" alt="${p.nome}" loading="lazy" style="height:${altura}px;width:auto;max-width:100%;object-fit:contain"></div>`;
  }
  return `<div class="${classe}" style="background:${p.cor}33">${frasco(p.cor, k)}</div>`;
}

function htmlCard(p){
  return `
    <article class="card">
      ${visualPerfume(p, "foto", p.id)}
      <div class="info">
        <span class="fam">${p.fam}</span>
        <h3>${p.nome}</h3>
        <p class="notas">${p.notas}</p>
        <div class="preco"><strong>${brl(p.preco)}</strong><span>${p.ml} ml</span></div>
        <button class="ver" data-ver="${p.id}">Ver detalhes</button>
        <button class="add" data-id="${p.id}">Adicionar ao carrinho</button>
      </div>
    </article>`;
}

function mostrarCatalogo(){
  const familias = ["Todos", ...new Set(PERFUMES.map(p => p.fam))];
  $("#filtros").innerHTML = familias
    .map(f => `<button aria-pressed="${f === filtro}" data-f="${f}">${f}</button>`)
    .join("");

  $("#grade").innerHTML = listarPerfumes().map(htmlCard).join("");
  if(!$("#grade").children.length){
    $("#grade").innerHTML = '<p class="vazio">Nenhum perfume encontrado. Tente outra busca.</p>';
  }
}

function aoClicarNosFiltros(e){
  const familia = e.target.dataset.f;
  if(!familia) return;
  filtro = familia;
  mostrarCatalogo();
}

function aoClicarNoCatalogo(e){
  if(e.target.dataset.ver){
    abrirDetalhe(+e.target.dataset.ver);
    return;
  }
  const id = e.target.dataset.id;
  if(!id) return;
  adicionar(id);
  e.target.textContent = "Adicionado ✓";
  setTimeout(() => e.target.textContent = "Adicionar ao carrinho", 1100);
}


/* 5. DETALHE DO PERFUME ---------------------------------------------------- */
function abrirDetalhe(id){
  const p = PERFUMES.find(x => x.id === id);
  $("#detalheCorpo").innerHTML = `
    ${visualPerfume(p, "dfoto", "d" + p.id)}
    <div class="dinfo">
      <span class="fam">${p.fam}</span>
      <h3>${p.nome}</h3>
      <p>${p.desc}</p>
      <dl>
        <dt>Topo</dt><dd>${p.topo}</dd>
        <dt>Coração</dt><dd>${p.coracao}</dd>
        <dt>Fundo</dt><dd>${p.fundo}</dd>
      </dl>
      <div class="preco"><strong>${brl(p.preco)}</strong><span>${p.ml} ml</span></div>
      <button class="add" data-add="${p.id}">Adicionar ao carrinho</button>
    </div>`;
  const janela = $("#detalhe");
  janela.showModal ? janela.showModal() : janela.setAttribute("open", "");
}

function fecharDetalhe(){
  const janela = $("#detalhe");
  janela.close ? janela.close() : janela.removeAttribute("open");
}

function aoClicarNaJanela(e){
  const clicouFora = e.target === e.currentTarget;
  if(clicouFora || e.target.id === "dFechar") fecharDetalhe();
}

function aoClicarNoDetalhe(e){
  const id = e.target.dataset.add;
  if(!id) return;
  adicionar(id);
  fecharDetalhe();
}


/* 6. CARRINHO: CÁLCULO E EXIBIÇÃO ------------------------------------------ */

// Abrir e fechar a gaveta
function abrirCarrinho(aberto){
  const gaveta = $("#gaveta");
  // Antes de esconder a gaveta, tira o foco de dentro dela
  if(!aberto && gaveta.contains(document.activeElement)) $("#abrir").focus();

  gaveta.classList.toggle("on", aberto);
  $("#veu").classList.toggle("on", aberto);
  gaveta.toggleAttribute("inert", !aberto);   // fechada: não recebe foco nem aparece para leitores de tela
  if(aberto) $("#fechar").focus();
}

// Itens
function adicionar(id){
  carrinho[id] = (carrinho[id] || 0) + 1;
  atualizar();
}

function aoClicarNosItens(e){
  const id = e.target.dataset.id;
  const delta = e.target.dataset.d;
  if(!id) return;
  carrinho[id] += +delta;
  if(carrinho[id] <= 0) delete carrinho[id];
  atualizar();
}

// Guardar o carrinho no navegador (para não perder ao fechar o site)
function salvarCarrinho(){
  try{ localStorage.setItem("carrinhoPerfumes", JSON.stringify(carrinho)); }catch(e){}
}

function carregarCarrinho(){
  try{
    const salvo = JSON.parse(localStorage.getItem("carrinhoPerfumes") || "{}");
    for(const id in salvo){
      if(PERFUMES.some(p => p.id == id) && salvo[id] > 0) carrinho[id] = salvo[id];
    }
  }catch(e){}
}

// Cálculo do subtotal, da entrega e do total
function calcular(){
  const linhas = Object.entries(carrinho).map(([id, q]) => ({p: PERFUMES.find(x => x.id == id), q}));
  const sub = linhas.reduce((soma, l) => soma + l.p.preco * l.q, 0);

  let frete = 0;
  let txt = "Retirada grátis";
  if(tipoEntrega() === "entrega"){
    if(!cepAtual)                     txt = "Informe o CEP";
    else if(sub >= FRETE_GRATIS)      txt = "Grátis";
    else if(cepAtual.taxa === null)   txt = "A combinar";
    else { frete = cepAtual.taxa;     txt = brl(frete); }
  }
  return {linhas, sub, frete, txt, total: sub + frete};
}

function htmlItens(linhas){
  if(!linhas.length){
    return '<p class="vazio">Seu carrinho está vazio. Adicione um perfume para começar.</p>';
  }
  return linhas.map(({p, q}) => `
    <div class="item">
      <div>
        <strong>${p.nome}</strong>
        <small>${p.ml} ml · ${brl(p.preco)}</small>
        <div class="qtd">
          <button data-id="${p.id}" data-d="-1" aria-label="Diminuir">−</button>
          <span>${q}</span>
          <button data-id="${p.id}" data-d="1" aria-label="Aumentar">+</button>
        </div>
      </div>
      <strong>${brl(p.preco * q)}</strong>
    </div>`).join("");
}

// Atualiza tudo o que depende do carrinho
function atualizar(){
  salvarCarrinho();
  const c = calcular();
  const quantidade = c.linhas.reduce((soma, l) => soma + l.q, 0);

  $("#cont").textContent = quantidade;
  $("#itens").innerHTML = htmlItens(c.linhas);
  $("#form").classList.toggle("oculto", !c.linhas.length);
  $("#sub").textContent = brl(c.sub);
  $("#frete").textContent = c.linhas.length ? c.txt : "—";
  $("#tot").textContent = brl(c.total);
  $("#enviar").disabled = !c.linhas.length;
  atualizarTroco(c);

  const falta = FRETE_GRATIS - c.sub;
  const mostrarFalta = tipoEntrega() === "entrega" && c.linhas.length && falta > 0;
  $("#aviso").textContent = mostrarFalta ? `Faltam ${brl(falta)} para o frete grátis.` : "";
}


/* 7. ENTREGA: CEP ---------------------------------------------------------- */
const tipoEntrega = () => document.querySelector("input[name=tipo]:checked").value;

const faixaDoCep = cep => FAIXAS_CEP.find(f => +cep >= +soNumeros(f.de) && +cep <= +soNumeros(f.ate));

function aoMudarTipoEntrega(){
  $("#blocoEntrega").classList.toggle("oculto", tipoEntrega() !== "entrega");
  atualizar();
}

async function aoDigitarCep(e){
  const digitos = soNumeros(e.target.value).slice(0, 8);
  e.target.value = digitos.length > 5 ? digitos.slice(0, 5) + "-" + digitos.slice(5) : digitos;
  cepAtual = null;
  $("#msgCep").textContent = "";
  if(digitos.length < 8){ atualizar(); return; }

  // 1) Taxa pela faixa de CEP (funciona mesmo sem internet)
  const faixa = faixaDoCep(digitos);
  cepAtual = {cep: e.target.value, taxa: faixa ? faixa.taxa : null, nome: faixa ? faixa.nome : ""};
  $("#msgCep").textContent = faixa
    ? `Região de entrega: ${faixa.nome}`
    : "Esse CEP está fora das faixas fixas. A taxa será combinada na conversa.";
  atualizar();

  // 2) Endereço automático pelo ViaCEP
  try{
    const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`);
    const j = await resposta.json();
    if(soNumeros($("#cep").value) !== digitos) return;   // o cliente já mudou o CEP
    if(j.erro){
      cepAtual = null;
      $("#msgCep").textContent = "CEP não encontrado. Confira os números.";
      atualizar();
      return;
    }
    const campo = $("#endereco");
    if(!campo.value.trim()){
      campo.value = `${j.logradouro}, ${j.bairro}, ${j.localidade}/${j.uf}. Número e complemento: `;
    }
    $("#msgCep").textContent += ". Complete o número e o complemento no endereço.";
  }catch(erro){
    $("#msgCep").textContent += ". Não consegui buscar o endereço, digite-o abaixo.";
  }
}


/* 8. PAGAMENTO E TROCO ----------------------------------------------------- */
const pagamento = () => document.querySelector("input[name=pgto]:checked").value;
const precisaTroco = () => document.querySelector("input[name=troco]:checked").value === "sim";

// Aceita "100", "100,50", "100.50" e "1.000,50"
function lerValor(texto){
  texto = texto.replace(/[^\d.,]/g, "");
  if(texto.includes(",")) texto = texto.replace(/\./g, "").replace(",", ".");
  const n = parseFloat(texto);
  return isNaN(n) ? 0 : n;
}

function atualizarTroco(c){
  const dinheiro = pagamento() === "Dinheiro";
  const comTroco = dinheiro && precisaTroco();
  $("#blocoTroco").classList.toggle("oculto", !dinheiro);
  $("#blocoValor").classList.toggle("oculto", !comTroco);

  let mensagem = "";
  if(comTroco){
    const valor = lerValor($("#valorTroco").value);
    if(valor > 0 && valor < c.total){
      mensagem = `O valor precisa ser maior ou igual ao total (${brl(c.total)}).`;
    }else if(valor > 0){
      mensagem = `Troco a receber: ${brl(valor - c.total)}`;
      if(c.txt === "A combinar") mensagem += " (sem a taxa de entrega, que será combinada)";
    }
  }
  $("#msgTroco").textContent = mensagem;
}

// Texto do pagamento para a mensagem. Retorna null se houver erro (e avisa o cliente).
function descreverPagamento(total){
  if(pagamento() !== "Dinheiro") return pagamento();
  if(!precisaTroco()) return "Dinheiro — não precisa de troco";

  const valor = lerValor($("#valorTroco").value);
  if(valor <= 0){
    avisar("Informe para quanto você precisa de troco.", "#valorTroco");
    return null;
  }
  if(valor < total){
    avisar(`O valor do troco precisa ser maior ou igual ao total (${brl(total)}).`, "#valorTroco");
    return null;
  }
  return valor > total
    ? `Dinheiro — troco para ${brl(valor)} (troco de ${brl(valor - total)})`
    : "Dinheiro — valor exato, sem troco";
}


/* 9. ENVIO DO PEDIDO PARA O WHATSAPP --------------------------------------- */
function avisar(mensagem, campo){
  $("#aviso").textContent = mensagem;
  $(campo).focus();
}

function montarMensagem(c, nome, endereco, textoPagamento){
  let t = `Olá, ${LOJA}! Quero fazer um pedido:\n\n`;
  c.linhas.forEach(({p, q}) => t += `• ${q}x ${p.nome} (${p.ml} ml) — ${brl(p.preco * q)}\n`);
  t += `\nSubtotal: ${brl(c.sub)}\n`;

  if(tipoEntrega() === "entrega"){
    const regiao = cepAtual.nome ? " – " + cepAtual.nome : "";
    t += `Entrega (CEP ${cepAtual.cep}${regiao}): ${c.txt}\nEndereço: ${endereco}\n`;
  }else{
    t += "Retirada na loja\n";
  }

  t += `*Total: ${brl(c.total)}*\nPagamento: ${textoPagamento}\nNome: ${nome}`;
  return t;
}

function enviarPedido(){
  const c = calcular();
  const nome = $("#nome").value.trim();
  const endereco = $("#endereco").value.trim();
  const entrega = tipoEntrega() === "entrega";

  if(!nome)                return avisar("Informe seu nome para enviar o pedido.", "#nome");
  if(entrega && !cepAtual) return avisar("Informe um CEP válido para a entrega.", "#cep");
  if(entrega && !endereco) return avisar("Informe o endereço para a entrega.", "#endereco");

  const textoPagamento = descreverPagamento(c.total);
  if(textoPagamento === null) return;

  const mensagem = montarMensagem(c, nome, endereco, textoPagamento);
  window.open(`https://wa.me/${NUMERO}?text=${encodeURIComponent(mensagem)}`, "_blank");
}


/* 10. EVENTOS -------------------------------------------------------------- */
function ligarEventos(){
  // Catálogo
  $("#filtros").addEventListener("click", aoClicarNosFiltros);
  $("#grade").addEventListener("click", aoClicarNoCatalogo);
  $("#busca").addEventListener("input", mostrarCatalogo);
  $("#ordem").addEventListener("change", mostrarCatalogo);

  // Janela de detalhes
  $("#detalhe").addEventListener("click", aoClicarNaJanela);
  $("#detalheCorpo").addEventListener("click", aoClicarNoDetalhe);

  // Gaveta do carrinho
  $("#abrir").addEventListener("click", () => abrirCarrinho(true));
  $("#fechar").addEventListener("click", () => abrirCarrinho(false));
  $("#veu").addEventListener("click", () => abrirCarrinho(false));
  document.addEventListener("keydown", e => { if(e.key === "Escape") abrirCarrinho(false); });
  $("#itens").addEventListener("click", aoClicarNosItens);

  // Entrega
  $$("input[name=tipo]").forEach(r => r.addEventListener("change", aoMudarTipoEntrega));
  $("#cep").addEventListener("input", aoDigitarCep);

  // Pagamento
  $$("input[name=pgto], input[name=troco]").forEach(r => r.addEventListener("change", atualizar));
  $("#valorTroco").addEventListener("input", atualizar);

  // Envio
  $("#enviar").addEventListener("click", enviarPedido);
}


/* 11. INÍCIO --------------------------------------------------------------- */
function iniciar(){
  $("#heroArte").innerHTML = frasco("#c9a24b", "h");
  $$("[data-frete]").forEach(el => el.textContent = brl(FRETE_GRATIS));
  $("#zapFlut").href = `https://wa.me/${NUMERO}?text=${encodeURIComponent("Olá! Vim pelo site e gostaria de tirar uma dúvida.")}`;

  ligarEventos();
  carregarCarrinho();
  mostrarCatalogo();
  atualizar();
}

iniciar();
