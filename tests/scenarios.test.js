// Tests des scénarios de choix, des absents et des accès par foyer (copie isolée, sans base de données).
// Lancer : npm i jsdom@24 && node tests/scenarios.test.js index.html
const {JSDOM}=require("jsdom");const fs=require("fs");
let html=fs.readFileSync(process.argv[2],"utf8").replace(/<script src=[^>]*><\/script>/g,"").replace(/<link[^>]*>/g,"");
const mk=(hash)=>{const dom=new JSDOM(html,{url:"https://test.local/"+hash,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){
  w.matchMedia=()=>({matches:true});w.HTMLElement.prototype.scrollIntoView=()=>{};w.__clip="";
  Object.defineProperty(w.navigator,"clipboard",{value:{writeText:async t=>{w.__clip=t}}});}});return dom};
let fail=0,ok=0;const check=(name,cond,info)=>{if(cond){ok++}else{fail++;console.log("ÉCHEC:",name,info||"")}};
const run=async(title,steps,expect)=>{
  const dom=mk("#orga"),w=dom.window,d=w.document;
  const q=s=>d.querySelector(s);
  for(const [kind,id] of steps){
    if(kind==="h")q(`[data-h="${id}"]`).click();
    if(kind==="p")q(`[data-p="${id}"]`).click();
    if(kind==="d")q(`.dish[data-d="${id}"]`).click();
    if(kind==="c")q("[data-abs]").click();
  }
  q("#cpcmd").click();await new Promise(r=>setTimeout(r,20));const order=w.__clip;
  q("#cpsrv").click();await new Promise(r=>setTimeout(r,20));const srv=w.__clip;
  const cnt=q("#cnt").textContent;const tribu=q("#tb").textContent;const star=q("#star").classList.contains("on");const warn=q("#cmdwarn").textContent;
  console.log("\n=== "+title+" ===\n"+order.trim()+"\n--- feuille ---\n"+srv.trim()+"\n--- jauge: "+cnt);
  expect({order,srv,cnt,tribu,star,warn,check:(n,c,i)=>check(title+" / "+n,c,i)});
  dom.window.close();
};
(async()=>{
await run("1 froide + plat",[["h","laura"],["p","laura"],["d","f1"],["d","p1"]],({order,srv,cnt,check})=>{
  check("froide",order.includes("1 × Rouget"));check("plat",order.includes("1 × Steak de biche"));check("total 51",order.includes("Total : 51 €"));check("jauge",cnt==="1 / 9");check("feuille",srv.includes("Steak de biche grillé (1) : Laura"))});
await run("1 chaude + plat",[["p","gaetan"],["d","c3"],["d","p2"]],({order,srv,cnt,check})=>{
  check("chaude",order.includes("1 × Tourte"));check("plat",order.includes("1 × Entrecôte"));check("total 58",order.includes("Total : 58 €"));check("feuille chaude",srv.includes("Tourte de cailles et ris de veau (1) : Gaëtan"));check("jauge",cnt==="1 / 9")});
await run("2 froides + plat",[["p","laura"],["d","f1"],["d","f2"],["d","p3"]],({order,srv,cnt,check})=>{
  check("f1",order.includes("1 × Rouget"));check("f2",order.includes("1 × Pressé"));check("total 71",order.includes("Total : 71 €"));check("jauge",cnt==="1 / 9")});
await run("2 chaudes + plat",[["p","laura"],["d","c1"],["d","c2"],["d","p4"]],({order,srv,cnt,check})=>{
  check("c1",order.includes("1 × Saint-Jacques"));check("c2",order.includes("1 × Raviole"));check("total 75",order.includes("Total : 75 €"));check("feuille",srv.includes("Saint-Jacques (1) : Laura")&&srv.includes("Raviole de homard (1) : Laura"))});
await run("1 froide + 1 chaude + plat",[["p","laura"],["d","f4"],["d","c4"],["d","p1"]],({order,check})=>{
  check("total 74",order.includes("Total : 74 €"))});
await run("3e entrée refusée",[["p","laura"],["d","f1"],["d","c1"],["d","c2"],["d","p1"]],({order,check})=>{
  check("pas de raviole",!order.includes("Raviole"));check("total 79",order.includes("Total : 79 €"))});
await run("retirer une entrée puis en ajouter une autre",[["p","laura"],["d","f1"],["d","c1"],["d","f1"],["d","c2"],["d","p1"]],({order,check})=>{
  check("pas de rouget",!order.includes("Rouget"));check("SJ + raviole",order.includes("Saint-Jacques")&&order.includes("Raviole"));check("total 80",order.includes("Total : 80 €"))});
await run("changer de plat",[["p","laura"],["d","f1"],["d","p1"],["d","p2"]],({order,check})=>{
  check("un seul plat",!order.includes("Steak")&&order.includes("1 × Cordon")===false&&order.includes("1 × Entrecôte"));check("total 50",order.includes("Total : 50 €"))});
await run("plat seul = incomplet",[["p","laura"],["d","p1"]],({order,cnt,check})=>{check("jauge 0",cnt==="0 / 9");check("plat compté",order.includes("1 × Steak"))});
await run("entrée seule = incomplet",[["p","laura"],["d","c1"]],({cnt,check})=>{check("jauge 0",cnt==="0 / 9")});
await run("9 convives, quantités cumulées",[
 ["h","laura"],["p","laura"],["d","f1"],["d","p1"],["p","gaetan"],["d","c1"],["d","p1"],
 ["h","sebastien"],["p","sebastien"],["d","f1"],["d","c1"],["d","p2"],["p","chloe"],["d","c2"],["d","c3"],["d","p3"],
 ["h","mickael"],["p","fanny"],["d","f2"],["d","p4"],["p","eva"],["d","c4"],["d","p2"],["p","mickael"],["d","f3"],["d","f4"],["d","p1"],
 ["h","philippe"],["p","philippe"],["d","c1"],["d","p3"],["p","patricia"],["d","f1"],["d","c1"],["d","p4"]],({order,srv,cnt,check})=>{
  check("jauge 9",cnt==="9 / 9");check("rouget x3",order.includes("3 × Rouget"));check("SJ x4",order.includes("4 × Saint-Jacques"));check("biche x3",order.includes("3 × Steak"));
  check("veau x2",order.includes("2 × Entrecôte"));check("dinde x2",order.includes("2 × Ballotine"));check("marcassin x2",order.includes("2 × Effiloché"));
  check("feuille SJ",srv.includes("Saint-Jacques (4) : Gaëtan, Sébastien, Philippe, Patricia"));
  const tot=3*22+24+22+22+4*28+23+30+23+3*29+2*28+2*25+2*24;check("total "+tot,order.includes("Total : "+tot.toLocaleString("fr-BE")+" €"),order.match(/Total.*/)[0])});
await run("absent : marqué complet, choix retirés",[["h","laura"],["p","laura"],["d","f1"],["d","p1"],["c","abs"]],({order,cnt,tribu,srv,check})=>{
  check("jauge 1",cnt==="1 / 9");check("plus de rouget",!order.includes("Rouget"));check("8 couverts",order.includes("pour 8 couverts (1 absent : Laura)"));check("tribu",tribu.includes("Absent·e"));check("feuille",srv.includes("ABSENTS\n- Laura"))});
await run("absent : clic sur un plat refusé",[["p","laura"],["c","abs"],["d","p1"]],({order,check})=>{check("pas de plat",!order.includes("Steak"))});
await run("absent puis présent à nouveau",[["p","laura"],["c","abs"],["c","abs"],["d","c1"],["d","p2"]],({order,cnt,check})=>{check("9 couverts",order.includes("pour 9 couverts\n"));check("jauge 1",cnt==="1 / 9");check("SJ",order.includes("1 × Saint-Jacques"))});
await run("8 complets + 1 absent = étoile allumée",[
 ["h","laura"],["p","laura"],["d","f1"],["d","p1"],["p","gaetan"],["d","c1"],["d","p1"],
 ["h","sebastien"],["p","sebastien"],["d","f1"],["d","p2"],["p","chloe"],["d","c2"],["d","p3"],
 ["h","mickael"],["p","fanny"],["d","f2"],["d","p4"],["p","eva"],["c","abs"],["p","mickael"],["d","f3"],["d","p1"],
 ["h","philippe"],["p","philippe"],["d","c1"],["d","p3"],["p","patricia"],["d","f1"],["d","p4"]],({order,cnt,star,warn,check})=>{
  check("jauge 9",cnt==="9 / 9");check("étoile",star);check("8 couverts",order.includes("pour 8 couverts (1 absent : Eva)"));check("message prêt",warn.includes("la commande peut partir"))});
console.log(`\nRÉSULTAT : ${ok} vérifications OK, ${fail} échec(s)`);
})();
// Tests d'accès par foyer
(async()=>{await new Promise(r=>setTimeout(r,1500));
const {JSDOM}=require("jsdom");
let f2=0,o2=0;const ck=(n,c)=>{if(c)o2++;else{f2++;console.log("ÉCHEC accès:",n)}};
const page=(hash,storage)=>{const dom=new JSDOM(html,{url:"https://test.local/"+hash,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.matchMedia=()=>({matches:true});w.HTMLElement.prototype.scrollIntoView=()=>{};for(const[k,v]of Object.entries(storage||{}))w.localStorage.setItem(k,v)}});return dom};
// 1. lien Sébastien sur un appareil qui avait le mode organisateur
let d=page("#sebastien",{"tribu-orga":"1"}).window.document;
ck("pas d'onglet commande",d.querySelector('a[href="#commande"]').hidden);
ck("choix des foyers masqué",d.querySelector("#homes").hidden);
ck("convives = Sébastien, Chloé",[...d.querySelectorAll("[data-p]")].map(b=>b.dataset.p).join()==="sebastien,chloe");
ck("pas de bouton Fanny",!d.querySelector('[data-p="fanny"]'));
// 2. lien Sébastien, clic sur un plat : enregistré pour Sébastien seulement
d.querySelector('.dish[data-d="p1"]').click();
ck("plat pour Sébastien",d.querySelector("#sel").textContent.includes("Sébastien")&&d.querySelector("#sel").textContent.includes("Steak"));
// 3. lien sans foyer, sans organisateur : clic bloqué tant que le foyer n'est pas choisi
d=page("",{}).window.document;d.querySelector('.dish[data-d="p1"]').click();
ck("clic bloqué sans foyer",!d.querySelector('.dish[data-d="p1"]').classList.contains("on"));
d.querySelector('[data-h="mickael"]').click();
ck("après choix, foyer verrouillé",d.querySelector("#homes").hidden);
ck("convives Michael",[...d.querySelectorAll("[data-p]")].map(b=>b.dataset.p).join()==="fanny,eva,mickael");
// 4. lien organisateur : tout est accessible
d=page("#orga",{"tribu-lock":"laura"}).window.document;
ck("orga : onglet commande",!d.querySelector('a[href="#commande"]').hidden);
ck("orga : tous les foyers",!d.querySelector("#homes").hidden);
// 5. retour sur le lien organisateur après un lien de foyer
const dom=page("#sebastien",{"tribu-orga":"1"});dom.window.location.hash="#orga";await new Promise(r=>setTimeout(r,50));
ck("repasse en organisateur",!dom.window.document.querySelector('a[href="#commande"]').hidden);
console.log(`ACCÈS : ${o2} vérifications OK, ${f2} échec(s)`);})();
