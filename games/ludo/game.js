import * as E from "../../src/games/ludo/engine.js";
const $=s=>document.querySelector(s), COLORS={red:"#e64b4b",green:"#2ca66f",yellow:"#e8b936",blue:"#397bd6"};
let setup={count:4,mode:"computer",difficulty:"hard"},game=E.createGame(4,"computer"),selected=null,auto=true,muted=true,haptics=false,started=false;
const t=k=>window.FinLang?.t("ludo_"+k)||k;
const saved=()=>localStorage.setItem("fin-ludo-save",JSON.stringify(game));
function feedback(freq=520){if(!muted){try{const C=window.AudioContext||window.webkitAudioContext;if(C){const ctx=new C(),o=ctx.createOscillator(),gain=ctx.createGain();o.frequency.value=freq;gain.gain.value=.035;o.connect(gain);gain.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.08);o.onended=()=>ctx.close();}}catch{}}if(haptics&&navigator.vibrate)navigator.vibrate(18);}
function cell(r,c){return r*15+c}
function board(){
 const nodes=[];
 for(let r=0;r<15;r++)for(let c=0;c<15;c++){
  const track=E.TRACK.findIndex(([rr,cc])=>rr===r&&cc===c),base=Object.entries(E.BASES).find(([,a])=>a.some(([rr,cc])=>rr===r&&cc===c));
  let fill="#fff",stroke="#d5dce5";
  const lane=Object.entries(E.LANES).find(([,a])=>a.some(([rr,cc])=>rr===r&&cc===c));if(lane){fill=COLORS[lane[0]]+"55";stroke=COLORS[lane[0]];}
  if(track>=0){fill=E.CONFIG.SAFE.includes(track)?"#f1f5f9":"#fff";stroke="#cbd5e1";}
  if(base){fill=COLORS[base[0]]+"22";stroke=COLORS[base[0]];}
  nodes.push(`<rect x="${c*22}" y="${r*22}" width="21" height="21" rx="3" fill="${fill}" stroke="${stroke}" stroke-width=".7"/>`);if(track>=0&&E.CONFIG.SAFE.includes(track))nodes.push(`<text x="${c*22+10.5}" y="${r*22+15}" text-anchor="middle" font-size="10" fill="#64748b" aria-hidden="true">★</text>`);
 }
 for(const colour of game.seats)for(let i=0;i<4;i++){
  const p=game.players[colour][i],[r,c]=E.getTokenCell(colour,p,i);
  const movable=selected?.colour===colour&&selected.moves.some(m=>m.token===i);
  nodes.push(`<circle data-token="${colour}:${i}" filter="url(#token-shadow)" cx="${c*22+11}" cy="${r*22+11}" r="9.2" fill="#ffffff" opacity=".96"/><circle data-token="${colour}:${i}" cx="${c*22+11}" cy="${r*22+11}" r="7.5" fill="${COLORS[colour]}" stroke="#fff" stroke-width="1.8" class="ludo-token ${movable?"can-move":""}"/>`);
 }
 const homes=`<g opacity=".98">
 <rect x="0" y="0" width="132" height="132" fill="${COLORS.red}" opacity=".13"/><rect x="198" y="0" width="132" height="132" fill="${COLORS.green}" opacity=".13"/>
 <rect x="0" y="198" width="132" height="132" fill="${COLORS.blue}" opacity=".13"/><rect x="198" y="198" width="132" height="132" fill="${COLORS.yellow}" opacity=".13"/>
 ${Object.entries(E.BASES).map(([c,spots])=>{const xs=spots.map(p=>p[1]*22+11),ys=spots.map(p=>p[0]*22+11),x=Math.min(...xs)-22,y=Math.min(...ys)-22;return `<rect x="${x}" y="${y}" width="88" height="88" rx="15" fill="${COLORS[c]}" stroke="${COLORS[c]}" stroke-width="2"/><rect x="${x+9}" y="${y+9}" width="70" height="70" rx="12" fill="#fff" stroke="#ffffff" stroke-width="2"/>`;}).join("")}
 </g>`;
 return `<svg viewBox="0 0 330 330" role="img" aria-label="Ludo board" class="ludo-board"><defs><filter id="token-shadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.4" stdDeviation="1.1" flood-opacity=".32"/></filter></defs>${homes}${nodes.join("")}<path d="M132 132 L165 165 L198 132 Z" fill="${COLORS.green}"/><path d="M198 132 L165 165 L198 198 Z" fill="${COLORS.yellow}"/><path d="M198 198 L165 165 L132 198 Z" fill="${COLORS.blue}"/><path d="M132 198 L165 165 L132 132 Z" fill="${COLORS.red}"/></svg>`;
}
function render(){
 const app=$("#ludo-app");if(!app)return;
 if(!started){app.innerHTML=`<section class="ludo-card ludo-start"><h1>🎲 ${t("title")}</h1><p>${t("chooseMode")}</p><div class="ludo-mode"><button data-mode="computer">${t("vsComputer")}</button><button data-mode="pass">${t("passPlay")}</button></div><p>${t("players")}</p><div class="ludo-chips"><button data-count="2">2</button><button data-count="3">3</button><button data-count="4">4</button></div><p>${t("difficulty")}</p><div class="ludo-mode"><button data-level="easy">${t("easy")}</button><button data-level="hard">${t("hard")}</button></div><button id="start" class="ludo-primary">${t("start")}</button><button id="resume" ${localStorage.getItem("fin-ludo-save")?"":"disabled"}>${t("resume")}</button><button id="back-home">${t("homeButton")}</button></section>`;
 app.querySelectorAll("[data-mode]").forEach(b=>{b.classList.toggle("selected",b.dataset.mode===setup.mode);b.onclick=()=>{setup.mode=b.dataset.mode;render();};});app.querySelectorAll("[data-count]").forEach(b=>{b.classList.toggle("selected",Number(b.dataset.count)===setup.count);b.onclick=()=>{setup.count=Number(b.dataset.count);render();};});app.querySelectorAll("[data-level]").forEach(b=>{b.classList.toggle("selected",b.dataset.level===setup.difficulty);b.onclick=()=>{setup.difficulty=b.dataset.level;render();};});$("#start").onclick=()=>{game=E.createGame(setup.count,setup.mode,setup.difficulty);selected=null;started=true;saved();render();};$("#resume").onclick=()=>{try{game=JSON.parse(localStorage.getItem("fin-ludo-save"));started=true;render();if(game.mode==="computer"&&game.seats[game.turn]!=="red")setTimeout(bot,700);}catch{localStorage.removeItem("fin-ludo-save");}};$("#back-home").onclick=()=>location.href="/";return;
 }
 if(game.winner){app.innerHTML=`<section class="ludo-card"><h2>${t(game.winner)} ${t("won")}</h2><button id="again">${t("again")}</button><button id="home">${t("home")}</button></section>`;$("#again").onclick=()=>{game=E.createGame(setup.count,setup.mode,setup.difficulty);started=true;saved();render();};$("#home").onclick=()=>location.href="/";return;}
 const colour=game.seats[game.turn],moves=game.dice?E.legalMoves(game,game.dice):[];
 app.innerHTML=`<header class="ludo-head"><button id="back" aria-label="Back">←</button><strong>${t("title")}</strong><label><input id="mute" type="checkbox" ${muted?"checked":""}/> ${t("mute")}</label><label><input id="haptics" type="checkbox" ${haptics?"checked":""}/> ${t("haptics")}</label></header><section class="ludo-card"><div class="ludo-turn"><i style="background:${COLORS[colour]}"></i><span>${t(colour)} ${t("turn")}</span><small class="turn-count">${game.turn+1}/${game.seats.length}</small></div><div class="ludo-board-wrap">${board()}</div><p class="ludo-message" aria-live="polite">${t(game.message||"ready")}</p><button id="roll" class="ludo-primary ludo-roll" ${game.dice?"disabled":""}><span class="dice-face" aria-hidden="true">${game.dice||"⚄"}</span><span>${t("roll")}</span></button><div class="ludo-settings"><label><input id="auto" type="checkbox" ${auto?"checked":""}/> ${t("auto")}</label><button id="rules">${t("rules")}</button></div><details><summary>${t("players")}</summary><div class="ludo-chips"><button data-count="2">2</button><button data-count="3">3</button><button data-count="4">4</button></div><button id="new">${t("new")}</button></details></section><dialog id="rules-dialog"><h3>${t("rules")}</h3><p>${t("ruletext")}</p><button id="close-rules">${t("close")}</button></dialog>`;
 $("#back").onclick=()=>location.href="/";$("#mute").onchange=e=>muted=e.target.checked;$("#haptics").onchange=e=>haptics=e.target.checked;$("#auto").onchange=e=>auto=e.target.checked;
 $("#rules").onclick=()=>$("#rules-dialog").showModal();$("#close-rules").onclick=()=>$("#rules-dialog").close();
 $("#roll").onclick=()=>{const button=$("#roll");if(button.disabled)return;button.disabled=true;button.classList.add("is-rolling");feedback(680);setTimeout(()=>{const g=E.resolveRoll(game,E.rollDice());game=g;if(g.message==="rolled"){selected={colour,moves:E.legalMoves(g,g.dice)};if(auto&&selected.moves.length===1)setTimeout(()=>move(selected.moves[0].token),600);}else selected=null;saved();render();if(game.mode==="computer"&&game.seats[game.turn]!=="red")setTimeout(bot,700);},520);};
 app.querySelectorAll("[data-token]").forEach(el=>el.onclick=()=>{const [c,i]=el.dataset.token.split(":");if(c===game.seats[game.turn]&&selected?.moves.some(m=>m.token===Number(i)))move(Number(i));});
 app.querySelectorAll("[data-count]").forEach(b=>b.onclick=()=>{setup.count=Number(b.dataset.count);setup.mode=game.mode;setup.difficulty=game.difficulty;game=E.createGame(setup.count,setup.mode,setup.difficulty);selected=null;render();saved();});
 $("#new").onclick=()=>{setup.count=game.seats.length;setup.mode=game.mode;setup.difficulty=game.difficulty;started=false;selected=null;render();};
}
function move(token){if(!game.dice)return;feedback(440);game=E.applyMove(game,token,game.dice);selected=null;saved();render();if(game.mode==="computer"&&game.seats[game.turn]!=="red")setTimeout(bot,700);}
function bot(){if(game.winner)return;const roll=E.rollDice();game=E.resolveRoll(game,roll);if(game.message==="rolled"){const token=E.botChooseMove(game,roll,game.difficulty);if(token!==null)game=E.applyMove(game,token,roll);}saved();render();if(game.mode==="computer"&&game.seats[game.turn]!=="red")setTimeout(bot,700);}
render();
