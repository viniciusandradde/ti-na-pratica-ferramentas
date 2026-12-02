/* Mapa de Processo · TI na Prática
   App instalável (PWA) para mapear um processo de ponta a ponta pela Metodologia VSA.
   Os mapeamentos ficam guardados no próprio aparelho (IndexedDB) e o app abre sem internet. */
"use strict";

const VERSAO_APP = "1.3.1";
const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v4"/><path d="M8 21h8"/></svg>';
const SITUACOES = ["Rascunho", "Em análise", "Concluído"];
const P4 = [["sabe","Quem faz essa etapa sabe que o pedido chegou?"],["prazo","Tem prazo combinado?"],["substituto","Tem alguém que faz quando essa pessoa não está?"],["completo","O pedido chega com tudo de que a pessoa precisa para decidir?"]];
const SINAIS = [["dia","Tem dia e hora certos"],["passos","Os passos são sempre os mesmos"],["lugares","Os dados vêm dos mesmos lugares"],["decisao","Não pede decisão no meio"]];

/* ---------- Modelo ---------- */
const ROW = {
  sintomas:()=>({texto:"",marca:"",fonte:""}),
  etapas:()=>({nome:"",quem:"",ferramenta:"",trab:{v:"",u:"min"},espera:{v:"",u:"dias"},volta:"",obs:"",setor_exec:"",passa_para:"",volta_depois:true}),
  causas:()=>({texto:"",tipo:"",confirmar:""}),
  tarefas:()=>({texto:"",tempo:"",sinais:{dia:false,passos:false,lugares:false,decisao:false},folha:false,decisao:"",valida:""}),
  melhorias:()=>({texto:"",g:"3",u:"3",t:"3"}),
  indicadores:()=>({nome:"",hoje:"",como:"",meta:"",prazo:""}),
  plano:()=>({oque:"",porque:"",onde:"",quando:"",quem:"",como:"",quanto:""})
};
function novoId(){ return "m-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,7); }
function novo(){
  const agora = new Date().toISOString();
  return {v:2,id:novoId(),exemplo:false,situacao:"Rascunho",criado_em:agora,atualizado_em:agora,empresa_id:null,setor_id:null,versao:0,alterado:true,
    escopo:{processo:"",area:"",dono:"",cliente:"",gatilho:"",entrega:"",volume:"",fora:"",mapeado_por:"",data:hojeBR()},
    sintomas:[ROW.sintomas()], etapas:[ROW.etapas(),ROW.etapas()],
    perguntas:Object.fromEntries(P4.map(([k])=>[k,{r:"",nota:""}])),
    problema:{texto:"",custo:""}, causas:[ROW.causas()], tarefas:[ROW.tarefas()], melhorias:[ROW.melhorias()],
    indicadores:[ROW.indicadores()], plano:[ROW.plano()],
    riscos:{dados:"",nunca:"",riscos:"",dono:"",planob:""}, pendencias:{perguntas:"",proximos:""}};
}
/* Completa um registro antigo ou importado com os campos que faltarem. */
function normalizar(r){
  const base = novo(), o = Object.assign(base, JSON.parse(JSON.stringify(r || {})));
  for(const k of ["escopo","problema","riscos","pendencias"]) o[k] = Object.assign(novo()[k], o[k] || {});
  o.perguntas = Object.assign(novo().perguntas, o.perguntas || {});
  for(const k of Object.keys(ROW)){ if(!Array.isArray(o[k]) || !o[k].length) o[k] = [ROW[k]()]; else o[k] = o[k].map(x=>Object.assign(ROW[k](), x)); }
  o.tarefas.forEach(t=> t.sinais = Object.assign(ROW.tarefas().sinais, t.sinais || {}));
  if(!SITUACOES.includes(o.situacao)) o.situacao = "Rascunho";
  if(!Array.isArray(o.analises)) o.analises = [];
  if(typeof o.contexto_sistema !== "string") o.contexto_sistema = "";
  if(typeof o.escopo.empresa !== "string") o.escopo.empresa = "";
  return o;
}
function exemplo(){
  const e = novo(); e.exemplo = true;
  e.escopo = {processo:"Compra de equipamento para funcionário novo",area:"Compras",dono:"Gerente administrativo",cliente:"O funcionário novo e o gestor dele",
    gatilho:"O gestor pede um notebook para um vendedor que entra na semana que vem",entrega:"O notebook configurado na mesa do vendedor",
    volume:"Cerca de 6 pedidos por mês",fora:"Compra de material de escritório e de estoque",mapeado_por:"Equipe de compras",data:hojeBR()};
  e.sintomas = [
    {texto:"Vendedor novo começa sem notebook e fica dois dias sem acesso ao sistema",marca:"Evidência",fonte:"Queixa de três gestores comerciais"},
    {texto:"Ninguém sabe em que ponto o pedido está",marca:"Evidência",fonte:"Não existe lista única de pedidos"},
    {texto:"O pedido demora quase duas semanas",marca:"Medido",fonte:"Datas dos últimos seis pedidos no e-mail"}];
  e.etapas = [
    {nome:"Pedir",quem:"Gestor da área",ferramenta:"E-mail",trab:{v:"15",u:"min"},espera:{v:"1",u:"dias"},volta:"",obs:""},
    {nome:"Conferir",quem:"Compras",ferramenta:"Planilha de pedidos",trab:{v:"20",u:"min"},espera:{v:"1",u:"dias"},volta:"Volta para Pedir quando falta a cotação (1 em cada 3)",obs:""},
    {nome:"Aprovar",quem:"Diretor",ferramenta:"E-mail",trab:{v:"5",u:"min"},espera:{v:"7",u:"dias"},volta:"",obs:"O pedido chega no meio de todos os e-mails"},
    {nome:"Comprar",quem:"Compras",ferramenta:"Portal do fornecedor",trab:{v:"30",u:"min"},espera:{v:"3",u:"dias"},volta:"",obs:"Prazo de entrega do fornecedor"},
    {nome:"Receber",quem:"Almoxarifado",ferramenta:"Nota fiscal",trab:{v:"15",u:"min"},espera:{v:"1",u:"dias"},volta:"",obs:""},
    {nome:"Entregar",quem:"TI",ferramenta:"Checklist de configuração",trab:{v:"1",u:"h"},espera:{v:"0",u:"dias"},volta:"",obs:""}];
  e.perguntas = {sabe:{r:"Não",nota:"O pedido chega por e-mail, no meio de todos os outros"},prazo:{r:"Não",nota:""},
    substituto:{r:"Não",nota:"Quando o diretor viaja, tudo espera"},completo:{r:"Às vezes",nota:"Às vezes falta a cotação"}};
  e.problema = {texto:"O vendedor novo fica até dois dias sem trabalhar no sistema e o gestor gasta tempo cobrando o pedido.",custo:"Dois dias de vendedor parado por contratação (estimativa)"};
  e.causas = [
    {texto:"Quem aprova não fica sabendo que o pedido chegou",tipo:"Fato",confirmar:"Já confirmado com o diretor"},
    {texto:"Não há prazo combinado para aprovar",tipo:"Fato",confirmar:""},
    {texto:"Não há substituto para aprovar",tipo:"Suspeita",confirmar:"Ver a política de alçadas com o financeiro"},
    {texto:"O pedido chega sem a cotação",tipo:"Suspeita",confirmar:"Contar nos próximos dez pedidos"}];
  e.tarefas = [
    {texto:"Avisar o diretor de que há pedido para aprovar e lembrar se passar do prazo",tempo:"1 h",sinais:{dia:true,passos:true,lugares:true,decisao:true},folha:true,decisao:"Automação sem IA",valida:"O diretor continua decidindo; a ferramenta só avisa"},
    {texto:"Decidir se a compra é necessária",tempo:"10 min",sinais:{dia:false,passos:false,lugares:true,decisao:false},folha:false,decisao:"Fica com a pessoa",valida:""}];
  e.melhorias = [
    {texto:"Aviso automático para quem aprova e lembrete se passar do prazo",g:"4",u:"4",t:"4"},
    {texto:"Horário fixo no dia para aprovar",g:"3",u:"3",t:"3"},
    {texto:"Substituto para aprovar quando o diretor não está",g:"4",u:"2",t:"3"},
    {texto:"Lista do que o pedido precisa trazer (com a cotação)",g:"3",u:"3",t:"2"}];
  e.indicadores = [
    {nome:"Tempo total do pedido à entrega",hoje:"13 dias",como:"Data do pedido e data da entrega, por pedido",meta:"7 dias",prazo:"60 dias"},
    {nome:"Espera antes de aprovar",hoje:"7 dias",como:"Data da conferência e data da aprovação",meta:"1 dia",prazo:"30 dias"}];
  e.plano = [{oque:"Ligar o aviso automático do pedido conferido",porque:"Tirar a maior espera do processo",onde:"Planilha de pedidos e e-mail do diretor",quando:"Próximas duas semanas",quem:"Compras com a TI",como:"Regra em ferramenta de automação, testada com pedido de teste",quanto:"Sem custo novo"}];
  e.riscos = {dados:"Nome do funcionário, cargo, valor da compra",nunca:"Dados pessoais além do nome; nada de salário",riscos:"Pedido feito por fora da planilha não gera aviso",dono:"Gerente administrativo",planob:"Se o aviso falhar, compras liga para o diretor no horário fixo"};
  e.pendencias = {perguntas:"Quem aprova quando o diretor está de férias?\nQuantos pedidos chegam sem cotação?",proximos:"Medir os dois indicadores por quatro semanas\nConfirmar as duas causas suspeitas\nTestar o aviso com um pedido de teste"};
  return e;
}

/* ---------- Utilidades ---------- */
function hojeBR(){ return new Date().toLocaleDateString("pt-BR"); }
function esc(s){ return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function num(v){ const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : 0; }
function minutos(t){ const n = num(t && t.v); return t && t.u === "h" ? n*60 : t && t.u === "dias" ? n*1440 : n; }
function fmt(min){
  if(!min) return "0";
  const r = x => (Math.round(x*10)/10).toLocaleString("pt-BR");
  if(min >= 1440) return r(min/1440) + (min/1440 === 1 ? " dia" : " dias");
  if(min >= 60) return r(min/60) + " h";
  return r(min) + " min";
}
function slug(s){ return (s||"processo").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,50) || "processo"; }
function quando(iso){ try{ return new Date(iso).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"}); }catch(e){ return ""; } }
function toast(t){ const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(()=> el.hidden = true, 4500); }
function $(s){ return document.querySelector(s); }
function sel(path){ return document.querySelector('[data-path="'+CSS.escape(path)+'"]'); }

/* ---------- Armazenamento no aparelho (IndexedDB, com reserva no localStorage) ---------- */
const STORES = ["mapeamentos","empresas","setores","versoes","fontes","meta"];
const Store = {
  db:null, reserva:false,
  abrir(){
    return new Promise(res=>{
      if(!("indexedDB" in window)){ this.reserva = true; return res(); }
      const r = indexedDB.open("ti-na-pratica-mapas", 1);
      r.onupgradeneeded = () => { for(const s of STORES){ if(!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, s === "meta" ? undefined : {keyPath:"id"}); } };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => { this.reserva = true; res(); };
    });
  },
  _req(store, modo, fn){
    return new Promise((res,rej)=>{ const tx = this.db.transaction(store, modo), q = fn(tx.objectStore(store)); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
  },
  _ls(s){ try{ return JSON.parse(localStorage.getItem("tnp-"+s) || "{}"); }catch(e){ return {}; } },
  _lsSalvar(s,o){ try{ localStorage.setItem("tnp-"+s, JSON.stringify(o)); }catch(e){ throw new Error("Sem espaço no aparelho"); } },
  async todos(s){ if(this.reserva) return Object.values(this._ls(s)); return (await this._req(s,"readonly",o=>o.getAll())) || []; },
  async um(s,id){ if(!id) return undefined; if(this.reserva) return this._ls(s)[id]; return this._req(s,"readonly",o=>o.get(id)); },
  async salvar(s,obj){ if(this.reserva){ const o = this._ls(s); o[obj.id] = obj; return this._lsSalvar(s,o); } return this._req(s,"readwrite",o=>o.put(obj)); },
  async apagar(s,id){ if(this.reserva){ const o = this._ls(s); delete o[id]; return this._lsSalvar(s,o); } return this._req(s,"readwrite",o=>o.delete(id)); },
  async meta(k, v){
    if(this.reserva){ const o = this._ls("meta"); if(v === undefined) return o[k]; o[k] = v; return this._lsSalvar("meta",o); }
    if(v === undefined) return this._req("meta","readonly",o=>o.get(k));
    return this._req("meta","readwrite",o=>o.put(v,k));
  }
};

/* ---------- Estado da tela ---------- */
let S = null, VERS = [], FONTE = null, cur = 0, timer = null, salvando = Promise.resolve();
let EMPRESAS = [], SETORES = [], instalar = null, busca = "", verVersao = null, iaOcupada = false;
const TIPOS_VERSAO = ["Como é hoje (AS-IS)","Como deve ser (TO-BE)","Como ficou (depois de implantar)","Revisão"];
async function carregarPastas(){
  EMPRESAS = (await Store.todos("empresas")).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
  SETORES = (await Store.todos("setores")).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
}
const empresaDe = id => EMPRESAS.find(e=>e.id === id);
const setorDe = id => SETORES.find(s=>s.id === id);
/* ---------- Campos ---------- */
function get(path){ return path.split(".").reduce((o,k)=> o==null ? undefined : o[k], S); }
function set(path,val){ const ks = path.split("."); let o = S; for(let i=0;i<ks.length-1;i++) o = o[ks[i]]; o[ks[ks.length-1]] = val; }
function F(path,label,o={}){
  const v = get(path) ?? "", id = "f_" + path.replace(/\./g,"_"), comMic = o.type !== "select" && o.mic !== false;
  let c;
  if(o.type === "area") c = `<textarea id="${id}" data-path="${path}" rows="${o.rows||3}" placeholder="${esc(o.ph||"")}">${esc(v)}</textarea>`;
  else if(o.type === "select") c = `<select id="${id}" data-path="${path}">${o.options.map(op=>`<option value="${esc(op)}"${op===v?" selected":""}>${esc((o.rotulos && o.rotulos[op]) || op || "Escolha…")}</option>`).join("")}</select>`;
  else c = `<input id="${id}" type="text" data-path="${path}" value="${esc(v)}" placeholder="${esc(o.ph||"")}" enterkeyhint="next">`;
  const mic = comMic ? `<button type="button" class="mic" data-mic="${path}" aria-label="Ditar: ${esc(label)}" title="Ditar por voz">${MIC}</button>` : "";
  return `<div class="fld ${o.cls||""}"><label class="lab" for="${id}">${esc(label)}${o.hint?`<small>${esc(o.hint)}</small>`:""}</label><div class="ctl${comMic?" has-mic":""}">${c}${mic}</div><div class="partial" data-partial="${path}"></div></div>`;
}
function T(path,label,hint){
  const t = get(path) || {v:"",u:"min"}, id = "f_"+path.replace(/\./g,"_");
  return `<div class="fld"><label class="lab" for="${id}">${esc(label)}${hint?`<small>${esc(hint)}</small>`:""}</label><div class="tempo ctl"><input id="${id}" type="text" inputmode="decimal" data-path="${path}.v" value="${esc(t.v)}" placeholder="0"><select data-path="${path}.u" aria-label="Unidade de ${esc(label)}">${["min","h","dias"].map(u=>`<option${u===t.u?" selected":""}>${u}</option>`).join("")}</select></div></div>`;
}
function rowHead(list,i,titulo,extra="",mover=false){
  const n = S[list].length;
  const mv = mover ? `<span class="mv"><button type="button" class="btn sm ghost" data-act="up" data-list="${list}" data-i="${i}" aria-label="Subir etapa ${i+1}"${i===0?" disabled":""}>↑</button><button type="button" class="btn sm ghost" data-act="down" data-list="${list}" data-i="${i}" aria-label="Descer etapa ${i+1}"${i===n-1?" disabled":""}>↓</button></span>` : "";
  return `<div class="row-h"><span class="idx">${i+1}</span><strong>${esc(titulo||"Sem nome")}</strong>${extra}${mv}<button type="button" class="btn sm ghost" data-act="rm" data-list="${list}" data-i="${i}" aria-label="Remover item ${i+1}">Remover</button></div>`;
}
function addBtn(list,txt){ return `<button type="button" class="btn sm add" data-act="add" data-list="${list}">+ ${esc(txt)}</button>`; }
function head(eyebrow,titulo,texto){ return `<div class="sec-h"><span class="eyebrow">${esc(eyebrow)}</span><h2>${esc(titulo)}</h2><p>${esc(texto)}</p></div>`; }

/* ---------- Cálculos ---------- */
function calc(m = S){
  const et = m.etapas.map((e,i)=>({i,nome:e.nome,quem:e.quem,trab:minutos(e.trab),esp:minutos(e.espera),volta:e.volta}));
  const trab = et.reduce((a,e)=>a+e.trab,0), esp = et.reduce((a,e)=>a+e.esp,0), total = trab+esp;
  let g = -1, max = 0; et.forEach(e=>{ if(e.esp > max){ max = e.esp; g = e.i; } });
  const gut = m.melhorias.map((x,i)=>({i,texto:x.texto,pts:num(x.g)*num(x.u)*num(x.t)})).filter(x=>x.texto.trim()).sort((a,b)=>b.pts-a.pts);
  const cand = m.tarefas.map((t,i)=>({i,t,s:SINAIS.filter(([k])=>t.sinais[k]).length})).filter(x=>x.t.texto.trim()).sort((a,b)=>b.s-a.s)[0];
  return {et,trab,esp,total,g,max,gut,cand,pctEsp: total ? Math.round(esp/total*100) : 0};
}
function progresso(m){ const num = SECS.filter(s=>!s.sigla); return Math.round(num.filter(s=>s.feito(m)).length/num.length*100); }

/* ---------- Seções ---------- */
const SECS = [
 {grp:"Diagnosticar",nome:"Processo e escopo",feito:m=>!!m.escopo.processo.trim(),r:()=>head("Diagnosticar · 1","Processo e escopo","Onde o processo começa, onde termina e para quem ele entrega. Mapeie o processo como ele é hoje, não como deveria ser.")+
   `<div class="card"><div class="grid2">${F("escopo.processo","Nome do processo",{ph:"Ex.: compra de equipamento"})}${pastaSel()}${F("escopo.dono","Dono do processo",{hint:"Quem responde pelo resultado"})}${F("escopo.cliente","Cliente do processo",{hint:"Para quem a entrega é feita"})}</div>
   <div class="grid2">${F("escopo.gatilho","Onde começa",{type:"area",rows:2,hint:"O fato que dispara o processo"})}${F("escopo.entrega","Onde termina",{type:"area",rows:2,hint:"A entrega final, que o cliente reconhece"})}</div>
   <div class="grid3">${F("escopo.volume","Volume",{ph:"Ex.: 60 por semana"})}${F("escopo.mapeado_por","Mapeado por")}${F("escopo.data","Data do mapeamento",{mic:false})}</div>
   ${F("escopo.fora","Fora do escopo",{type:"area",rows:2,hint:"O que parece parte do processo, mas não entra agora"})}
   ${F("situacao","Situação do mapeamento",{type:"select",options:SITUACOES})}</div>`},
 {grp:"Diagnosticar",nome:"Sintomas",feito:m=>m.sintomas.some(s=>s.texto.trim()),r:()=>head("Diagnosticar · 2","Sintomas","O que se vê no dia a dia. Marque cada um: evidência (alguém viu ou contou), medido (tem número) ou hipótese (ainda é suspeita).")+
   `<div class="stack">${S.sintomas.map((s,i)=>`<div class="row">${rowHead("sintomas",i,s.texto)}${F(`sintomas.${i}.texto`,"Sintoma",{type:"area",rows:2})}<div class="grid2">${F(`sintomas.${i}.marca`,"Marca",{type:"select",options:["","Evidência","Medido","Hipótese"]})}${F(`sintomas.${i}.fonte`,"De onde veio",{ph:"Quem contou, que relatório"})}</div></div>`).join("")}${addBtn("sintomas","Sintoma")}</div>`},
 {grp:"Diagnosticar",nome:"Mapa de ponta a ponta",feito:m=>m.etapas.filter(e=>e.nome.trim()).length>=2,r:()=>head("Diagnosticar · 3","Mapa de ponta a ponta","Uma caixa por etapa, com um verbo. Anote quanto cada caixa trabalha e quanto o pedido espera até a próxima começar. A espera fica entre as caixas.")+
   `<div class="card"><div class="flow-wrap" id="mapaVis"></div><div class="kpis" id="mapaKpi"></div><p class="nota" id="mapaNota"></p></div>
   <div class="stack" style="margin-top:14px">${S.etapas.map((e,i)=>`<div class="row" data-etapa="${i}">${rowHead("etapas",i,e.nome,`<span class="tag" data-gtag="${i}" hidden>Maior espera</span>`,true)}<div class="grid3">${F(`etapas.${i}.nome`,"Etapa",{ph:"Verbo: pedir, conferir…"})}${F(`etapas.${i}.quem`,"Quem faz")}${F(`etapas.${i}.ferramenta`,"Sistema ou ferramenta",{ph:"E-mail, planilha, sistema"})}</div>
     <div class="grid2">${T(`etapas.${i}.trab`,"Tempo de trabalho","Mão na massa, por pedido")}${T(`etapas.${i}.espera`,"Espera até a próxima etapa","Tempo parado, sem ninguém trabalhar")}</div>
     <div class="grid2">${F(`etapas.${i}.volta`,"Volta ou retrabalho",{ph:"Para qual etapa volta e com que frequência"})}${F(`etapas.${i}.obs`,"Observação")}</div>${S.empresa_id ? F(`etapas.${i}.setor_exec`,"Setor que executa",{type:"select",options:[""].concat(SETORES.filter(s=>s.empresa_id===S.empresa_id).map(s=>s.id)),rotulos:Object.fromEntries([["","O setor deste mapeamento"]].concat(SETORES.map(s=>[s.id,s.nome])))}) : ""}${e.passa_para ? `<p class="hint">Depois desta etapa, passa para outro setor (vínculo na aba Fluxograma).</p>` : ""}</div>`).join("")}${addBtn("etapas","Etapa")}</div>`},
 {grp:"Diagnosticar",nome:"Fluxograma",sigla:"F",feito:m=>!!m.fluxo_xml,r:()=>telaFluxo()},
 {grp:"Diagnosticar",nome:"Dados do sistema",sigla:"S",feito:m=>!!m.fonte_id,r:()=>telaDados()},
 {grp:"Diagnosticar",nome:"Onde trava",feito:m=>P4.some(([k])=>m.perguntas[k].r),r:()=>{const c = calc(); const g = c.g>=0 ? S.etapas[c.g] : null;
   return head("Diagnosticar · 4","Onde o processo trava","A etapa que atrasa todas as outras é a de maior espera, não a de maior trabalho. Faça as quatro perguntas para ela.")+
   `<div class="card"><p style="margin:0">${g ? `Maior espera: <span class="tag">${esc(g.nome||"Etapa "+(c.g+1))}</span> com <b>${esc(fmt(c.max))}</b> parado, contra ${esc(fmt(minutos(g.trab)))} de trabalho.` : `<span class="vazio">Preencha os tempos de espera no mapa para achar a etapa que trava.</span>`}</p>
   ${P4.map(([k,q])=>`<div class="grid2">${F(`perguntas.${k}.r`,q,{type:"select",options:["","Sim","Não","Às vezes"]})}${F(`perguntas.${k}.nota`,"O que se viu")}</div>`).join("")}</div>`}},
 {grp:"Diagnosticar",nome:"Problema e causas",feito:m=>!!m.problema.texto.trim(),r:()=>head("Diagnosticar · 5","Problema e causas","Sintoma é o que se vê; problema é quanto custa e para quem; causa é o porquê. Marque cada causa como fato ou suspeita e diga como confirmar.")+
   `<div class="card">${F("problema.texto","Problema",{type:"area",rows:3,hint:"Quanto custa e para quem"})}${F("problema.custo","Custo ou impacto estimado",{ph:"Horas, dinheiro, prazo, risco"})}</div>
   <div class="stack" style="margin-top:14px">${S.causas.map((c,i)=>`<div class="row">${rowHead("causas",i,c.texto)}${F(`causas.${i}.texto`,"Causa provável",{type:"area",rows:2})}<div class="grid2">${F(`causas.${i}.tipo`,"Fato ou suspeita",{type:"select",options:["","Fato","Suspeita"]})}${F(`causas.${i}.confirmar`,"Como confirmar")}</div></div>`).join("")}${addBtn("causas","Causa")}</div>`},
 {grp:"Diagnosticar",nome:"O que vai para a máquina",feito:m=>m.tarefas.some(t=>t.decisao),r:()=>head("Diagnosticar · 6","O que vai para a máquina","Para cada tarefa que se repete, veja os quatro sinais e o teste da folha. Depois decida: IA de uso geral, automação sem IA ou fica com a pessoa. Arrume o processo antes: automatizar um processo errado é errar mais rápido.")+
   `<div class="card"><div id="candidata"></div></div><div class="stack" style="margin-top:14px">${S.tarefas.map((t,i)=>`<div class="row">${rowHead("tarefas",i,t.texto)}<div class="grid2">${F(`tarefas.${i}.texto`,"Tarefa")}${F(`tarefas.${i}.tempo`,"Tempo por semana",{ph:"Ex.: 3 h"})}</div>
     <div class="checks" role="group" aria-label="Quatro sinais">${SINAIS.map(([k,l])=>`<label><input type="checkbox" data-path="tarefas.${i}.sinais.${k}"${t.sinais[k]?" checked":""}>${l}</label>`).join("")}<label><input type="checkbox" data-path="tarefas.${i}.folha"${t.folha?" checked":""}>Passa no teste da folha</label></div>
     <div class="grid2">${F(`tarefas.${i}.decisao`,"Decisão",{type:"select",options:["","IA de uso geral","Automação sem IA","IA e automação","Fica com a pessoa"]})}${F(`tarefas.${i}.valida`,"Onde uma pessoa valida",{ph:"Antes de o resultado seguir"})}</div></div>`).join("")}${addBtn("tarefas","Tarefa")}</div>`},
 {grp:"Especificar",nome:"Prioridades (GUT)",feito:m=>m.melhorias.some(x=>x.texto.trim()),r:()=>head("Especificar · 7","Prioridades (matriz GUT)","Dê três notas de 1 a 5 a cada melhoria e multiplique. Gravidade: quanto dói se não fizer. Urgência: quanto tempo há. Tendência: piora se esperar? A nota vale mais quando a equipe dá junto.")+
   `<div class="card"><h3 style="font-size:16px">Ordem pela nota</h3><ol class="rank" id="gutRank"></ol></div><div class="stack" style="margin-top:14px">${S.melhorias.map((m,i)=>`<div class="row">${rowHead("melhorias",i,m.texto)}${F(`melhorias.${i}.texto`,"Melhoria")}<div class="grid3">${["g","u","t"].map(k=>F(`melhorias.${i}.${k}`,{g:"Gravidade",u:"Urgência",t:"Tendência"}[k],{type:"select",options:["1","2","3","4","5"]})).join("")}</div></div>`).join("")}${addBtn("melhorias","Melhoria")}</div>`},
 {grp:"Especificar",nome:"Linha de base",feito:m=>m.indicadores.some(x=>x.hoje.trim()),r:()=>head("Especificar · 8","Linha de base","O valor de hoje de cada indicador. Sem ele, não há como mostrar que melhorou. Se ninguém mede, medir por quatro semanas é o primeiro passo.")+
   `<div class="stack">${S.indicadores.map((x,i)=>`<div class="row">${rowHead("indicadores",i,x.nome)}<div class="grid2">${F(`indicadores.${i}.nome`,"Indicador")}${F(`indicadores.${i}.como`,"Como mede")}</div><div class="grid3">${F(`indicadores.${i}.hoje`,"Valor de hoje")}${F(`indicadores.${i}.meta`,"Meta")}${F(`indicadores.${i}.prazo`,"Prazo")}</div></div>`).join("")}${addBtn("indicadores","Indicador")}</div>`},
 {grp:"Desenhar",nome:"Plano de ação (5W2H)",feito:m=>m.plano.some(p=>p.oque.trim()),r:()=>head("Desenhar · 9","Plano de ação (5W2H)","O quê, por quê, onde, quando, quem, como e quanto. Uma linha por ação, com dono e prazo.")+
   `<div class="stack">${S.plano.map((p,i)=>`<div class="row">${rowHead("plano",i,p.oque)}<div class="grid2">${F(`plano.${i}.oque`,"O quê")}${F(`plano.${i}.porque`,"Por quê")}</div><div class="grid3">${F(`plano.${i}.onde`,"Onde")}${F(`plano.${i}.quando`,"Quando")}${F(`plano.${i}.quem`,"Quem")}</div><div class="grid2">${F(`plano.${i}.como`,"Como")}${F(`plano.${i}.quanto`,"Quanto custa")}</div></div>`).join("")}${addBtn("plano","Ação")}</div>`},
 {grp:"Desenhar",nome:"Dados, riscos e dono",feito:m=>!!m.riscos.dono.trim(),r:()=>head("Desenhar · 10","Dados, riscos e dono","Que dados o processo usa, o que nunca entra numa IA, o que pode dar errado, quem responde pela solução e o que fazer se ela falhar.")+
   `<div class="card"><div class="grid2">${F("riscos.dados","Dados que o processo usa",{type:"area",rows:3})}${F("riscos.nunca","O que nunca entra numa IA",{type:"area",rows:3,hint:"Dados pessoais, de clientes, credenciais"})}</div>${F("riscos.riscos","Riscos e limites",{type:"area",rows:3})}<div class="grid2">${F("riscos.dono","Dono da solução")}${F("riscos.planob","Plano B se falhar")}</div></div>`},
 {grp:"Fechar",nome:"Pendências e próximos passos",feito:m=>!!m.pendencias.proximos.trim(),r:()=>head("Fechar · 11","Pendências e próximos passos","O que ainda precisa ser confirmado antes de mexer, e os próximos passos, um por linha.")+
   `<div class="card">${F("pendencias.perguntas","Perguntas e evidências pendentes",{type:"area",rows:4,hint:"Uma por linha"})}${F("pendencias.proximos","Próximos passos",{type:"area",rows:4,hint:"Um por linha"})}</div>`},
 {grp:"Fechar",nome:"Versões",sigla:"V",feito:m=>m.versao>0,r:()=>telaVersoes()},
 {grp:"Fechar",nome:"Relatório",sigla:"R",feito:()=>false,r:()=>head("Relatório","Relatório do mapeamento","O resumo da versão de trabalho, com o logo do TI na Prática e o histórico de versões. Imprima ou salve em PDF pela impressão do aparelho, compartilhe ou baixe o arquivo.")+
   `<div class="acts" style="margin-bottom:14px"><button class="btn pri" type="button" data-act="imprimir">Imprimir ou salvar em PDF</button><button class="btn" type="button" data-act="compartilhar">Compartilhar</button><button class="btn" type="button" data-act="baixar-html">Baixar (.html)</button><button class="btn" type="button" data-act="baixar-md">Baixar (.md)</button><button class="btn" type="button" data-act="copiar">Copiar texto</button></div>
   <div class="rel">${relHtml(S, VERS)}</div>`}
];

/* ---------- Dados do sistema: CSV do banco ou do sistema, análise local (mineração de processo simples) ---------- */
function lerCSV(texto){
  texto = texto.replace(/^﻿/, "");
  const prim = texto.split(/\r?\n/)[0] || "";
  const sep = [";", "\t", ","].map(s=>[s, prim.split(s).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const linhas = []; let campo = "", linha = [], aspas = false;
  for(let i = 0; i < texto.length; i++){
    const c = texto[i];
    if(aspas){ if(c === '"'){ if(texto[i+1] === '"'){ campo += '"'; i++; } else aspas = false; } else campo += c; }
    else if(c === '"') aspas = true;
    else if(c === sep){ linha.push(campo); campo = ""; }
    else if(c === "\n" || c === "\r"){ if(c === "\r" && texto[i+1] === "\n") i++; linha.push(campo); campo = ""; if(linha.some(x=>x.trim())) linhas.push(linha); linha = []; }
    else campo += c;
  }
  linha.push(campo); if(linha.some(x=>x.trim())) linhas.push(linha);
  const cols = (linhas.shift() || []).map((c,i)=>c.trim() || "coluna "+(i+1));
  return {cols, rows: linhas.slice(0, 20000), total: linhas.length};
}
function adivinharColunas(cols){
  const n = cols.map(c=>c.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase());
  const acha = re => { const i = n.findIndex(c=>re.test(c)); return i >= 0 ? cols[i] : ""; };
  return {
    caso: acha(/^(id|caso|chamado|pedido|ticket|protocolo|numero|n[o°]|requisicao|atendimento|os)\b|caso|chamado|pedido|ticket|protocolo/),
    etapa: acha(/etapa|atividade|status|situacao|fase|evento|acao|tarefa/),
    inicio: acha(/inicio|data|hora|timestamp|criad|abert|entrada|registro/),
    fim: acha(/fim|termino|conclus|fechament|saida|encerr/),
    quem: acha(/respons|usuario|tecnico|atendente|grupo|setor|operador|executor/)
  };
}
function lerData(s){
  s = String(s || "").trim(); if(!s) return NaN;
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if(m){ const a = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return new Date(a, +m[2]-1, +m[1], +(m[4]||0), +(m[5]||0), +(m[6]||0)).getTime(); }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if(m) return new Date(+m[1], +m[2]-1, +m[3], +(m[4]||0), +(m[5]||0), +(m[6]||0)).getTime();
  const t = Date.parse(s); return isNaN(t) ? NaN : t;
}
function mediana(a){ if(!a.length) return 0; const b = [...a].sort((x,y)=>x-y), m = Math.floor(b.length/2); return b.length % 2 ? b[m] : (b[m-1]+b[m])/2; }
function p90(a){ if(!a.length) return 0; const b = [...a].sort((x,y)=>x-y); return b[Math.min(b.length-1, Math.floor(b.length*0.9))]; }
const normNome = s => String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
function analisarFonte(f){
  const ix = c => f.cols.indexOf(c), m = f.mapa || {};
  const iC = ix(m.caso), iE = ix(m.etapa), iI = ix(m.inicio), iF = ix(m.fim), iQ = ix(m.quem);
  if(iC < 0 || iE < 0 || iI < 0) return {erro:"Escolha pelo menos as colunas do caso, da etapa e da data de início."};
  const casos = new Map(); let invalidas = 0;
  for(const r of f.rows){
    const ini = lerData(r[iI]); if(isNaN(ini) || !String(r[iE]||"").trim()){ invalidas++; continue; }
    const fim = iF >= 0 ? lerData(r[iF]) : NaN;
    const k = String(r[iC]||"").trim(); if(!casos.has(k)) casos.set(k, []);
    casos.get(k).push({etapa:String(r[iE]).trim(), ini, fim: isNaN(fim) ? null : fim, quem: iQ >= 0 ? String(r[iQ]||"").trim() : ""});
  }
  const por = new Map(), variantes = new Map(), leads = [];
  for(const [, evs] of casos){
    evs.sort((a,b)=>a.ini-b.ini);
    evs.forEach((e,i)=>{
      const prox = evs[i+1];
      const s = por.get(e.etapa) || {etapa:e.etapa, n:0, trab:[], esp:[], dur:[], pos:[], quem:new Map()};
      s.n++; s.pos.push(i);
      if(e.quem) s.quem.set(e.quem, (s.quem.get(e.quem)||0)+1);
      if(e.fim != null){ s.trab.push(Math.max(0,(e.fim-e.ini)/60000)); if(prox) s.esp.push(Math.max(0,(prox.ini-e.fim)/60000)); }
      else if(prox) s.dur.push(Math.max(0,(prox.ini-e.ini)/60000));
      por.set(e.etapa, s);
    });
    const ult = evs[evs.length-1]; leads.push(((ult.fim ?? ult.ini) - evs[0].ini)/60000);
    const v = evs.map(e=>e.etapa).join(" → "); variantes.set(v, (variantes.get(v)||0)+1);
  }
  const etapas = [...por.values()].map(s=>({etapa:s.etapa, n:s.n, pos:s.pos.reduce((a,b)=>a+b,0)/s.pos.length,
    trabalho_mediana:Math.round(mediana(s.trab)), espera_mediana:Math.round(mediana(s.esp)), duracao_mediana:Math.round(mediana(s.dur)),
    quem:[...s.quem.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0])})).sort((a,b)=>a.pos-b.pos);
  const mapaN = new Set(S.etapas.map(e=>normNome(e.nome)).filter(Boolean)), sisN = new Set(etapas.map(e=>normNome(e.etapa)));
  return {casos:casos.size, eventos:f.rows.length - invalidas, invalidas, comFim: iF >= 0,
    lead_mediana:Math.round(mediana(leads)), lead_p90:Math.round(p90(leads)), etapas,
    variantes:[...variantes.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([seq,n])=>({seq,n})), nVariantes:variantes.size,
    soNoSistema:etapas.filter(e=>!mapaN.has(normNome(e.etapa))).map(e=>e.etapa),
    soNoMapa:S.etapas.filter(e=>e.nome.trim() && !sisN.has(normNome(e.nome))).map(e=>e.nome)};
}
function telaDados(){
  const f = FONTE, a = f && f.analise;
  const opt = (campo, rot, obrig) => `<div class="fld"><label class="lab" for="col_${campo}">${esc(rot)}${obrig?"":" <small>opcional</small>"}</label><div class="ctl"><select id="col_${campo}" data-col="${campo}"><option value="">${obrig?"Escolha…":"Não tem"}</option>${f.cols.map(c=>`<option${(f.mapa||{})[campo]===c?" selected":""}>${esc(c)}</option>`).join("")}</select></div></div>`;
  return head("Cruzar com o sistema","Dados do sistema","Traga o que o sistema ou o banco registra e compare com o que o setor contou no mapa. Exporte do sistema um arquivo CSV com uma linha por movimentação: o número do caso, a etapa e a data e hora.")+
  `<div class="card">${F("contexto_sistema","Contexto do sistema",{type:"area",rows:4,hint:"Como o processo aparece no sistema: telas, status, consultas usadas, regras. Entra na análise com IA."})}
   <div class="acts"><button class="btn pri" type="button" data-act="importar-csv">${f ? "Trocar arquivo CSV" : "Importar arquivo CSV"}</button>${f ? `<button class="btn ghost" type="button" data-act="remover-fonte">Remover dados</button>` : ""}</div>
   <p class="hint">Os dados ficam só neste aparelho. Antes de importar, tire o que identifica pessoas (nome de paciente, CPF, telefone) quando não for necessário.</p></div>`+
  (f ? `<div class="card" style="margin-top:14px"><h3 style="font-size:16px">${esc(f.nome)} · ${f.total.toLocaleString("pt-BR")} linhas${f.total > f.rows.length ? ` (usadas as primeiras ${f.rows.length.toLocaleString("pt-BR")})` : ""}</h3>
     <div class="grid3">${opt("caso","Coluna do caso (pedido, chamado)",true)}${opt("etapa","Coluna da etapa ou status",true)}${opt("inicio","Data e hora de início",true)}</div>
     <div class="grid2">${opt("fim","Data e hora de fim",false)}${opt("quem","Quem fez",false)}</div>
     <div class="acts"><button class="btn pri" type="button" data-act="analisar-fonte">Analisar os dados</button></div></div>` : "")+
  (a && !a.erro ? `<div class="card" style="margin-top:14px">
     <div class="kpis"><div class="kpi"><small>Casos</small><b>${a.casos.toLocaleString("pt-BR")}</b></div><div class="kpi"><small>Tempo total (mediana)</small><b>${esc(fmt(a.lead_mediana))}</b></div><div class="kpi"><small>Tempo total (9 em 10 até)</small><b>${esc(fmt(a.lead_p90))}</b></div><div class="kpi"><small>Caminhos diferentes</small><b>${a.nVariantes}</b></div></div>
     ${a.invalidas ? `<p class="hint">${a.invalidas} linhas sem data ou sem etapa ficaram de fora.</p>` : ""}
     <h3 style="font-size:16px">Etapas que o sistema registra</h3>
     <div class="tbl"><table><tr><th>Etapa</th><th>Vezes</th>${a.comFim?"<th>Trabalho (mediana)</th><th>Espera depois (mediana)</th>":"<th>Até a próxima (mediana)</th>"}<th>Quem mais faz</th></tr>
     ${a.etapas.map(e=>`<tr><td>${esc(e.etapa)}</td><td>${e.n}</td>${a.comFim?`<td>${esc(fmt(e.trabalho_mediana))}</td><td>${esc(fmt(e.espera_mediana))}</td>`:`<td>${esc(fmt(e.duracao_mediana))}</td>`}<td>${esc(e.quem.join(", "))}</td></tr>`).join("")}</table></div>
     <h3 style="font-size:16px">Caminhos mais comuns</h3><ol class="rank">${a.variantes.map(v=>`<li>${esc(v.seq)}<span class="pts">${v.n}</span></li>`).join("")}</ol>
     <h3 style="font-size:16px">Sistema × mapa do setor</h3>
     <p>${a.soNoSistema.length ? `<b>Só no sistema:</b> ${esc(a.soNoSistema.join(", "))}.` : "Todas as etapas do sistema estão no mapa."} ${a.soNoMapa.length ? `<b>Só no mapa:</b> ${esc(a.soNoMapa.join(", "))}.` : ""}</p>
     <p class="hint">Nome diferente para a mesma etapa aparece aqui como divergência. Etapa que só existe no mapa costuma ser trabalho feito por fora do sistema (WhatsApp, e-mail, papel).</p>
     <div class="acts"><button class="btn" type="button" data-act="etapas-do-sistema">Montar o mapa com as etapas do sistema</button></div></div>` : a && a.erro ? `<p class="nota" style="margin-top:14px">${esc(a.erro)}</p>` : "")+
  telaIA();
}
async function importarCSV(arq){
  const texto = await arq.text(), d = lerCSV(texto);
  if(!d.cols.length || !d.rows.length){ toast("O arquivo não tem linhas para ler."); return; }
  FONTE = {id: S.fonte_id || novoId(), mapa_id:S.id, nome:arq.name, criado_em:new Date().toISOString(), cols:d.cols, rows:d.rows, total:d.total, mapa:adivinharColunas(d.cols), analise:null};
  S.fonte_id = FONTE.id; await Store.salvar("fontes", FONTE); mudou();
  toast(`${d.total.toLocaleString("pt-BR")} linhas lidas. Confira as colunas e toque em Analisar.`); telaEditor();
}

/* ---------- IA pela OpenRouter (chave do usuário, guardada só no aparelho) ---------- */
const MODELOS_IA = [
  ["anthropic/claude-haiku-5.5","Claude Haiku 5.5 (padrão: completo e barato)"],
  ["anthropic/claude-sonnet-5.5","Claude Sonnet 5.5 (mais detalhado, custa mais)"],
  ["google/gemini-3.1-pro-preview","Gemini 3.1 Pro (tabelas grandes; escreveu sem acentos no teste)"],
  ["deepseek/deepseek-v4-pro","DeepSeek V4 Pro (barato, mais lento)"],
  ["nvidia/nemotron-3-ultra-550b-a55b","Nemotron 3 Ultra (o mais rápido; confira os tempos)"]
];
/* Comparação de 02/12/2026, mesmo pedido (Porto Claro fictícia + CSV de 30 pedidos):
   Haiku 5.5 completo e certo (US$ 0,006, 57 s); Sonnet 5.5 o mais detalhado, mas passou de 12 mil tokens (US$ 0,13);
   Gemini 3.1 Pro certo, sem acentos (US$ 0,06); DeepSeek V4 Pro certo e enxuto (US$ 0,013, 136 s);
   Nemotron 3 Ultra o mais rápido (12 s, US$ 0,01), mas escreveu 1.44 no lugar de 1440 minutos;
   DeepSeek V4.1 Flash devolveu resposta vazia (fora da lista). */
const IA_PADRAO = {chave:"", modelo:MODELOS_IA[0][0], amostra:false};
/* Provedores na OpenRouter: sempre exigir o formato estruturado; no Nemotron, usar quem roda o modelo sem compressão
   (testado em 02/12/2026: o provedor escolhido por padrão cortou a resposta; o CoreWeave entregou completa). */
const PROVEDOR_IA = {"nvidia/nemotron-3-ultra-550b-a55b": {order:["CoreWeave","Fireworks"], require_parameters:true}};
function provedorIA(modelo){ return PROVEDOR_IA[modelo] || {require_parameters:true}; }
async function cfgIA(){ return Object.assign({}, IA_PADRAO, (await Store.meta("ia")) || {}); }
const SISTEMA_IA = `Você é um analista sênior de processos de negócio, com prática em BPM, Lean e mineração de processos, trabalhando pela Metodologia VSA (Diagnosticar, Especificar, Desenhar) e pelas competências do TI na Prática.
Recebe: o mapa que o setor descreveu (como dizem que fazem), o contexto do sistema e um resumo calculado dos registros do sistema (o que o sistema mostra).
Sua tarefa: comparar os dois, apontar divergências e gargalos e propor o "como deve ser" (TO-BE).
Regras:
- Separe fato de suspeita. Fato é o que está nos números do resumo ou no mapa; o resto é hipótese a confirmar com o setor.
- Não invente números. Use só os do resumo e do mapa. Se faltar dado, diga o que falta.
- Tempos sempre em minutos inteiros, sem casas decimais e sem separador de milhar (1 dia = 1440, 3 dias = 4320).
- O gargalo é a etapa com maior espera, não a de maior trabalho.
- No TO-BE, primeiro tire espera e retrabalho do processo; só depois proponha automação. Automação só onde a tarefa tem dia certo, passos iguais, dados dos mesmos lugares e não pede decisão no meio. Diga sempre onde uma pessoa valida.
- Escolha entre IA de uso geral, automação sem IA ou manter com a pessoa, com o motivo.
- Notas GUT de 1 a 5.
- Português do Brasil simples, sem jargão, sem julgar as pessoas do setor.
- Aponte riscos de dados pessoais (LGPD) que você notar.
- Texto puro, sem Markdown (sem asteriscos, sem cerquilhas).
- Confira cada comparação antes de escrever: maior, menor, subestima e superestima precisam bater com os números.`;
const ESQUEMA_IA = {type:"object",additionalProperties:false,required:["resumo","divergencias","gargalos","hipoteses_para_confirmar","etapas_como_deve_ser","melhorias","indicadores","riscos_dados"],properties:{
  resumo:{type:"string"},
  divergencias:{type:"array",items:{type:"object",additionalProperties:false,required:["tema","setor_disse","sistema_mostra","impacto"],properties:{tema:{type:"string"},setor_disse:{type:"string"},sistema_mostra:{type:"string"},impacto:{type:"string"}}}},
  gargalos:{type:"array",items:{type:"object",additionalProperties:false,required:["etapa","motivo","evidencia"],properties:{etapa:{type:"string"},motivo:{type:"string"},evidencia:{type:"string"}}}},
  hipoteses_para_confirmar:{type:"array",items:{type:"string"}},
  etapas_como_deve_ser:{type:"array",items:{type:"object",additionalProperties:false,required:["nome","quem","ferramenta","trabalho_min","espera_min","mudanca"],properties:{nome:{type:"string"},quem:{type:"string"},ferramenta:{type:"string"},trabalho_min:{type:"number"},espera_min:{type:"number"},mudanca:{type:"string"}}}},
  melhorias:{type:"array",items:{type:"object",additionalProperties:false,required:["texto","g","u","t","justificativa"],properties:{texto:{type:"string"},g:{type:"integer"},u:{type:"integer"},t:{type:"integer"},justificativa:{type:"string"}}}},
  indicadores:{type:"array",items:{type:"object",additionalProperties:false,required:["nome","hoje","meta","como"],properties:{nome:{type:"string"},hoje:{type:"string"},meta:{type:"string"},como:{type:"string"}}}},
  riscos_dados:{type:"array",items:{type:"string"}}
}};
function mascarar(v){ return String(v).replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,"[cpf]").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,"[email]").replace(/\(?\d{2}\)?\s?9?\d{4}-?\d{4}/g,"[telefone]"); }
function mapaParaIA(m){
  const c = calc(m);
  return {processo:m.escopo, situacao:m.situacao,
    etapas:m.etapas.filter(e=>e.nome.trim()).map(e=>({nome:e.nome,quem:e.quem,ferramenta:e.ferramenta,trabalho_min:minutos(e.trab),espera_min:minutos(e.espera),volta:e.volta,obs:e.obs})),
    totais_min:{trabalho:c.trab, espera:c.esp, total:c.total},
    sintomas:m.sintomas.filter(s=>s.texto.trim()), perguntas_etapa_que_trava:m.perguntas, problema:m.problema,
    causas:m.causas.filter(x=>x.texto.trim()), tarefas:m.tarefas.filter(t=>t.texto.trim()), riscos:m.riscos};
}
function pacoteIA(cfg){
  const asis = VERS.find(v=>v.tipo.startsWith("Como é hoje"));
  const usarAsis = asis && (S.alterado || asis.numero !== S.versao);
  const a = FONTE && FONTE.analise && !FONTE.analise.erro ? FONTE.analise : null;
  const p = {mapa_do_setor_como_e_hoje: mapaParaIA(usarAsis ? normalizar(asis.dados) : S), contexto_do_sistema:S.contexto_sistema || "", resumo_dos_registros_do_sistema:a ? {casos:a.casos, tempo_total_mediana_min:a.lead_mediana, tempo_total_p90_min:a.lead_p90, etapas:a.etapas, caminhos_mais_comuns:a.variantes, numero_de_caminhos:a.nVariantes, etapas_so_no_sistema:a.soNoSistema, etapas_so_no_mapa:a.soNoMapa, tem_data_de_fim:a.comFim} : "sem dados do sistema"};
  if(usarAsis) p.versao_de_trabalho_em_andamento = {aviso:"rascunho do setor depois do 'como é hoje'; compare o sistema com o 'como é hoje'", etapas:mapaParaIA(S).etapas, totais_min:mapaParaIA(S).totais_min};
  if(cfg.amostra && FONTE) p.amostra_de_linhas = {colunas:FONTE.cols, linhas:FONTE.rows.slice(0,50).map(r=>r.map(mascarar))};
  return p;
}
function telaIA(){
  const ult = (S.analises || [])[0];
  return `<div class="card" style="margin-top:14px"><h3 style="font-size:16px">Análise com IA</h3>
    <p class="hint">Compara o que o setor contou com o que o sistema mostra, aponta divergências e gargalos e propõe o "como deve ser" (TO-BE). Vai para a OpenRouter: o mapa, o contexto e o <b>resumo</b> calculado dos dados, sem as linhas, a não ser que você ligue a amostra nas configurações. É uma proposta: confira antes de usar.</p>
    <div class="acts"><button class="btn pri" type="button" data-act="ia-analisar"${iaOcupada?" disabled":""}>${iaOcupada ? "Analisando…" : "Analisar com IA"}</button><button class="btn" type="button" data-act="ia-config">Configurar IA</button></div>
    ${ult ? relIA(ult) : ""}</div>`;
}
function relIA(r){
  const d = r.dados;
  const li = a => a && a.length ? `<ul>${a.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="vazio">Nada.</p>`;
  return `<div class="stack" style="margin-top:6px"><p class="hint">Análise de ${esc(quando(r.criado_em))} · ${esc(r.modelo)}${r.custo != null ? ` · custo US$ ${Number(r.custo).toFixed(4)}` : ""}</p>
    <p><b>Resumo:</b> ${esc(d.resumo)}</p>
    <div class="tbl"><table><tr><th>Tema</th><th>O setor disse</th><th>O sistema mostra</th><th>Impacto</th></tr>${(d.divergencias||[]).map(x=>`<tr><td>${esc(x.tema)}</td><td>${esc(x.setor_disse)}</td><td>${esc(x.sistema_mostra)}</td><td>${esc(x.impacto)}</td></tr>`).join("")}</table></div>
    <p><b>Gargalos</b></p>${li((d.gargalos||[]).map(g=>`${g.etapa}: ${g.motivo} (${g.evidencia})`))}
    <p><b>Hipóteses para confirmar com o setor</b></p>${li(d.hipoteses_para_confirmar)}
    <p><b>Como deve ser (TO-BE)</b></p><div class="tbl"><table><tr><th>Etapa</th><th>Quem</th><th>Trabalho</th><th>Espera</th><th>O que muda</th></tr>${(d.etapas_como_deve_ser||[]).map(e=>`<tr><td>${esc(e.nome)}</td><td>${esc(e.quem)}</td><td>${esc(fmt(e.trabalho_min))}</td><td>${esc(fmt(e.espera_min))}</td><td>${esc(e.mudanca)}</td></tr>`).join("")}</table></div>
    <p><b>Riscos de dados</b></p>${li(d.riscos_dados)}
    <div class="acts"><button class="btn" type="button" data-act="ia-aplicar-tobe">Usar o TO-BE como rascunho</button><button class="btn" type="button" data-act="ia-aplicar-extras">Levar melhorias, indicadores e hipóteses</button></div></div>`;
}
async function analisarIA(){
  const cfg = await cfgIA();
  if(!cfg.chave){ toast("Configure a chave da OpenRouter primeiro."); location.hash = "config"; return; }
  if(!navigator.onLine){ toast("A análise com IA precisa de internet."); return; }
  await gravar(); iaOcupada = true; telaEditor();
  try{
    const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {method:"POST",
      headers:{"Authorization":"Bearer " + cfg.chave, "Content-Type":"application/json", "X-Title":"Mapa de Processo TI na Pratica"},
      body: JSON.stringify({model:cfg.modelo, max_tokens:32000, usage:{include:true}, provider:provedorIA(cfg.modelo),
        messages:[{role:"system",content:SISTEMA_IA},{role:"user",content:"Analise o processo abaixo e responda no formato pedido.\n\n" + JSON.stringify(pacoteIA(cfg))}],
        response_format:{type:"json_schema", json_schema:{name:"analise_de_processo", strict:true, schema:ESQUEMA_IA}}})});
    const j = await resp.json().catch(()=>({}));
    if(!resp.ok) throw new Error(j.error && j.error.message ? j.error.message : "a OpenRouter respondeu " + resp.status);
    const txt = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || "";
    if(j.choices && j.choices[0] && j.choices[0].finish_reason === "length") throw new Error("a resposta veio cortada pelo limite de tamanho. Tente de novo ou troque o modelo");
    let dados; try{ dados = JSON.parse(txt); }catch(e){ const m = txt.match(/\{[\s\S]*\}/); dados = m ? JSON.parse(m[0]) : null; }
    if(!dados || typeof dados.resumo !== "string") throw new Error("a resposta veio fora do formato. Tente de novo ou troque o modelo");
    for(const k of ["divergencias","gargalos","hipoteses_para_confirmar","etapas_como_deve_ser","melhorias","indicadores","riscos_dados"]) if(!Array.isArray(dados[k])) dados[k] = [];
    S.analises = [{id:novoId(), criado_em:new Date().toISOString(), modelo:j.model || cfg.modelo, custo: j.usage && j.usage.cost != null ? j.usage.cost : null, dados}, ...(S.analises || [])].slice(0,10);
    mudou(); toast("Análise pronta. Confira antes de usar.");
  }catch(e){ toast("A análise não deu certo: " + (e && e.message || "erro")); }
  finally{ iaOcupada = false; telaEditor(); }
}
async function aplicarTOBE(){
  const d = S.analises && S.analises[0] && S.analises[0].dados; if(!d || !d.etapas_como_deve_ser || !d.etapas_como_deve_ser.length) return;
  if(S.alterado || !S.versao) await salvarVersao(S.versao ? "Revisão" : "Como é hoje (AS-IS)", "Guardada antes de usar a proposta da IA");
  const tempo = m => m >= 1440 && m % 1440 === 0 ? {v:String(m/1440),u:"dias"} : m >= 60 && m % 60 === 0 ? {v:String(m/60),u:"h"} : {v:String(Math.round(m)),u:"min"};
  const suspeito = d.etapas_como_deve_ser.some(e=>[e.trabalho_min,e.espera_min].some(v=>v && v % 1 !== 0 && v < 10));
  S.etapas = d.etapas_como_deve_ser.map(e=>Object.assign(ROW.etapas(), {nome:e.nome, quem:e.quem, ferramenta:e.ferramenta, trab:tempo(e.trabalho_min||0), espera:tempo(e.espera_min||0), obs:"Proposta da IA: " + e.mudanca}));
  mudou(); toast(suspeito ? "Proposta aplicada, mas alguns tempos vieram com casas decimais (ex.: 1.44). Confira se não eram 1440 minutos." : "O mapa agora mostra a proposta. Revise e salve como versão 'Como deve ser'."); irPara(2);
}
function aplicarExtras(){
  const d = S.analises && S.analises[0] && S.analises[0].dados; if(!d) return;
  const vazio = l => l.length === 1 && !Object.values(l[0]).some(v=>typeof v === "string" && v.trim());
  const mel = (d.melhorias||[]).map(m=>({texto:m.texto, g:String(Math.min(5,Math.max(1,m.g||3))), u:String(Math.min(5,Math.max(1,m.u||3))), t:String(Math.min(5,Math.max(1,m.t||3)))}));
  const ind = (d.indicadores||[]).map(i=>Object.assign(ROW.indicadores(), {nome:i.nome, hoje:i.hoje, meta:i.meta, como:i.como}));
  S.melhorias = vazio(S.melhorias) ? (mel.length ? mel : S.melhorias) : S.melhorias.concat(mel);
  S.indicadores = vazio(S.indicadores) ? (ind.length ? ind : S.indicadores) : S.indicadores.concat(ind);
  const hip = (d.hipoteses_para_confirmar||[]).join("\n");
  if(hip) S.pendencias.perguntas = [S.pendencias.perguntas, hip].filter(x=>x && x.trim()).join("\n");
  mudou(); toast("Melhorias, indicadores e hipóteses levados para o mapa. Revise as notas GUT.");
}
async function telaConfig(){
  pararMic(); S = null; await topo("config", "Ajustes");
  const c = await cfgIA();
  const custom = !MODELOS_IA.some(m=>m[0] === c.modelo);
  $("#app").innerHTML = `<div class="page"><div class="home-h"><div><h2>Logo do sistema</h2><p>O logo aparece no topo do app, no relatório, na impressão e no arquivo baixado. Fica guardado neste aparelho e vai junto no backup.</p></div></div>
    <div class="card"><div class="logo-previa faixa-${MARCA.fundo === "claro" ? "clara" : "escura"}"><img src="${esc(logoAtual())}" alt="Logo atual"></div>
      <div class="acts"><button class="btn pri" type="button" data-act="logo-trocar">Trocar o logo</button>${MARCA.logo ? `<button class="btn" type="button" data-act="logo-padrao">Voltar ao logo do TI na Prática</button>` : ""}</div>
      <div class="fld"><label class="lab" for="logoFundo">Cor da faixa atrás do logo</label><div class="ctl"><select id="logoFundo"><option value="escuro"${MARCA.fundo !== "claro" ? " selected" : ""}>Escura (para logo claro)</option><option value="claro"${MARCA.fundo === "claro" ? " selected" : ""}>Clara (para logo escuro)</option></select></div></div>
      <p class="hint">Use PNG, JPG, SVG ou WebP, de preferência com fundo transparente. Imagens grandes são reduzidas para 600 pixels de largura. O ícone do app instalado continua o do TI na Prática.</p></div>
    <div class="home-h" style="margin-top:24px"><div><h2>Configurar a IA</h2><p>A análise usa a OpenRouter com a sua chave. A chave fica guardada só neste aparelho e vai direto do aparelho para a OpenRouter. O custo de cada análise sai da sua conta da OpenRouter e aparece depois de cada análise.</p></div></div>
    <div class="card"><div class="fld"><label class="lab" for="iaChave">Chave da OpenRouter<small>Crie em openrouter.ai, em Keys. Dá para pôr um limite de crédito na própria chave.</small></label><div class="ctl"><input id="iaChave" type="password" autocomplete="off" value="${esc(c.chave)}" placeholder="sk-or-…"></div></div>
      <div class="fld"><label class="lab" for="iaModelo">Modelo</label><div class="ctl"><select id="iaModelo">${MODELOS_IA.map(([v,l])=>`<option value="${esc(v)}"${v===c.modelo?" selected":""}>${esc(l)}</option>`).join("")}<option value="outro"${custom?" selected":""}>Outro (escrever o nome)</option></select></div></div>
      <div class="fld" id="iaOutroBox"${custom?"":" hidden"}><label class="lab" for="iaOutro">Nome do modelo na OpenRouter<small>Precisa aceitar resposta em formato estruturado.</small></label><div class="ctl"><input id="iaOutro" type="text" value="${esc(custom?c.modelo:"")}" placeholder="fornecedor/modelo"></div></div>
      <div class="checks"><label><input type="checkbox" id="iaAmostra"${c.amostra?" checked":""}>Mandar também 50 linhas de amostra dos dados (CPF, e-mail e telefone mascarados)</label></div>
      <div class="acts"><button class="btn pri" type="button" data-act="ia-salvar">Salvar</button><button class="btn" type="button" data-act="ia-testar">Testar a chave</button>${c.chave?`<button class="btn ghost" type="button" data-act="ia-apagar">Apagar a chave</button>`:""}</div>
      <p class="hint" id="iaTeste"></p></div></div>`;
  $("#iaModelo").addEventListener("change", ()=>{ $("#iaOutroBox").hidden = $("#iaModelo").value !== "outro"; });
}
async function salvarConfig(){
  const modelo = $("#iaModelo").value === "outro" ? $("#iaOutro").value.trim() : $("#iaModelo").value;
  if(!modelo){ toast("Escreva o nome do modelo."); return; }
  await Store.meta("ia", {chave:$("#iaChave").value.trim(), modelo, amostra:$("#iaAmostra").checked}); toast("Configuração salva.");
}
async function testarChave(){
  const k = $("#iaChave").value.trim(), out = $("#iaTeste"); if(!k){ out.textContent = "Cole a chave primeiro."; return; }
  out.textContent = "Testando…";
  try{ const r = await fetch("https://openrouter.ai/api/v1/key", {headers:{"Authorization":"Bearer " + k}}); const j = await r.json();
    if(!r.ok) throw new Error(j.error && j.error.message || r.status);
    const d = j.data || {}; out.textContent = `Chave aceita.${d.limit != null ? ` Limite: US$ ${d.limit}.` : ""}${d.usage != null ? ` Usado: US$ ${Number(d.usage).toFixed(2)}.` : ""}`;
  }catch(e){ out.textContent = "A chave não foi aceita: " + (e && e.message || "erro"); }
}
/* ---------- Fluxograma BPMN com raias (bpmn-js, bpmn.io) ---------- */
const BPMN_DIR = "vendor/bpmn-js-18.33.0/";
let bpmnPronto = null, modeler = null, MAPAS_EMP = new Map(), fluxoModo = "setor", fluxoVinculos = true, fluxoGerando = false;
function carregarBpmn(){
  if(bpmnPronto) return bpmnPronto;
  bpmnPronto = new Promise((res, rej)=>{
    for(const css of ["assets/diagram-js.css","assets/bpmn-js.css","assets/bpmn-font/css/bpmn.css"]){
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = BPMN_DIR + css; document.head.appendChild(l);
    }
    const s = document.createElement("script"); s.src = BPMN_DIR + "bpmn-modeler.production.min.js";
    s.onload = () => res(window.BpmnJS); s.onerror = () => { bpmnPronto = null; rej(new Error("não foi possível carregar o desenhista de fluxogramas")); };
    document.head.appendChild(s);
  });
  return bpmnPronto;
}
async function carregarMapasEmpresa(){
  MAPAS_EMP = new Map();
  for(const m of await Store.todos("mapeamentos")) if(m.empresa_id && m.empresa_id === S.empresa_id) MAPAS_EMP.set(m.id, normalizar(m));
  MAPAS_EMP.set(S.id, S);
}
const nomeSetor = id => setorDe(id)?.nome || "Sem setor";
function laneDe(m, e){
  const setor = nomeSetor(e.setor_exec || m.setor_id);
  return fluxoModo === "responsavel" ? `${setor} · ${e.quem || "Sem responsável"}` : setor;
}
/* Monta o grafo do processo e dos processos vinculados de outros setores. */
function montarGrafo(){
  const nos = [], fluxos = []; let n = 0;
  const novoNo = (tipo, nome, lane, extra = {}) => { const o = Object.assign({id:`${tipo}_${++n}`, tipo, nome, lane}, extra); nos.push(o); return o; };
  const liga = (de, para, nome = "", volta = false) => fluxos.push({id:`F_${++n}`, de:de.id, para:para.id, nome, volta});
  const visitados = new Set();
  function processo(m, raiz){
    visitados.add(m.id);
    const c = calc(m), et = m.etapas.map((e,i)=>({e,i})).filter(x=>x.e.nome.trim());
    if(!et.length) return null;
    const laneIni = laneDe(m, et[0].e);
    const ini = raiz ? novoNo("Inicio", "Início", laneIni) : null;
    const tarefas = et.map(({e,i})=>novoNo("Tarefa", e.nome, laneDe(m,e), {gargalo: i === c.g && c.max > 0, espera: minutos(e.espera), etapa:e, mapa:m}));
    const saidas = tarefas.map(t=>t);                       /* nó de onde sai o fluxo para a etapa seguinte */
    tarefas.forEach((t, k)=>{                              /* retrabalho: "volta" que cita uma etapa anterior vira decisão */
      const txt = normNome(t.etapa.volta); if(!txt) return;
      const alvo = tarefas.slice(0, k).reverse().find(o=>txt.includes(normNome(o.nome)));
      if(!alvo) return;
      const g = novoNo("Decisao", "Está completo?", t.lane); liga(t, g); liga(g, alvo, "não, volta", true); saidas[k] = g;
    });
    if(ini) liga(ini, tarefas[0]);
    let ultimo = null;
    tarefas.forEach((t, k)=>{
      const prox = tarefas[k+1], sai = saidas[k], esp = t.espera ? "espera " + fmt(t.espera) : "";
      const rotulo = sai.tipo === "Decisao" ? ("sim" + (esp ? " · " + esp : "")) : esp;
      const lig = t.etapa.passa_para && fluxoVinculos ? MAPAS_EMP.get(t.etapa.passa_para) : null;
      if(lig && !visitados.has(lig.id)){
        const sub = processo(lig, false);
        if(sub){
          liga(sai, sub.primeiro, "passa para " + nomeSetor(lig.setor_id) + (esp ? " · " + esp : ""));
          if(t.etapa.volta_depois !== false && prox){ liga(sub.ultimo, prox, "volta"); return; }
          const fimSub = novoNo("Fim", "Fim", sub.ultimo.lane); liga(sub.ultimo, fimSub);
        }
      }
      if(prox) liga(sai, prox, rotulo); else ultimo = sai;
    });
    if(raiz){ const fim = novoNo("Fim", "Fim", ultimo.lane); liga(ultimo, fim); }
    return {primeiro:tarefas[0], ultimo:saidas[saidas.length-1]};
  }
  processo(S, true);
  return {nos, fluxos};
}
/* Coloca cada nó numa coluna (caminho mais longo, sem contar as voltas) e numa raia. */
function diagramar(g){
  const col = new Map(g.nos.map(o=>[o.id, 0])), avanco = g.fluxos.filter(f=>!f.volta);
  for(let r = 0; r < g.nos.length + 2; r++){
    let mudou = false;
    for(const f of avanco){ const c = col.get(f.de) + 1; if(c > col.get(f.para)){ col.set(f.para, c); mudou = true; } }
    const ocup = new Map();
    for(const o of g.nos){ const k = o.lane + "|" + col.get(o.id); if(ocup.has(k)){ col.set(o.id, col.get(o.id)+1); mudou = true; } else ocup.set(k, 1); }
    if(!mudou) break;
  }
  const lanes = [...new Set(g.nos.map(o=>o.lane))];
  const L = {px:40, py:40, rotulo:30, colW:180, laneH:150, w:110, h:80};
  const tam = o => o.tipo === "Tarefa" ? [L.w, L.h] : o.tipo === "Decisao" ? [50, 50] : [36, 36];
  const maxCol = Math.max(...col.values());
  const largura = L.rotulo*2 + (maxCol+1)*L.colW + 40;
  for(const o of g.nos){
    const [w,h] = tam(o), li = lanes.indexOf(o.lane), cx = L.px + L.rotulo*2 + 30 + col.get(o.id)*L.colW + L.w/2, cy = L.py + li*L.laneH + L.laneH/2;
    Object.assign(o, {x:Math.round(cx - w/2), y:Math.round(cy - h/2), w, h, cx, cy});
  }
  return {lanes, L, largura, altura: lanes.length*L.laneH};
}
function waypoints(a, b, volta){
  if(volta){ const yb = Math.max(a.y + a.h, b.y + b.h) + 22; return [[a.cx, a.y + a.h], [a.cx, yb], [b.cx, yb], [b.cx, b.y + b.h]]; }
  const sx = a.x + a.w, tx = b.x;
  if(Math.abs(a.cy - b.cy) < 1) return [[sx, a.cy], [tx, b.cy]];
  const mx = Math.round((sx + tx) / 2); return [[sx, a.cy], [mx, a.cy], [mx, b.cy], [tx, b.cy]];
}
function gerarBpmnXml(){
  const g = montarGrafo(); if(!g.nos.length) return null;
  const d = diagramar(g), {L} = d, id = o => o.id, x = s => esc(s);
  const titulo = S.escopo.processo || "Processo";
  const tag = {Inicio:"startEvent", Fim:"endEvent", Tarefa:"task", Decisao:"exclusiveGateway"};
  const entra = new Map(), sai = new Map();
  g.fluxos.forEach(f=>{ (sai.get(f.de) || sai.set(f.de, []).get(f.de)).push(f.id); (entra.get(f.para) || entra.set(f.para, []).get(f.para)).push(f.id); });
  const nosXml = g.nos.map(o=>`<bpmn:${tag[o.tipo]} id="${id(o)}" name="${x(o.tipo === "Tarefa" && o.etapa.quem && fluxoModo === "setor" ? `${o.nome} (${o.etapa.quem})` : o.nome)}">${(entra.get(o.id)||[]).map(f=>`<bpmn:incoming>${f}</bpmn:incoming>`).join("")}${(sai.get(o.id)||[]).map(f=>`<bpmn:outgoing>${f}</bpmn:outgoing>`).join("")}</bpmn:${tag[o.tipo]}>`).join("");
  const flXml = g.fluxos.map(f=>`<bpmn:sequenceFlow id="${f.id}" sourceRef="${f.de}" targetRef="${f.para}"${f.nome ? ` name="${x(f.nome)}"` : ""}/>`).join("");
  const lanesXml = d.lanes.map((l,i)=>`<bpmn:lane id="Lane_${i+1}" name="${x(l)}">${g.nos.filter(o=>o.lane === l).map(o=>`<bpmn:flowNodeRef>${id(o)}</bpmn:flowNodeRef>`).join("")}</bpmn:lane>`).join("");
  const poolX = L.px, poolY = L.py;
  const di = [`<bpmndi:BPMNShape id="Pool_di" bpmnElement="Pool" isHorizontal="true"><dc:Bounds x="${poolX}" y="${poolY}" width="${d.largura}" height="${d.altura}"/></bpmndi:BPMNShape>`]
    .concat(d.lanes.map((l,i)=>`<bpmndi:BPMNShape id="Lane_${i+1}_di" bpmnElement="Lane_${i+1}" isHorizontal="true"><dc:Bounds x="${poolX + L.rotulo}" y="${poolY + i*L.laneH}" width="${d.largura - L.rotulo}" height="${L.laneH}"/></bpmndi:BPMNShape>`))
    .concat(g.nos.map(o=>`<bpmndi:BPMNShape id="${id(o)}_di" bpmnElement="${id(o)}"${o.gargalo ? ` color:background-color="#ffe100" color:border-color="#a85600"` : ""}><dc:Bounds x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}"/></bpmndi:BPMNShape>`))
    .concat(g.fluxos.map(f=>{ const a = g.nos.find(o=>o.id === f.de), b = g.nos.find(o=>o.id === f.para);
      return `<bpmndi:BPMNEdge id="${f.id}_di" bpmnElement="${f.id}"${f.volta ? ` color:border-color="#b3261e"` : ""}>${waypoints(a, b, f.volta).map(([px,py])=>`<di:waypoint x="${px}" y="${py}"/>`).join("")}</bpmndi:BPMNEdge>`; }));
  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" xmlns:color="http://www.omg.org/spec/BPMN/non-normative/color/1.0" id="Definicoes" targetNamespace="https://viniciusandradde.github.io/ti-na-pratica-ferramentas/" exporter="Mapa de Processo TI na Pratica" exporterVersion="${VERSAO_APP}">
<bpmn:collaboration id="Colaboracao"><bpmn:participant id="Pool" name="${x(titulo)}${S.escopo.empresa ? " · " + x(S.escopo.empresa) : ""}" processRef="Processo"/></bpmn:collaboration>
<bpmn:process id="Processo" isExecutable="false"><bpmn:laneSet id="Raias">${lanesXml}</bpmn:laneSet>${nosXml}${flXml}</bpmn:process>
<bpmndi:BPMNDiagram id="Diagrama"><bpmndi:BPMNPlane id="Plano" bpmnElement="Colaboracao">${di.join("")}</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
</bpmn:definitions>`;
}
function vinculosAtuais(){
  return S.etapas.map((e,i)=>({e,i})).filter(x=>x.e.passa_para).map(({e,i})=>({i, etapa:e.nome || "etapa "+(i+1), mapa:MAPAS_EMP.get(e.passa_para), volta:e.volta_depois !== false}));
}
function telaFluxo(){
  const ss = SETORES.filter(s=>s.empresa_id === S.empresa_id && s.id !== S.setor_id);
  const vincs = vinculosAtuais();
  return head("Fluxograma","Fluxograma com raias","Gerado a partir do mapa, no padrão BPMN. Cada raia é um setor ou um responsável. A etapa de maior espera sai em amarelo e o retrabalho aparece como decisão com a seta de volta. Vincule os processos de outros setores para ver o fluxo de ponta a ponta.")+
  (S.empresa_id ? `<div class="card"><h3 style="font-size:16px">Vincular outro setor</h3>
    ${ss.length ? `<div class="grid2"><div class="fld"><label class="lab" for="vSetor">Setor</label><div class="ctl"><select id="vSetor" data-vinc="setor"><option value="">Escolha…</option>${ss.map(s=>`<option value="${esc(s.id)}">${esc(s.nome)}</option>`).join("")}</select></div></div>
      <div class="fld"><label class="lab" for="vMapa">Processo desse setor</label><div class="ctl"><select id="vMapa"><option value="">Escolha o setor primeiro</option></select></div></div></div>
      <div class="grid2"><div class="fld"><label class="lab" for="vEtapa">Entra depois da etapa</label><div class="ctl"><select id="vEtapa">${S.etapas.map((e,i)=>e.nome.trim()?`<option value="${i}">${esc(e.nome)}</option>`:"").join("")}</select></div></div>
      <div class="checks" style="align-self:end"><label><input type="checkbox" id="vVolta" checked>Depois volta para a etapa seguinte daqui</label></div></div>
      <div class="acts"><button class="btn pri" type="button" data-act="vincular">Vincular</button></div>`
      : `<p class="vazio">Não há outros setores nesta empresa. Crie o setor na tela da empresa para vincular.</p>`}
    ${vincs.length ? `<ul>${vincs.map(v=>`<li>Depois de <b>${esc(v.etapa)}</b> → ${esc(v.mapa ? nomeSetor(v.mapa.setor_id) + ": " + (v.mapa.escopo.processo || "sem nome") : "processo que não existe mais")}${v.volta ? ", e volta" : ""} <button class="btn sm ghost" type="button" data-desvincular="${v.i}">Desfazer</button></li>`).join("")}</ul>` : ""}</div>`
  : `<p class="nota">Guarde o mapeamento numa empresa e num setor (etapa 1) para vincular outros setores.</p>`)+
  `<div class="card" style="margin-top:14px">
    <div class="filtros"><button type="button" class="chip" data-modo="setor" aria-pressed="${fluxoModo==="setor"}">Raias por setor</button><button type="button" class="chip" data-modo="responsavel" aria-pressed="${fluxoModo==="responsavel"}">Raias por responsável</button>
      <label class="chip" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="fVinc"${fluxoVinculos?" checked":""}>Incluir setores vinculados</label></div>
    ${S.fluxo_editado ? `<p class="nota">O fluxograma foi ajustado à mão. "Gerar de novo" troca o desenho pelo que está no mapa e perde os ajustes.</p>` : ""}
    <div class="acts"><button class="btn pri" type="button" data-act="fluxo-gerar">${S.fluxo_xml ? "Gerar de novo a partir do mapa" : "Gerar fluxograma"}</button><button class="btn" type="button" data-act="fluxo-ajustar">Ajustar à tela</button></div>
    <div id="bpmnCanvas" class="bpmn-canvas" role="img" aria-label="Fluxograma do processo"><p class="vazio" style="padding:16px">${S.fluxo_xml ? "Carregando o fluxograma…" : "Toque em Gerar fluxograma."}</p></div>
    <p class="hint">Dá para ajustar o desenho: arraste caixas, clique numa caixa para mudar o texto ou ligar a outra. Os ajustes ficam salvos neste mapeamento.</p>
    <div class="acts"><button class="btn" type="button" data-act="fluxo-bpmn">Baixar .bpmn (Bizagi, Camunda)</button><button class="btn" type="button" data-act="fluxo-svg">Baixar .svg</button><button class="btn" type="button" data-act="fluxo-png">Baixar .png</button></div></div>`;
}
async function mostrarFluxo(gerar){
  const box = $("#bpmnCanvas"); if(!box) return;
  if(!S.fluxo_xml && !gerar) return;
  if(fluxoGerando) return; fluxoGerando = true;
  try{
    const BpmnJS = await carregarBpmn();
    await carregarMapasEmpresa();
    if(gerar){ const xml = gerarBpmnXml(); if(!xml){ box.innerHTML = `<p class="vazio" style="padding:16px">Preencha as etapas do mapa primeiro.</p>`; return; } S.fluxo_xml = xml; S.fluxo_editado = false; }
    if(modeler){ try{ modeler.destroy(); }catch(e){} }
    box.innerHTML = "";
    modeler = new BpmnJS({container: box});
    await modeler.importXML(S.fluxo_xml);
    enquadrar();
    await guardarSvg();
    modeler.on("commandStack.changed", async ()=>{ try{ const {xml} = await modeler.saveXML({format:true}); S.fluxo_xml = xml; S.fluxo_editado = true; await guardarSvg(); mudou(); }catch(e){} });
    if(gerar){ mudou(); toast("Fluxograma gerado."); }
  }catch(e){ box.innerHTML = `<p class="vazio" style="padding:16px">${esc("Não foi possível desenhar: " + (e && e.message || "erro"))}</p>`; }
  finally{ fluxoGerando = false; }
}
/* Mostra o fluxo inteiro; se ficar pequeno demais para ler, fixa um zoom mínimo e começa pelo início do fluxo. */
function enquadrar(){
  if(!modeler) return;
  const canvas = modeler.get("canvas"); canvas.resized(); canvas.zoom("fit-viewport", "auto");
  const vb = canvas.viewbox(), min = 0.75;
  if(vb.scale < min) canvas.viewbox({x: vb.inner.x - 150, y: vb.inner.y - 20, width: vb.outer.width / min, height: vb.outer.height / min});
}
async function guardarSvg(){ if(!modeler) return; try{ const {svg} = await modeler.saveSVG(); S.fluxo_svg = svg; }catch(e){} }
async function baixarPng(){
  if(!S.fluxo_svg){ toast("Gere o fluxograma primeiro."); return; }
  const img = new Image(), url = URL.createObjectURL(new Blob([S.fluxo_svg], {type:"image/svg+xml"}));
  img.onload = () => { const k = 2, c = document.createElement("canvas"); c.width = img.width*k; c.height = img.height*k; const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0,0,c.width,c.height); ctx.scale(k,k); ctx.drawImage(img,0,0);
    URL.revokeObjectURL(url); c.toBlob(b=>{ const u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = `fluxograma-${slug(S.escopo.processo)}.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u), 4000); toast("Imagem salva em Downloads."); }, "image/png"); };
  img.onerror = () => toast("Não foi possível gerar a imagem.");
  img.src = url;
}
async function vincular(){
  const setor = $("#vSetor").value, mapa = $("#vMapa").value, i = +$("#vEtapa").value, volta = $("#vVolta").checked;
  if(!setor){ toast("Escolha o setor."); return; }
  let destino = mapa;
  if(mapa === "novo"){
    const n = novo(), s = setorDe(setor); Object.assign(n, {empresa_id:S.empresa_id, setor_id:setor}); n.escopo.empresa = S.escopo.empresa; n.escopo.area = s.nome;
    n.escopo.processo = `${S.escopo.processo || "Processo"} — parte de ${s.nome}`; n.etapas[0].passa_para = "";
    await Store.salvar("mapeamentos", n); destino = n.id; toast(`Criado o mapeamento "${n.escopo.processo}" em ${s.nome}. Preencha as etapas dele.`);
  }
  if(!destino){ toast("Escolha o processo do setor."); return; }
  if(isNaN(i) || !S.etapas[i]){ toast("Escolha a etapa."); return; }
  S.etapas[i].passa_para = destino; S.etapas[i].volta_depois = volta;
  await carregarMapasEmpresa(); S.fluxo_xml = gerarBpmnXml(); S.fluxo_editado = false; mudou(); toast("Setor vinculado. O fluxograma foi gerado de novo."); telaEditor();
}
function regerarFluxo(botao){
  const faz = async()=>{ await carregarMapasEmpresa(); S.fluxo_xml = gerarBpmnXml(); S.fluxo_editado = false; mudou(); telaEditor(); };
  if(S.fluxo_editado) confirmarInline(botao, "Mudar as raias gera o desenho de novo e perde os ajustes feitos à mão. Continuar?", faz); else faz();
}
/* ---------- Versões e antes × depois ---------- */
function resumoVersao(m){ const c = calc(m); return {etapas:c.et.filter(x=>m.etapas[x.i].nome.trim()).length, trab:c.trab, esp:c.esp, total:c.total, pctEsp:c.pctEsp, gargalo:c.g>=0 ? (m.etapas[c.g].nome || "etapa "+(c.g+1)) : ""}; }
async function salvarVersao(tipo, nota){
  const n = (S.versao || 0) + 1, agora = new Date().toISOString();
  const dados = JSON.parse(JSON.stringify(S)); delete dados.analises;
  const v = {id:novoId(), mapa_id:S.id, numero:n, tipo, nota:nota || "", criado_em:agora, resumo:resumoVersao(S), dados};
  await Store.salvar("versoes", v);
  S.versao = n; S.versao_tipo = tipo; S.alterado = false; S.atualizado_em = agora;
  await Store.salvar("mapeamentos", JSON.parse(JSON.stringify(S)));
  VERS = [v, ...VERS]; return v;
}
async function carregarVersoes(id){ VERS = (await Store.todos("versoes")).filter(v=>v.mapa_id === id).sort((a,b)=>b.numero-a.numero); }
function parAntesDepois(vers){
  const antes = vers.find(v=>v.tipo.startsWith("Como é hoje"));
  const depois = vers.find(v=>v.tipo.startsWith("Como ficou")) || vers.find(v=>v.tipo.startsWith("Como deve ser"));
  return antes && depois && antes !== depois ? [antes, depois] : null;
}
function linhasComparacao(a, b){
  const d = (x,y,f) => { const dif = y - x; return dif === 0 ? "igual" : (dif < 0 ? "−" : "+") + f(Math.abs(dif)); };
  return [["Etapas", String(a.etapas), String(b.etapas), d(a.etapas,b.etapas,String)],
    ["Trabalho", fmt(a.trab), fmt(b.trab), d(a.trab,b.trab,fmt)],
    ["Espera", fmt(a.esp), fmt(b.esp), d(a.esp,b.esp,fmt)],
    ["Tempo total", fmt(a.total), fmt(b.total), d(a.total,b.total,fmt) + (a.total ? ` (${Math.round((b.total-a.total)/a.total*100)}%)` : "")],
    ["Parte que é espera", a.pctEsp+"%", b.pctEsp+"%", (b.pctEsp-a.pctEsp)+" pontos"],
    ["Maior espera", a.gargalo || "—", b.gargalo || "—", ""]];
}
function telaVersoes(){
  const base = S.versao ? `Versão de trabalho baseada na v${S.versao} (${S.versao_tipo || ""})${S.alterado ? ", com alterações ainda não guardadas como versão" : ", sem alterações"}.` : "Ainda não há versão guardada. Guarde a primeira como \"Como é hoje\".";
  const atual = {id:"atual", numero:"atual", tipo:"Versão de trabalho", resumo:resumoVersao(S)};
  const todas = [atual, ...VERS], par = parAntesDepois(VERS);
  const sA = verVersao && verVersao.a || (par ? par[0].id : VERS[0] ? VERS[0].id : "atual"), sB = verVersao && verVersao.b || (par ? par[1].id : "atual");
  const va = todas.find(v=>v.id === sA) || atual, vb = todas.find(v=>v.id === sB) || atual;
  const rot = v => v.id === "atual" ? "Versão de trabalho" : `v${v.numero} · ${v.tipo}`;
  return head("Histórico","Versões e antes × depois","Cada versão guarda o mapa inteiro como estava naquele dia. Guarde o \"como é hoje\" antes de mudar qualquer coisa; depois, o \"como deve ser\"; e, quando a melhoria estiver rodando, o \"como ficou\", com os números medidos.")+
  `<div class="card"><p style="margin:0">${esc(base)}</p>
    <div class="grid2">${`<div class="fld"><label class="lab" for="vTipo">Tipo da versão</label><div class="ctl"><select id="vTipo">${TIPOS_VERSAO.map(t=>`<option${t===(S.versao?"Revisão":TIPOS_VERSAO[0])?" selected":""}>${esc(t)}</option>`).join("")}</select></div></div>`}${F("nota_versao","Nota da versão",{ph:"Ex.: mapeado com a equipe em 02/12"})}</div>
    <div class="acts"><button class="btn pri" type="button" data-act="salvar-versao">Guardar como nova versão</button></div></div>
  <div class="card" style="margin-top:14px"><h3 style="font-size:16px">Antes × depois</h3>
    <div class="grid2"><div class="fld"><label class="lab" for="cmpA">Antes</label><div class="ctl"><select id="cmpA" data-cmp="a">${todas.map(v=>`<option value="${esc(v.id)}"${v.id===va.id?" selected":""}>${esc(rot(v))}</option>`).join("")}</select></div></div>
      <div class="fld"><label class="lab" for="cmpB">Depois</label><div class="ctl"><select id="cmpB" data-cmp="b">${todas.map(v=>`<option value="${esc(v.id)}"${v.id===vb.id?" selected":""}>${esc(rot(v))}</option>`).join("")}</select></div></div></div>
    <div class="tbl"><table><tr><th></th><th>${esc(rot(va))}</th><th>${esc(rot(vb))}</th><th>Diferença</th></tr>${linhasComparacao(va.resumo, vb.resumo).map(r=>`<tr>${r.map((c,i)=>i?`<td>${esc(c)}</td>`:`<th scope="row">${esc(c)}</th>`).join("")}</tr>`).join("")}</table></div></div>
  <div class="stack" style="margin-top:14px">${VERS.length ? VERS.map(v=>`<div class="row"><div class="row-h"><span class="idx">v${v.numero}</span><strong>${esc(v.tipo)}</strong></div>
      <p class="hint">${esc(quando(v.criado_em))}${v.nota ? " · " + esc(v.nota) : ""}</p>
      <p class="hint">${v.resumo.etapas} etapas · trabalho ${esc(fmt(v.resumo.trab))} · espera ${esc(fmt(v.resumo.esp))} · tempo total ${esc(fmt(v.resumo.total))}</p>
      <div class="acts"><button class="btn sm" type="button" data-ver="${esc(v.id)}">${verVersao && verVersao.rel === v.id ? "Fechar relatório" : "Ver relatório"}</button><button class="btn sm" type="button" data-restaurar="${esc(v.id)}">Restaurar esta versão</button></div>
      ${verVersao && verVersao.rel === v.id ? `<div class="rel">${relHtml(normalizar(v.dados), [], v)}</div>` : ""}</div>`).join("") : `<p class="vazio">Nenhuma versão guardada ainda.</p>`}</div>`;
}

/* ---------- Relatório ---------- */
function relData(m, vers = [], comVersao = null){
  const c = calc(m), e = m.escopo, L = s => String(s||"").split("\n").map(x=>x.trim()).filter(Boolean);
  const B = [];
  B.push({h:"1. Processo e escopo",kv:[["Processo",e.processo],["Empresa",e.empresa],["Setor",e.area],["Dono do processo",e.dono],["Cliente",e.cliente],["Começa em",e.gatilho],["Termina em",e.entrega],["Volume",e.volume],["Fora do escopo",e.fora],["Mapeado por",e.mapeado_por],["Data",e.data],["Situação",m.situacao],["Versão",comVersao ? `v${comVersao.numero} · ${comVersao.tipo} · ${quando(comVersao.criado_em)}` : m.versao ? `trabalho baseado na v${m.versao}${m.alterado?" (com alterações)":""}` : "sem versão guardada"]]});
  B.push({h:"2. Sintomas",tab:["Sintoma","Marca","De onde veio"],rows:m.sintomas.filter(s=>s.texto.trim()).map(s=>[s.texto,s.marca,s.fonte])});
  const etOk = c.et.filter(x=>m.etapas[x.i].nome.trim());
  B.push({h:"3. Mapa de ponta a ponta",fluxo:etOk.map(x=>({nome:x.nome,esp:x.esp,g:x.i===c.g})),p:[`Tempo de trabalho: ${fmt(c.trab)}. Espera: ${fmt(c.esp)}. Tempo total: ${fmt(c.total)}. ${c.pctEsp}% do tempo total é espera.`],
    tab:["#","Etapa","Quem faz","Ferramenta","Trabalho","Espera depois","Volta"],rows:etOk.map(x=>[String(x.i+1),x.nome+(x.i===c.g?" (maior espera)":""),x.quem,m.etapas[x.i].ferramenta,fmt(x.trab),fmt(x.esp),x.volta])});
  if(m.fluxo_svg) B.push({h:"Fluxograma", svg:m.fluxo_svg});
  if(!comVersao && FONTE && FONTE.analise && !FONTE.analise.erro && FONTE.mapa_id === m.id){ const a = FONTE.analise;
    B.push({h:"Dados do sistema",p:[`${a.casos} casos em ${FONTE.nome}. Tempo total: mediana ${fmt(a.lead_mediana)}; 9 em cada 10 casos até ${fmt(a.lead_p90)}. ${a.nVariantes} caminhos diferentes.`, a.soNoSistema.length ? `Só no sistema: ${a.soNoSistema.join(", ")}.` : "", a.soNoMapa.length ? `Só no mapa do setor: ${a.soNoMapa.join(", ")}.` : ""].filter(Boolean),
      tab:["Etapa no sistema","Vezes",a.comFim?"Trabalho (mediana)":"Até a próxima (mediana)",a.comFim?"Espera depois (mediana)":""].filter(Boolean),
      rows:a.etapas.map(x=>[x.etapa,String(x.n),fmt(a.comFim?x.trabalho_mediana:x.duracao_mediana)].concat(a.comFim?[fmt(x.espera_mediana)]:[]))}); }
  const g = c.g>=0 ? m.etapas[c.g] : null;
  B.push({h:"4. Onde o processo trava",p:[g?`Maior espera: ${g.nome||"etapa "+(c.g+1)}, com ${fmt(c.max)} parado.`:"Sem tempos de espera preenchidos."],tab:["Pergunta","Resposta","O que se viu"],rows:P4.filter(([k])=>m.perguntas[k].r||m.perguntas[k].nota).map(([k,q])=>[q,m.perguntas[k].r,m.perguntas[k].nota])});
  B.push({h:"5. Problema e causas",kv:[["Problema",m.problema.texto],["Custo ou impacto",m.problema.custo]],tab:["Causa provável","Fato ou suspeita","Como confirmar"],rows:m.causas.filter(x=>x.texto.trim()).map(x=>[x.texto,x.tipo,x.confirmar])});
  B.push({h:"6. O que vai para a máquina",tab:["Tarefa","Tempo/semana","Sinais (de 4)","Folha","Decisão","Onde a pessoa valida"],rows:m.tarefas.filter(t=>t.texto.trim()).map(t=>[t.texto,t.tempo,String(SINAIS.filter(([k])=>t.sinais[k]).length),t.folha?"sim":"não",t.decisao,t.valida])});
  B.push({h:"7. Prioridades (GUT)",tab:["Ordem","Melhoria","G × U × T","Nota"],rows:c.gut.map((x,k)=>{const y=m.melhorias[x.i];return [String(k+1),x.texto,`${y.g} × ${y.u} × ${y.t}`,String(x.pts)];})});
  B.push({h:"8. Linha de base",tab:["Indicador","Hoje","Como mede","Meta","Prazo"],rows:m.indicadores.filter(x=>x.nome.trim()).map(x=>[x.nome,x.hoje,x.como,x.meta,x.prazo])});
  B.push({h:"9. Plano de ação (5W2H)",tab:["O quê","Por quê","Onde","Quando","Quem","Como","Quanto"],rows:m.plano.filter(p=>p.oque.trim()).map(p=>[p.oque,p.porque,p.onde,p.quando,p.quem,p.como,p.quanto])});
  B.push({h:"10. Dados, riscos e dono",kv:[["Dados usados",m.riscos.dados],["Nunca entra numa IA",m.riscos.nunca],["Riscos e limites",m.riscos.riscos],["Dono da solução",m.riscos.dono],["Plano B",m.riscos.planob]]});
  B.push({h:"11. Pendências e próximos passos",listas:[["Perguntas pendentes",L(m.pendencias.perguntas)],["Próximos passos",L(m.pendencias.proximos)]]});
  const par = parAntesDepois(vers);
  if(par) B.push({h:"Antes × depois",p:[`Antes: v${par[0].numero} (${par[0].tipo}, ${quando(par[0].criado_em)}). Depois: v${par[1].numero} (${par[1].tipo}, ${quando(par[1].criado_em)}).`],tab:["","Antes","Depois","Diferença"],rows:linhasComparacao(par[0].resumo, par[1].resumo)});
  if(vers.length) B.push({h:"Histórico de versões",tab:["Versão","Tipo","Data","Nota","Etapas","Tempo total"],rows:vers.map(v=>["v"+v.numero,v.tipo,quando(v.criado_em),v.nota,String(v.resumo.etapas),fmt(v.resumo.total)])});
  const ia = !comVersao && m.analises && m.analises[0];
  if(ia) B.push({h:"Análise com IA (proposta, a conferir)",p:[`${quando(ia.criado_em)} · ${ia.modelo}. ${ia.dados.resumo}`],tab:["Tema","O setor disse","O sistema mostra","Impacto"],rows:(ia.dados.divergencias||[]).map(x=>[x.tema,x.setor_disse,x.sistema_mostra,x.impacto])});
  return B;
}
function blocoHtml(b, impresso){
  let h = `<section><h4>${esc(b.h)}</h4>`;
  if(b.svg) h += `<div class="fluxo-svg">${b.svg.slice(Math.max(0, b.svg.indexOf("<svg")))}</div><p class="hint">Desenhado com bpmn-js (bpmn.io).</p>`;
  if(impresso && b.fluxo && b.fluxo.length) h += `<div class="p-flow">${b.fluxo.map((x,k)=>`<span class="b${x.g?" g":""}">${esc(x.nome)}</span>${k<b.fluxo.length-1?`<span class="e">→ ${esc(fmt(x.esp))} →</span>`:""}`).join("")}</div>`;
  (b.p||[]).forEach(p=> h += `<p>${esc(p)}</p>`);
  if(b.kv){ const kv = b.kv.filter(([,v])=>String(v||"").trim()); h += kv.length ? `<div class="tbl"><table>${kv.map(([k,v])=>`<tr><th scope="row" style="width:30%">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table></div>` : ""; }
  if(b.tab) h += b.rows.length ? `<div class="tbl"><table><tr>${b.tab.map(t=>`<th>${esc(t)}</th>`).join("")}</tr>${b.rows.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</table></div>` : `<p class="vazio">Nada preenchido.</p>`;
  (b.listas||[]).forEach(([t,itens])=> h += `<p><b>${esc(t)}</b></p>` + (itens.length ? `<ul>${itens.map(i=>`<li>${esc(i)}</li>`).join("")}</ul>` : `<p class="vazio">Nada preenchido.</p>`));
  return h + "</section>";
}
function cabecalho(m){ return {titulo:m.escopo.processo||"Processo sem nome",sub:[m.escopo.empresa,m.escopo.area,m.escopo.data].filter(Boolean).join(" · ")}; }
const AVISO_EXEMPLO = "Exemplo fictício: a Distribuidora Porto Claro não existe e os números foram inventados para ensinar.";
function relHtml(m, vers = [], comVersao = null){
  const c = cabecalho(m);
  return `<div class="rel-band"><img src="${esc(logoAtual())}" alt="Logo"><div><small>Mapa de processo · Metodologia VSA${comVersao?` · v${comVersao.numero}`:""}</small><h3>${esc(c.titulo)}</h3>${c.sub?`<small>${esc(c.sub)}</small>`:""}</div></div>
    <div class="rel-body">${m.exemplo?`<p class="nota">${AVISO_EXEMPLO}</p>`:""}${relData(m, vers, comVersao).map(b=>blocoHtml(b,false)).join("")}</div>`;
}
function rodape(){ return `TI na Prática · Metodologia VSA (Diagnosticar, Especificar, Desenhar). Competência avaliada: Diagnosticar. Gerado em ${new Date().toLocaleString("pt-BR")}.`; }
function relImpresso(logoSrc){
  const c = cabecalho(S);
  return `<div class="p-band"><img src="${esc(logoSrc)}" alt="Logo"><div><small>Mapa de processo · Metodologia VSA</small><h1>${esc(c.titulo)}</h1>${c.sub?`<small>${esc(c.sub)}</small>`:""}</div></div>
    ${S.exemplo?`<p class="nota">${AVISO_EXEMPLO}</p>`:""}${relData(S, VERS).map(b=>blocoHtml(b,true)).join("")}<div class="p-foot">${esc(rodape())}</div>`;
}
function relMd(){
  const c = cabecalho(S), cel = s => String(s||"").replace(/\|/g,"/").replace(/\n/g," ");
  let md = `# Mapa de processo: ${c.titulo}\n\n${c.sub ? c.sub+"\n\n" : ""}Metodologia VSA · competência avaliada: Diagnosticar (TI na Prática)\n\n`;
  if(S.exemplo) md += `> ${AVISO_EXEMPLO}\n\n`;
  relData(S, VERS).forEach(b=>{
    md += `## ${b.h}\n\n`;
    if(b.svg) md += "Fluxograma em BPMN: baixe o arquivo .bpmn ou .svg no app.\n\n";
    if(b.fluxo && b.fluxo.length) md += b.fluxo.map(x=>x.g?`**${x.nome}**`:x.nome).join(" → ") + "\n\n";
    (b.p||[]).forEach(p=> md += p + "\n\n");
    if(b.kv){ b.kv.filter(([,v])=>String(v||"").trim()).forEach(([k,v])=> md += `- **${k}:** ${cel(v)}\n`); md += "\n"; }
    if(b.tab){ md += b.rows.length ? `| ${b.tab.join(" | ")} |\n|${b.tab.map(()=>"---").join("|")}|\n` + b.rows.map(r=>`| ${r.map(cel).join(" | ")} |`).join("\n") + "\n\n" : "Nada preenchido.\n\n"; }
    (b.listas||[]).forEach(([t,itens])=> md += `**${t}**\n\n` + (itens.length ? itens.map(i=>`- ${i}`).join("\n") : "Nada preenchido.") + "\n\n");
  });
  return md + `---\n${rodape()}\n`;
}
let logoDataUri = null;
async function logoEmbutido(){
  if(MARCA.logo) return MARCA.logo;
  if(logoDataUri) return logoDataUri;
  try{ const b = await (await fetch("assets/logo-ti-na-pratica.png")).blob(); logoDataUri = await new Promise(r=>{ const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); }
  catch(e){ logoDataUri = "assets/logo-ti-na-pratica.png"; }
  return logoDataUri;
}
async function relDocumento(){
  const css = [...document.styleSheets].flatMap(s=>{ try{ return [...s.cssRules].map(r=>r.cssText); }catch(e){ return []; } }).filter(t=>t.startsWith("@media print")).join("\n").replace("@media print", "@media all");
  const c = cabecalho(S);
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mapa de processo: ${esc(c.titulo)}</title>
  <style>body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;margin:16px auto;max-width:900px;padding:0 12px}${css}#printArea{display:block!important}</style></head>
  <body><div id="printArea">${relImpresso(await logoEmbutido())}</div></body></html>`;
}

/* ---------- Logo do sistema ---------- */
const LOGO_PADRAO = "assets/logo-ti-na-pratica.png";
let MARCA = {logo:null, fundo:"escuro"};
const logoAtual = () => MARCA.logo || LOGO_PADRAO;
function aplicarMarca(){
  const img = document.querySelector(".top .marca"); if(img){ img.src = logoAtual(); img.alt = MARCA.logo ? "Logo" : "TI na Prática"; }
  document.body.classList.toggle("faixa-clara", MARCA.fundo === "claro");
}
async function salvarMarca(m){ MARCA = {logo: m.logo || null, fundo: m.fundo === "claro" ? "claro" : "escuro"}; await Store.meta("marca", MARCA); logoDataUri = null; aplicarMarca(); }
async function prepararLogo(arq){
  if(!/^image\/(png|jpeg|svg\+xml|webp)$/.test(arq.type)) throw new Error("use PNG, JPG, SVG ou WebP");
  if(arq.size > 5 * 1024 * 1024) throw new Error("a imagem passa de 5 MB");
  const dataUrl = await new Promise((res, rej)=>{ const f = new FileReader(); f.onload = () => res(f.result); f.onerror = () => rej(new Error("leitura falhou")); f.readAsDataURL(arq); });
  if(arq.type === "image/svg+xml") return dataUrl;           /* SVG em <img> não roda script */
  const img = await new Promise((res, rej)=>{ const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("imagem inválida")); i.src = dataUrl; });
  const k = Math.min(1, 600 / img.width), c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL(arq.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.9);
}
/* ---------- Telas: empresas, setores, mapeamentos ---------- */
async function topo(modo, titulo, sub){
  $("#bVoltar").hidden = modo === "raiz";
  $("#status").hidden = modo !== "editor";
  $("#hSub").textContent = sub || "TI na Prática · Metodologia VSA";
  $("#hTitulo").textContent = titulo || "Mapas de processo";
  $("#topActs").innerHTML = modo === "raiz" ? `${instalar?`<button class="btn" type="button" data-act="instalar">Instalar app</button>`:""}<button class="btn" type="button" data-act="ia-config">Ajustes</button>` : "";
}
let voltarPara = "";
function cardMapa(m){
  const p = progresso(m), c = calc(m);
  return `<article class="pcard"><span class="pill" data-s="${esc(m.situacao)}">${esc(m.situacao)}${m.versao?` · v${m.versao}`:""}</span><h3>${esc(m.escopo.processo || "Sem nome")}</h3>
    <div class="meta">${esc([empresaDe(m.empresa_id)?.nome, setorDe(m.setor_id)?.nome].filter(Boolean).join(" · ") || "Sem pasta")}</div>
    <div class="meta">${c.et.filter(x=>m.etapas[x.i].nome.trim()).length} etapas · tempo total ${esc(fmt(c.total))} · atualizado em ${esc(quando(m.atualizado_em))}</div>
    <div class="prog" title="${p}% preenchido"><i style="width:${p}%"></i></div>
    <div class="acts"><button class="btn sm pri" type="button" data-abrir="${esc(m.id)}">Abrir</button><button class="btn sm" type="button" data-duplicar="${esc(m.id)}">Duplicar</button><button class="btn sm ghost" type="button" data-apagar-mapa="${esc(m.id)}">Apagar</button></div></article>`;
}
function formNome(acao, rot, valor = "", extra = ""){
  return `<form class="filtros" data-form="${acao}" ${extra}><input type="text" name="nome" value="${esc(valor)}" placeholder="${esc(rot)}" aria-label="${esc(rot)}" required maxlength="80"><button class="btn pri" type="submit">Salvar</button><button class="btn" type="button" data-act="cancelar-form">Cancelar</button></form>`;
}
async function telaRaiz(){
  pararMic(); S = null; voltarPara = ""; await topo("raiz", "Mapas de processo");
  await carregarPastas();
  const mapas = (await Store.todos("mapeamentos")).map(normalizar);
  const ult = await Store.meta("ultimoBackup");
  const q = busca.trim().toLowerCase();
  const achados = q ? mapas.filter(m=>[m.escopo.processo, m.escopo.dono, empresaDe(m.empresa_id)?.nome, setorDe(m.setor_id)?.nome].join(" ").toLowerCase().includes(q)) : [];
  const soltos = mapas.filter(m=>!empresaDe(m.empresa_id));
  $("#app").innerHTML = `<div class="page">
    <div class="home-h"><div><h2>Empresas</h2><p>Organize por empresa e setor. Cada mapeamento guarda as versões e o histórico, fica neste aparelho e funciona sem internet.</p></div>
      <div class="acts"><button class="btn" type="button" data-act="novo-exemplo">Ver um exemplo</button><button class="btn pri" type="button" data-act="nova-empresa">Nova empresa</button></div></div>
    <div id="formArea"></div>
    ${mapas.length ? `<div class="filtros"><input type="search" id="busca" placeholder="Buscar mapeamento em todas as empresas" value="${esc(busca)}" aria-label="Buscar mapeamentos"></div>` : ""}
    ${q ? (achados.length ? `<div class="cards">${achados.map(cardMapa).join("")}</div>` : `<p class="vazio">Nada encontrado.</p>`) : `
    ${EMPRESAS.length || soltos.length ? `<div class="cards">${EMPRESAS.map(e=>{ const ss = SETORES.filter(s=>s.empresa_id===e.id), ms = mapas.filter(m=>m.empresa_id===e.id);
      return `<a class="pcard pasta" href="#e/${esc(e.id)}"><span class="pill">Empresa</span><h3>${esc(e.nome)}</h3><div class="meta">${ss.length} ${ss.length===1?"setor":"setores"} · ${ms.length} ${ms.length===1?"mapeamento":"mapeamentos"}</div></a>`; }).join("")}
      ${soltos.length ? `<a class="pcard pasta" href="#sem"><span class="pill">Sem pasta</span><h3>Mapeamentos sem empresa</h3><div class="meta">${soltos.length} ${soltos.length===1?"mapeamento":"mapeamentos"}</div></a>` : ""}</div>`
      : `<div class="empty"><h3>Comece por uma empresa</h3><p>Crie a empresa, depois os setores, e mapeie os processos de cada setor. Ou abra o exemplo da Distribuidora Porto Claro (fictícia), com duas versões e o antes × depois.</p><div class="acts"><button class="btn pri" type="button" data-act="nova-empresa">Nova empresa</button><button class="btn" type="button" data-act="novo-exemplo">Ver um exemplo</button></div></div>`}`}
    <div class="backup"><p>${ult ? `Último backup: ${esc(quando(ult))}.` : "Ainda não há backup."} O backup é um arquivo com todas as empresas, setores, mapeamentos, versões e dados importados.</p>
      <div class="acts"><button class="btn sm" type="button" data-act="exportar"${mapas.length?"":" disabled"}>Fazer backup</button><button class="btn sm" type="button" data-act="importar">Restaurar backup</button></div></div>
    <p class="hint" style="margin-top:16px">Versão ${VERSAO_APP} · TI na Prática.</p></div>`;
  const b = $("#busca"); if(b) b.addEventListener("input", ()=>{ busca = b.value; clearTimeout(telaRaiz.t); telaRaiz.t = setTimeout(async()=>{ const pos = b.selectionStart; await telaRaiz(); const nb = $("#busca"); if(nb){ nb.focus(); nb.setSelectionRange(pos,pos); } }, 250); });
}
async function telaEmpresa(id){
  pararMic(); S = null; await carregarPastas();
  const e = empresaDe(id); if(!e){ location.replace("#"); return; }
  voltarPara = ""; await topo("pasta", e.nome, "Empresa");
  const mapas = (await Store.todos("mapeamentos")).map(normalizar).filter(m=>m.empresa_id === id);
  const ss = SETORES.filter(s=>s.empresa_id === id);
  const semSetor = mapas.filter(m=>!setorDe(m.setor_id));
  $("#app").innerHTML = `<div class="page">
    <div class="home-h"><div><h2>Setores</h2><p>Cada setor guarda os mapeamentos dos processos dele.</p></div>
      <div class="acts"><button class="btn" type="button" data-act="renomear-empresa" data-id="${esc(id)}">Renomear</button><button class="btn ghost" type="button" data-act="apagar-empresa" data-id="${esc(id)}">Apagar empresa</button><button class="btn pri" type="button" data-act="novo-setor" data-id="${esc(id)}">Novo setor</button></div></div>
    <div id="formArea"></div>
    ${ss.length ? `<div class="cards">${ss.map(s=>{ const n = mapas.filter(m=>m.setor_id===s.id).length; return `<a class="pcard pasta" href="#s/${esc(s.id)}"><span class="pill">Setor</span><h3>${esc(s.nome)}</h3><div class="meta">${n} ${n===1?"mapeamento":"mapeamentos"}</div></a>`; }).join("")}</div>`
      : `<div class="empty"><h3>Nenhum setor ainda</h3><p>Crie o primeiro setor para mapear os processos dele.</p><div class="acts"><button class="btn pri" type="button" data-act="novo-setor" data-id="${esc(id)}">Novo setor</button></div></div>`}
    ${semSetor.length ? `<h3 style="margin:20px 0 10px;font-size:17px">Sem setor</h3><div class="cards">${semSetor.map(cardMapa).join("")}</div>` : ""}</div>`;
}
async function telaSetor(id){
  pararMic(); S = null; await carregarPastas();
  const s = setorDe(id); if(!s){ location.replace("#"); return; }
  const e = empresaDe(s.empresa_id); voltarPara = e ? "e/" + e.id : "";
  await topo("pasta", s.nome, e ? e.nome + " · Setor" : "Setor");
  const mapas = (await Store.todos("mapeamentos")).map(normalizar).filter(m=>m.setor_id === id).sort((a,b)=>String(b.atualizado_em).localeCompare(String(a.atualizado_em)));
  $("#app").innerHTML = `<div class="page">
    <div class="home-h"><div><h2>Mapeamentos</h2><p>Os processos mapeados neste setor, com as versões de cada um.</p></div>
      <div class="acts"><button class="btn" type="button" data-act="renomear-setor" data-id="${esc(id)}">Renomear</button><button class="btn ghost" type="button" data-act="apagar-setor" data-id="${esc(id)}">Apagar setor</button><button class="btn pri" type="button" data-act="novo-no-setor" data-id="${esc(id)}">Novo mapeamento</button></div></div>
    <div id="formArea"></div>
    ${mapas.length ? `<div class="cards">${mapas.map(cardMapa).join("")}</div>` : `<div class="empty"><h3>Nenhum mapeamento neste setor</h3><p>Mapeie o primeiro processo do setor.</p><div class="acts"><button class="btn pri" type="button" data-act="novo-no-setor" data-id="${esc(id)}">Novo mapeamento</button></div></div>`}</div>`;
}
async function telaSem(){
  pararMic(); S = null; voltarPara = ""; await carregarPastas(); await topo("pasta", "Sem pasta", "Mapeamentos sem empresa");
  const mapas = (await Store.todos("mapeamentos")).map(normalizar).filter(m=>!empresaDe(m.empresa_id));
  $("#app").innerHTML = `<div class="page"><p class="hint" style="margin-bottom:12px">Abra o mapeamento e escolha a empresa e o setor na etapa 1 para guardar numa pasta.</p>${mapas.length ? `<div class="cards">${mapas.map(cardMapa).join("")}</div>` : `<p class="vazio">Nenhum mapeamento sem pasta.</p>`}</div>`;
}
function pastaSel(){
  const ss = SETORES.filter(s=>s.empresa_id === S.empresa_id);
  return `<div class="fld"><label class="lab" for="pEmp">Empresa</label><div class="ctl"><select id="pEmp" data-pasta="empresa"><option value="">Sem empresa</option>${EMPRESAS.map(e=>`<option value="${esc(e.id)}"${e.id===S.empresa_id?" selected":""}>${esc(e.nome)}</option>`).join("")}</select></div></div>
    <div class="fld"><label class="lab" for="pSet">Setor</label><div class="ctl"><select id="pSet" data-pasta="setor"><option value="">Sem setor</option>${ss.map(s=>`<option value="${esc(s.id)}"${s.id===S.setor_id?" selected":""}>${esc(s.nome)}</option>`).join("")}</select></div></div>`;
}
function renderNav(){
  let h = "", g = "", n = 0;
  SECS.forEach((s,i)=>{ if(s.grp !== g){ g = s.grp; h += `<div class="grp">${esc(g)}</div>`; }
    if(!s.sigla) n++;
    h += `<button type="button" class="go" data-go="${i}"${i===cur?' aria-current="step"':""}><span class="n">${s.sigla || n}</span><span>${esc(s.nome)}</span>${s.feito(S)?'<span class="feito" aria-label="preenchido"></span>':""}</button>`; });
  const nav = $("#trilha"); if(nav){ nav.innerHTML = h; const a = nav.querySelector('[aria-current="step"]'); if(a && nav.scrollWidth > nav.clientWidth) a.scrollIntoView({inline:"center",block:"nearest"}); }
}
async function telaEditor(){
  const set = setorDe(S.setor_id), emp = empresaDe(S.empresa_id);
  voltarPara = set ? "s/" + set.id : emp ? "e/" + emp.id : "sem";
  await topo("editor", S.escopo.processo || "Novo mapeamento", [emp?.nome, set?.nome].filter(Boolean).join(" · ") || "Mapa de processo");
  const s = SECS[cur];
  $("#app").innerHTML = `<div class="wrap"><nav class="trilha" id="trilha" aria-label="Etapas do mapeamento"></nav><main>${s.r()}<div class="pager">${cur>0?`<button class="btn" type="button" data-go="${cur-1}">← ${esc(SECS[cur-1].nome)}</button>`:"<span></span>"}${cur<SECS.length-1?`<button class="btn pri" type="button" data-go="${cur+1}">${esc(SECS[cur+1].nome)} →</button>`:""}</div></main></div>`;
  renderNav(); atualizar(); marcarMic();
  if(s.sigla === "F") mostrarFluxo(false);
  estado(S.versao ? `v${S.versao}${S.alterado?" · alterado":""} · salvo no aparelho` : "Salvo no aparelho", "ok");
}
function atualizar(){
  if(!S) return;
  const c = calc();
  const vis = $("#mapaVis");
  if(vis){
    const et = c.et.filter(x=>S.etapas[x.i].nome.trim() || x.trab || x.esp);
    vis.innerHTML = et.length ? `<div class="flow">${et.map((x,k)=>`<div class="box${x.i===c.g?" gargalo":""}"><b>${esc(x.nome||"Etapa "+(x.i+1))}</b><span>${esc(x.quem)}</span><span class="t">trabalho ${esc(fmt(x.trab))}</span>${x.volta?`<span>↩ ${esc(x.volta)}</span>`:""}</div>${k<et.length-1?`<div class="lig${x.i===c.g?" max":""}"><div class="esp">${esc(fmt(x.esp))}</div><div class="seta"></div><div class="barra" style="width:${c.max?Math.max(4,Math.round(x.esp/c.max*100)):0}%"></div></div>`:""}`).join("")}</div>` : `<p class="vazio">As caixas aparecem aqui conforme você preenche as etapas abaixo.</p>`;
    $("#mapaKpi").innerHTML = [["Trabalho",fmt(c.trab)],["Espera",fmt(c.esp)],["Tempo total",fmt(c.total)],["Parte que é espera",c.pctEsp+"%"]].map(([k,v])=>`<div class="kpi"><small>${k}</small><b>${esc(v)}</b></div>`).join("");
    $("#mapaNota").textContent = c.g>=0 ? `A maior espera é depois de "${S.etapas[c.g].nome||"etapa "+(c.g+1)}": ${fmt(c.max)}. É ali que se mexe primeiro.` : "A espera depois da última etapa costuma ser zero.";
    document.querySelectorAll("[data-gtag]").forEach(t=> t.hidden = +t.dataset.gtag !== c.g);
    document.querySelectorAll("[data-etapa]").forEach(r=> r.classList.toggle("gargalo", +r.dataset.etapa === c.g));
  }
  const rk = $("#gutRank");
  if(rk) rk.innerHTML = c.gut.length ? c.gut.map(m=>`<li>${esc(m.texto)}<span class="pts">${m.pts}</span></li>`).join("") : `<li class="vazio">Escreva as melhorias abaixo.</li>`;
  const cd = $("#candidata");
  if(cd) cd.innerHTML = c.cand ? `<p style="margin:0"><b>Primeira candidata:</b> ${esc(c.cand.t.texto)} (${c.cand.s} de 4 sinais${c.cand.t.folha?", passa no teste da folha":""}).</p><p class="hint">A candidata é a tarefa com mais sinais. Antes de automatizar, confira com quem faz a tarefa se os sinais marcados são verdade.</p>` : `<p class="vazio">Escreva as tarefas que se repetem abaixo.</p>`;
}
function estado(t,k=""){ const el = $("#status"); el.textContent = t; el.dataset.k = k; }

/* ---------- Salvar no aparelho ---------- */
function mudou(){
  if(!S) return;
  S.alterado = true; estado("Salvando…");
  clearTimeout(timer); timer = setTimeout(gravar, 500);
}
function gravar(){
  if(!S) return salvando;
  clearTimeout(timer);
  S.atualizado_em = new Date().toISOString();
  const copia = JSON.parse(JSON.stringify(S)), fonte = FONTE;
  salvando = salvando.then(()=>Store.salvar("mapeamentos", copia)).then(()=> fonte && fonte.mapa_id === copia.id ? Store.salvar("fontes", fonte) : null)
    .then(()=>{ if(S && S.id === copia.id) estado(`${S.versao ? `v${S.versao}${S.alterado?" · alterado":""} · ` : ""}salvo às ${new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}`,"ok"); })
    .catch(e=>{ estado("Não foi possível salvar","bad"); toast("Não foi possível salvar no aparelho: " + (e && e.message || "erro") + ". Faça um backup."); });
  return salvando;
}
document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState === "hidden" && S) gravar(); });
window.addEventListener("pagehide", ()=>{ if(S) gravar(); });

/* ---------- Rotas (o botão Voltar do Android sobe um nível) ---------- */
async function abrirMapa(id){
  const r = await Store.um("mapeamentos", id);
  if(!r) return false;
  if(!S || S.id !== r.id){ pararMic(); S = normalizar(r); verVersao = null; await carregarVersoes(S.id); FONTE = S.fonte_id ? (await Store.um("fontes", S.fonte_id)) || null : null; }
  return true;
}
async function rota(){
  const h = decodeURIComponent(location.hash.replace(/^#/,""));
  if(S) await gravar();
  let m;
  if(h === "config") return telaConfig();
  if(h === "sem") return telaSem();
  if((m = h.match(/^e\/(.+)$/))) return telaEmpresa(m[1]);
  if((m = h.match(/^s\/(.+)$/))) return telaSetor(m[1]);
  if(h === "novo" || (m = h.match(/^novo\/(.+)$/))){ await carregarPastas(); const n = novo(); const s = m && setorDe(m[1]);
    if(s){ n.setor_id = s.id; n.empresa_id = s.empresa_id; n.escopo.area = s.nome; n.escopo.empresa = empresaDe(s.empresa_id)?.nome || ""; }
    await Store.salvar("mapeamentos", n); location.replace("#p/" + n.id); return; }
  if((m = h.match(/^p\/([^/]+)(?:\/(\d+))?$/))){
    await carregarPastas();
    if(!(await abrirMapa(m[1]))){ toast("Esse mapeamento não existe mais neste aparelho."); location.replace("#"); return; }
    cur = Math.min(+(m[2]||0), SECS.length-1); await telaEditor(); window.scrollTo({top:0}); return;
  }
  return telaRaiz();
}
window.addEventListener("hashchange", rota);
function irPara(i){ location.hash = "p/" + encodeURIComponent(S.id) + "/" + i; }

/* ---------- Pastas: criar, renomear, apagar ---------- */
async function criarExemplo(){
  await carregarPastas();
  let emp = EMPRESAS.find(e=>e.nome === "Distribuidora Porto Claro (fictícia)");
  if(!emp){ emp = {id:novoId(), nome:"Distribuidora Porto Claro (fictícia)", criado_em:new Date().toISOString()}; await Store.salvar("empresas", emp); }
  let set = SETORES.find(s=>s.empresa_id === emp.id && s.nome === "Compras");
  if(!set){ set = {id:novoId(), empresa_id:emp.id, nome:"Compras", criado_em:new Date().toISOString()}; await Store.salvar("setores", set); }
  await carregarPastas();
  S = exemplo(); S.empresa_id = emp.id; S.setor_id = set.id; S.escopo.empresa = emp.nome; S.escopo.area = set.nome; VERS = []; FONTE = null;
  await Store.salvar("mapeamentos", JSON.parse(JSON.stringify(S)));
  await salvarVersao("Como é hoje (AS-IS)", "Mapeado com a equipe de compras (exemplo)");
  S.etapas[2].espera = {v:"1", u:"dias"}; S.etapas[2].obs = "Aviso automático para o diretor e lembrete se passar de 1 dia";
  S.etapas[1].volta = ""; S.etapas[1].obs = "O pedido já chega com a cotação (lista do que precisa trazer)";
  S.etapas[0].espera = {v:"4", u:"h"}; S.etapas[1].espera = {v:"4", u:"h"};
  await salvarVersao("Como deve ser (TO-BE)", "Proposta depois do diagnóstico (exemplo)");
  return S.id;
}
async function salvarForm(acao, nome, id){
  nome = nome.trim(); if(!nome) return;
  const agora = new Date().toISOString();
  if(acao === "nova-empresa"){ const e = {id:novoId(), nome, criado_em:agora}; await Store.salvar("empresas", e); location.hash = "e/" + e.id; return; }
  if(acao === "novo-setor"){ const s = {id:novoId(), empresa_id:id, nome, criado_em:agora}; await Store.salvar("setores", s); location.hash = "s/" + s.id; return; }
  if(acao === "renomear-empresa"){ const e = await Store.um("empresas", id); e.nome = nome; await Store.salvar("empresas", e);
    for(const m of (await Store.todos("mapeamentos")).filter(x=>x.empresa_id === id)){ m.escopo.empresa = nome; await Store.salvar("mapeamentos", m); } telaEmpresa(id); return; }
  if(acao === "renomear-setor"){ const s = await Store.um("setores", id); s.nome = nome; await Store.salvar("setores", s);
    for(const m of (await Store.todos("mapeamentos")).filter(x=>x.setor_id === id)){ m.escopo.area = nome; await Store.salvar("mapeamentos", m); } telaSetor(id); return; }
}
function abrirForm(acao, rot, valor, id){ const a = $("#formArea"); if(!a) return; a.innerHTML = formNome(acao, rot, valor, id ? `data-id="${esc(id)}"` : ""); a.querySelector("input").focus(); }
document.addEventListener("submit", async ev=>{
  const f = ev.target.closest("form[data-form]"); if(!f) return; ev.preventDefault();
  await salvarForm(f.dataset.form, f.elements.nome.value, f.dataset.id);
});
function confirmarInline(botao, texto, acao){
  const area = botao.closest(".pcard, .home-h, .row, .card") || botao.parentElement;
  if(area.querySelector(".confirm")) return;
  const c = document.createElement("div"); c.className = "confirm";
  c.innerHTML = `${esc(texto)} <button class="btn sm" type="button" data-sim>Confirmar</button><button class="btn sm" type="button" data-nao>Cancelar</button>`;
  area.appendChild(c);
  c.addEventListener("click", async e=>{ e.stopPropagation(); if(e.target.closest("[data-nao]")) c.remove(); if(e.target.closest("[data-sim]")){ c.remove(); await acao(); } });
}

/* ---------- Eventos ---------- */
const app = $("#app");
app.addEventListener("input", ev=>{
  const p = ev.target.dataset.path; if(!p || !S) return;
  set(p, ev.target.type === "checkbox" ? ev.target.checked : ev.target.value);
  mudou(); atualizar();
  if(p === "escopo.processo") $("#hTitulo").textContent = S.escopo.processo || "Novo mapeamento";
  const t = ev.target.closest(".row")?.querySelector(".row-h strong");
  if(t && /\.(texto|nome|oque)$/.test(p)) t.textContent = ev.target.value || "Sem nome";
});
app.addEventListener("change", async ev=>{
  const el = ev.target;
  if(S && el.dataset.pasta){
    if(el.dataset.pasta === "empresa"){ S.empresa_id = el.value || null; const s0 = SETORES.find(s=>s.empresa_id === S.empresa_id); S.setor_id = s0 ? s0.id : null; }
    else S.setor_id = el.value || null;
    S.escopo.empresa = empresaDe(S.empresa_id)?.nome || ""; S.escopo.area = setorDe(S.setor_id)?.nome || "";
    mudou(); telaEditor(); return;
  }
  if(S && el.dataset.vinc === "setor"){ await carregarMapasEmpresa(); const ms = [...MAPAS_EMP.values()].filter(m=>m.setor_id === el.value && m.id !== S.id);
    $("#vMapa").innerHTML = ms.map(m=>`<option value="${esc(m.id)}">${esc(m.escopo.processo || "Sem nome")}</option>`).join("") + `<option value="novo">Criar um mapeamento novo nesse setor</option>`; return; }
  if(S && el.id === "fVinc"){ fluxoVinculos = el.checked; regerarFluxo(el); return; }
  if(S && el.dataset.col && FONTE){ FONTE.mapa = Object.assign({}, FONTE.mapa, {[el.dataset.col]: el.value}); FONTE.analise = null; mudou(); return; }
  if(S && el.dataset.cmp){ verVersao = Object.assign({}, verVersao || {}, {[el.dataset.cmp]: el.value}); telaEditor(); return; }
  if(S && el.matches("select,input[type=checkbox]")){ const p = el.dataset.path; if(p){ set(p, el.type==="checkbox"?el.checked:el.value); mudou(); atualizar(); } renderNav(); }
});
document.addEventListener("click", async ev=>{
  const b = ev.target.closest("button"); if(!b || b.disabled) return;
  if(b.id === "bVoltar"){ location.hash = voltarPara; return; }
  if(b.id === "bAtualizar"){ if(novoSW) novoSW.postMessage("atualizar"); return; }
  if(b.dataset.mic){ clicarMic(b.dataset.mic); return; }
  if(b.dataset.go !== undefined){ irPara(+b.dataset.go); return; }
  if(b.dataset.abrir){ location.hash = "p/" + encodeURIComponent(b.dataset.abrir); return; }
  if(b.dataset.duplicar){ const o = normalizar(await Store.um("mapeamentos", b.dataset.duplicar)); const agora = new Date().toISOString();
    Object.assign(o, {id:novoId(), criado_em:agora, atualizado_em:agora, situacao:"Rascunho", exemplo:false, versao:0, alterado:true, fonte_id:null, analises:[]}); o.escopo.processo = (o.escopo.processo || "Sem nome") + " (cópia)";
    await Store.salvar("mapeamentos", o); toast("Cópia criada, sem as versões."); rota(); return; }
  if(b.dataset.apagarMapa){ confirmarInline(b, "Apagar este mapeamento, as versões e os dados importados?", async()=>{ const id = b.dataset.apagarMapa; const m = await Store.um("mapeamentos", id);
    for(const v of (await Store.todos("versoes")).filter(v=>v.mapa_id === id)) await Store.apagar("versoes", v.id);
    if(m && m.fonte_id) await Store.apagar("fontes", m.fonte_id);
    await Store.apagar("mapeamentos", id); toast("Mapeamento apagado."); rota(); }); return; }
  if(b.dataset.modo){ fluxoModo = b.dataset.modo; regerarFluxo(b); return; }
  if(b.dataset.desvincular !== undefined){ const e = S.etapas[+b.dataset.desvincular]; if(e){ e.passa_para = ""; } await carregarMapasEmpresa(); S.fluxo_xml = gerarBpmnXml(); S.fluxo_editado = false; mudou(); telaEditor(); return; }
  if(b.dataset.ver){ verVersao = Object.assign({}, verVersao || {}, {rel: verVersao && verVersao.rel === b.dataset.ver ? null : b.dataset.ver}); telaEditor(); return; }
  if(b.dataset.restaurar){ confirmarInline(b, "Restaurar esta versão? A versão de trabalho atual é guardada antes, se tiver alterações.", async()=>{
    const v = VERS.find(x=>x.id === b.dataset.restaurar); if(!v) return;
    if(S.alterado) await salvarVersao("Revisão", "Guardada antes de restaurar a v" + v.numero);
    const keep = {id:S.id, empresa_id:S.empresa_id, setor_id:S.setor_id, versao:S.versao, fonte_id:S.fonte_id, analises:S.analises, criado_em:S.criado_em};
    S = Object.assign(normalizar(v.dados), keep, {alterado:true, versao_tipo:"restaurada da v" + v.numero}); mudou(); toast("Versão v" + v.numero + " restaurada na versão de trabalho."); irPara(2); }); return; }
  const a = b.dataset.act;
  if(a === "novo-exemplo"){ const id = await criarExemplo(); location.hash = "p/" + id; }
  else if(a === "nova-empresa") abrirForm("nova-empresa", "Nome da empresa");
  else if(a === "novo-setor") abrirForm("novo-setor", "Nome do setor", "", b.dataset.id);
  else if(a === "renomear-empresa") abrirForm("renomear-empresa", "Nome da empresa", empresaDe(b.dataset.id)?.nome, b.dataset.id);
  else if(a === "renomear-setor") abrirForm("renomear-setor", "Nome do setor", setorDe(b.dataset.id)?.nome, b.dataset.id);
  else if(a === "cancelar-form"){ const f = $("#formArea"); if(f) f.innerHTML = ""; }
  else if(a === "apagar-empresa"){ const id = b.dataset.id; if(SETORES.some(s=>s.empresa_id === id) || (await Store.todos("mapeamentos")).some(m=>m.empresa_id === id)){ toast("Apague ou mova os setores e mapeamentos antes de apagar a empresa."); return; }
    confirmarInline(b, "Apagar a empresa?", async()=>{ await Store.apagar("empresas", id); location.hash = ""; }); }
  else if(a === "apagar-setor"){ const id = b.dataset.id; if((await Store.todos("mapeamentos")).some(m=>m.setor_id === id)){ toast("Apague ou mova os mapeamentos antes de apagar o setor."); return; }
    const s = setorDe(id); confirmarInline(b, "Apagar o setor?", async()=>{ await Store.apagar("setores", id); location.hash = s ? "e/" + s.empresa_id : ""; }); }
  else if(a === "novo-no-setor") location.hash = "novo/" + b.dataset.id;
  else if(a === "instalar" && instalar){ instalar.prompt(); const r = await instalar.userChoice; instalar = null; if(r.outcome === "accepted") toast("App instalado. Ele aparece na tela inicial."); topo("raiz", "Mapas de processo"); }
  else if(a === "ia-config") location.hash = "config";
  else if(a === "logo-trocar") $("#arqLogo").click();
  else if(a === "logo-padrao"){ await salvarMarca({logo:null, fundo:"escuro"}); toast("Logo do TI na Prática de volta."); telaConfig(); }
  else if(a === "ia-salvar") salvarConfig();
  else if(a === "ia-testar") testarChave();
  else if(a === "ia-apagar"){ await Store.meta("ia", Object.assign(await cfgIA(), {chave:""})); toast("Chave apagada deste aparelho."); telaConfig(); }
  else if(a === "ia-analisar") analisarIA();
  else if(a === "ia-aplicar-tobe") confirmarInline(b, "Trocar as etapas do mapa pela proposta? A versão atual é guardada antes.", aplicarTOBE);
  else if(a === "ia-aplicar-extras") aplicarExtras();
  else if(a === "importar-csv") $("#arqCsv").click();
  else if(a === "remover-fonte") confirmarInline(b, "Remover os dados importados deste mapeamento?", async()=>{ if(FONTE) await Store.apagar("fontes", FONTE.id); FONTE = null; S.fonte_id = null; mudou(); telaEditor(); });
  else if(a === "analisar-fonte"){ if(!FONTE) return; FONTE.analise = analisarFonte(FONTE); mudou(); telaEditor(); }
  else if(a === "etapas-do-sistema") confirmarInline(b, "Trocar as etapas do mapa pelas do sistema? A versão atual é guardada antes.", async()=>{
    const an = FONTE && FONTE.analise; if(!an || an.erro) return;
    if(S.alterado || !S.versao) await salvarVersao(S.versao ? "Revisão" : "Como é hoje (AS-IS)", "Guardada antes de montar o mapa com os dados do sistema");
    S.etapas = an.etapas.map(e=>Object.assign(ROW.etapas(), {nome:e.etapa, quem:e.quem.join(", "), ferramenta:"Sistema", trab:{v:String(an.comFim?e.trabalho_mediana:0),u:"min"}, espera:{v:String(an.comFim?e.espera_mediana:e.duracao_mediana),u:"min"}, obs:`Do sistema: ${e.n} registros (mediana)`}));
    mudou(); toast("Mapa montado com as etapas do sistema. Compare com a versão anterior em Versões."); irPara(2); });
  else if(a === "vincular") vincular();
  else if(a === "fluxo-gerar"){ if(S.fluxo_editado) confirmarInline(b, "Gerar de novo e perder os ajustes feitos à mão?", ()=>mostrarFluxo(true)); else mostrarFluxo(true); }
  else if(a === "fluxo-ajustar") enquadrar();
  else if(a === "fluxo-bpmn"){ if(!S.fluxo_xml) return toast("Gere o fluxograma primeiro."); baixar(`fluxograma-${slug(S.escopo.processo)}.bpmn`, S.fluxo_xml, "application/xml"); }
  else if(a === "fluxo-svg"){ if(!S.fluxo_svg) return toast("Gere o fluxograma primeiro."); baixar(`fluxograma-${slug(S.escopo.processo)}.svg`, S.fluxo_svg, "image/svg+xml"); }
  else if(a === "fluxo-png") baixarPng();
  else if(a === "salvar-versao"){ const tipo = $("#vTipo").value, nota = S.nota_versao || ""; await salvarVersao(tipo, nota); S.nota_versao = ""; await gravar(); toast(`Versão v${S.versao} guardada.`); telaEditor(); }
  else if(a === "exportar") exportar();
  else if(a === "importar") $("#arqImport").click();
  else if(a === "add"){ S[b.dataset.list].push(ROW[b.dataset.list]()); mudou(); telaEditor(); }
  else if(a === "rm"){ S[b.dataset.list].splice(+b.dataset.i,1); if(!S[b.dataset.list].length) S[b.dataset.list].push(ROW[b.dataset.list]()); mudou(); telaEditor(); }
  else if(a === "up" || a === "down"){ const l = S[b.dataset.list], i = +b.dataset.i, j = a === "up" ? i-1 : i+1; if(j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; mudou(); telaEditor(); }
  else if(a === "imprimir") imprimir();
  else if(a === "compartilhar") compartilhar();
  else if(a === "baixar-html") baixar(`mapa-${slug(S.escopo.processo)}-${new Date().toISOString().slice(0,10)}.html`, await relDocumento(), "text/html");
  else if(a === "baixar-md") baixar(`mapa-${slug(S.escopo.processo)}-${new Date().toISOString().slice(0,10)}.md`, relMd(), "text/markdown");
  else if(a === "copiar") navigator.clipboard.writeText(relMd()).then(()=>toast("Texto do relatório copiado."),()=>toast("Não deu para copiar. Use Baixar (.md)."));
});
$("#arqLogo").addEventListener("change", async ev=>{ const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; if(!f) return;
  try{ const logo = await prepararLogo(f); await salvarMarca(Object.assign({}, MARCA, {logo})); toast("Logo trocado."); telaConfig(); }
  catch(e){ toast("Não foi possível usar a imagem: " + (e && e.message || "erro")); } });
document.addEventListener("change", async ev=>{ if(ev.target.id === "logoFundo"){ await salvarMarca(Object.assign({}, MARCA, {fundo: ev.target.value})); telaConfig(); } });
$("#arqCsv").addEventListener("change", async ev=>{ const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; if(f && S) importarCSV(f).catch(e=>toast("Não foi possível ler o arquivo: " + (e && e.message || "erro"))); });

/* ---------- Relatório: imprimir, compartilhar, baixar ---------- */
function imprimir(){
  pararMic();
  $("#printArea").innerHTML = relImpresso(logoAtual());
  const img = $("#printArea img"), ir = () => setTimeout(()=>window.print(), 50);
  if(img && !img.complete){ img.onload = ir; img.onerror = ir; } else ir();
}
window.addEventListener("afterprint", ()=>{ $("#printArea").innerHTML = ""; });
function baixar(nome, conteudo, tipo){
  const url = URL.createObjectURL(new Blob([conteudo], {type: tipo + ";charset=utf-8"}));
  const a = document.createElement("a"); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 4000); toast("Arquivo salvo em Downloads.");
}
async function compartilhar(){
  const titulo = "Mapa de processo: " + (S.escopo.processo || "Processo sem nome");
  try{
    const arq = new File([await relDocumento()], `mapa-${slug(S.escopo.processo)}.html`, {type:"text/html"});
    if(navigator.canShare && navigator.canShare({files:[arq]})){ await navigator.share({title:titulo, files:[arq]}); return; }
    if(navigator.share){ await navigator.share({title:titulo, text:relMd()}); return; }
    toast("Este aparelho não compartilha daqui. Use Baixar ou Copiar texto.");
  }catch(e){ if(e && e.name !== "AbortError") toast("Não foi possível compartilhar."); }
}

/* ---------- Backup ---------- */
async function exportar(){
  const pacote = {app:"mapa-de-processo", versao:VERSAO_APP, exportado_em:new Date().toISOString()};
  for(const s of ["empresas","setores","mapeamentos","versoes","fontes"]) pacote[s] = await Store.todos(s);
  pacote.marca = MARCA;
  baixar(`backup-mapas-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(pacote), "application/json");
  await Store.meta("ultimoBackup", new Date().toISOString()); rota();
}
$("#arqImport").addEventListener("change", async ev=>{
  const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; if(!f) return;
  try{
    const d = JSON.parse(await f.text());
    const pac = Array.isArray(d) ? {mapeamentos:d} : d;
    if(!pac || !Array.isArray(pac.mapeamentos)) throw new Error("O arquivo não é um backup do Mapa de Processo.");
    let novos = 0, atualizados = 0;
    if(pac.marca && typeof pac.marca === "object" && !MARCA.logo && (await Store.meta("marca")) == null){ await salvarMarca({logo: typeof pac.marca.logo === "string" && pac.marca.logo.startsWith("data:image/") ? pac.marca.logo : null, fundo: pac.marca.fundo === "claro" ? "claro" : "escuro"}); }
    for(const s of ["empresas","setores","versoes","fontes"]) for(const r of (pac[s] || [])){ if(r && r.id && !(await Store.um(s, r.id))){ await Store.salvar(s, r); novos++; } }
    for(const r of pac.mapeamentos){
      if(!r || typeof r !== "object" || !r.escopo) continue;
      const m = normalizar(r); if(!r.id) m.id = novoId();
      const atual = await Store.um("mapeamentos", m.id);
      if(!atual){ await Store.salvar("mapeamentos", m); novos++; }
      else if(String(m.atualizado_em) > String(atual.atualizado_em)){ await Store.salvar("mapeamentos", m); atualizados++; }
    }
    toast(`Backup restaurado: ${novos} itens novos, ${atualizados} mapeamentos atualizados. O que era mais novo no aparelho foi mantido.`);
    rota();
  }catch(e){ toast("Não foi possível restaurar: " + (e && e.message || "arquivo inválido")); }
});
/* ---------- Ditado por voz (Web Speech API do navegador) ---------- */
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
const ANDROID = /Android/i.test(navigator.userAgent);
let rec = null, micPath = null;
function clicarMic(path){
  if(!Rec){ toast("Este navegador não faz ditado. Use o microfone do teclado do celular."); return; }
  if(rec){ const mesmo = micPath === path; pararMic(); if(mesmo) return; }
  micPath = path;
  rec = new Rec(); rec.lang = "pt-BR"; rec.interimResults = true;
  rec.continuous = !ANDROID;   /* no Android, o modo contínuo repete frases: uma fala por toque */
  rec.onresult = e => {
    let final = "", parcial = "";
    if(ANDROID){ const r = e.results[e.results.length-1]; if(r.isFinal) final = r[0].transcript; else parcial = r[0].transcript; }
    else for(let i = e.resultIndex; i < e.results.length; i++){ const r = e.results[i]; if(r.isFinal) final += r[0].transcript; else parcial += r[0].transcript; }
    if(final) anexar(path, final);
    const p = document.querySelector('[data-partial="'+CSS.escape(path)+'"]'); if(p) p.textContent = parcial;
  };
  rec.onerror = e => {
    if(e.error === "not-allowed" || e.error === "service-not-allowed") toast("O microfone não foi liberado. Libere nas permissões do app ou use o microfone do teclado.");
    else if(e.error === "network") toast("O ditado precisa de internet. Sem conexão, use o microfone do teclado.");
    else if(e.error === "no-speech") toast("Não ouvi nada. Toque no microfone e fale de novo.");
  };
  rec.onend = () => { const p = document.querySelector('[data-partial="'+CSS.escape(path)+'"]'); if(p) p.textContent = ""; rec = null; micPath = null; marcarMic(); };
  try{ rec.start(); }catch(e){ rec = null; micPath = null; toast("Não foi possível ligar o microfone."); }
  marcarMic();
  if(ANDROID && !clicarMic.dica){ clicarMic.dica = true; toast("Fale; o ditado para sozinho na pausa. Toque de novo para continuar."); }
}
function anexar(path, texto){
  let atual = String(get(path) ?? ""), t = texto.trim(); if(!t) return;
  if(!atual.trim()) t = t.charAt(0).toUpperCase() + t.slice(1);
  const novoV = atual && !/\s$/.test(atual) ? atual + " " + t : atual + t;
  set(path, novoV);
  const el = sel(path); if(el){ el.value = novoV; el.dispatchEvent(new Event("input",{bubbles:true})); } else mudou();
}
function pararMic(){ if(rec){ try{ rec.stop(); }catch(e){} } }
function marcarMic(){ document.querySelectorAll(".mic").forEach(m=>{ const on = !!rec && m.dataset.mic === micPath; m.classList.toggle("on", on); m.setAttribute("aria-pressed", on ? "true" : "false"); }); }
if(!Rec) document.body.classList.add("sem-mic");

/* ---------- Instalação, atualização e armazenamento persistente ---------- */
let novoSW = null;
window.addEventListener("beforeinstallprompt", e=>{ e.preventDefault(); instalar = e; if(!S && !location.hash) topo("raiz", "Mapas de processo"); });
if("serviceWorker" in navigator){
  navigator.serviceWorker.register("sw.js").then(reg=>{
    const avisar = w => { novoSW = w; $("#bannerAtualizar").hidden = false; };
    if(reg.waiting && navigator.serviceWorker.controller) avisar(reg.waiting);
    reg.addEventListener("updatefound", ()=>{ const w = reg.installing; w && w.addEventListener("statechange", ()=>{ if(w.state === "installed" && navigator.serviceWorker.controller) avisar(w); }); });
  }).catch(()=>{});
  let recarregou = false;
  navigator.serviceWorker.addEventListener("controllerchange", ()=>{ if(recarregou) return; recarregou = true; (S ? gravar() : Promise.resolve()).then(()=>location.reload()); });
}

(async()=>{
  await Store.abrir();
  MARCA = Object.assign({logo:null, fundo:"escuro"}, (await Store.meta("marca")) || {}); aplicarMarca();
  if(navigator.storage && navigator.storage.persist){ try{ await navigator.storage.persist(); }catch(e){} }
  if(Store.reserva) toast("Este navegador não tem o armazenamento completo. Os dados ficam no modo simples; faça backup.");
  rota();
})();
