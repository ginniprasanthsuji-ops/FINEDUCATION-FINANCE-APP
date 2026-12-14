import * as E from "../../src/games/ludo/engine.js?v=20261214-4";
const $=s=>document.querySelector(s), COLORS={red:"#e64b4b",green:"#2ca66f",yellow:"#e8b936",blue:"#397bd6"};
let setup={count:4,mode:"computer",difficulty:"hard"},game=E.createGame(4,"computer"),selected=null,auto=true,muted=false,haptics=false,started=false,moving=false,audioCtx=null,soundVolume=.82;
const t=k=>window.FinLang?.t("ludo_"+k)||k;
const humanSeat=()=>game.seats.length===4?"blue":game.seats[0];
const saved=()=>localStorage.setItem("fin-ludo-save",JSON.stringify(game));
function audio(){
 if(muted)return null;
 try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;if(!audioCtx)audioCtx=new C();if(audioCtx.state==="suspended")audioCtx.resume();return audioCtx;}catch{return null;}
}
function tone(freq=420,duration=.075,type="triangle",peak=.16,slide=0){
 const ctx=audio();if(!ctx)return;const now=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();
 o.type=type;o.frequency.setValueAtTime(freq,now);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(45,freq+slide),now+duration);
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(Math.max(.001,peak*soundVolume),now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+duration);
 o.connect(g);g.connect(ctx.destination);o.start(now);o.stop(now+duration+.015);
}
function noiseTap(){
 const ctx=audio();if(!ctx)return;const n=Math.floor(ctx.sampleRate*.055),buf=ctx.createBuffer(1,n,ctx.sampleRate),data=buf.getChannelData(0);
 for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();
 src.buffer=buf;filter.type="lowpass";filter.frequency.value=1250;g.gain.value=.22*soundVolume;src.connect(filter);filter.connect(g);g.connect(ctx.destination);src.start();
}
function diceSound(){for(let i=0;i<5;i++)setTimeout(()=>{tone(250+i*45,.045,"square",.08);noiseTap();},i*58);setTimeout(()=>tone(620,.12,"triangle",.2,-260),330);}
function stepSound(step=0){tone(190+(step%3)*28,.075,"triangle",.22,-65);noiseTap();if(haptics&&navigator.vibrate)navigator.vibrate(12);}
function captureSound(){tone(520,.1,"sawtooth",.18,360);setTimeout(()=>tone(300,.18,"triangle",.2,-130),90);}
function homeSound(){[523,659,784,1046].forEach((n,i)=>setTimeout(()=>tone(n,.2,"sine",.18),i*95));}
function winSound(){[523,659,784,1046,1318].forEach((n,i)=>setTimeout(()=>tone(n,.28,"sine",.2),i*135));}
function feedback(freq=520){tone(freq,.07,"triangle",.12);if(haptics&&navigator.vibrate)navigator.vibrate(18);}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
async function animateToken(colour,token,from,to){
 const el=document.querySelector(`[data-token="${colour}:${token}"]`),svg=el?.ownerSVGElement;if(!el||!svg)return;
 const rect=svg.getBoundingClientRect(),scale=rect.width/330,steps=[];
 if(from===-1)steps.push(0);else for(let p=from+1;p<=to;p++)steps.push(p);
 if(to===56&&steps[steps.length-1]!==56)steps.push(56);
 let previous=E.getTokenCell(colour,from,token),offsetX=0,offsetY=0;
 for(let i=0;i<steps.length;i++){
  const pos=E.getTokenCell(colour,steps[i],token),dx=(pos[1]-previous[1])*22*scale,dy=(pos[0]-previous[0])*22*scale;
  offsetX+=dx;offsetY+=dy;stepSound(i);
  const start=`translate(${offsetX-dx}px,${offsetY-dy}px) scale(1)`,jump=`translate(${offsetX-dx+dx*.5}px,${offsetY-dy+dy*.5-10*scale}px) scale(1.2)`,land=`translate(${offsetX}px,${offsetY}px) scale(1)`;
  const anim=el.animate([{transform:start},{transform:jump,offset:.52},{transform:land}],{duration:145,easing:"cubic-bezier(.22,.75,.25,1)",fill:"forwards"});
  await anim.finished;anim.cancel();el.style.transform=land;previous=pos;
  await wait(35);
 }
}
function diceMarkup(value){
 const faces={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]},active=faces[value]||faces[1];
 return `<span class="dice-face" role="img" aria-label="Dice showing ${value}">${Array.from({length:9},(_,i)=>active.includes(i)?`<span class="dice-pip on" style="display:block;width:8px;height:8px;border-radius:50%;background:#d92f39;box-shadow:0 1px 1px #6e101b"></span>`:`<span class="dice-pip" style="display:block;width:8px;height:8px"></span>`).join("")}</span>`;
}
function cell(r,c){return r*15+c}
function board(){
 const nodes=[];
 // Classic Ludo board: crisp 15x15 track, four coloured home quadrants,
 // white token nests, safe squares and a four-colour centre.
 for(let r=0;r<15;r++)for(let c=0;c<15;c++){
  const track=E.TRACK.findIndex(([rr,cc])=>rr===r&&cc===c),base=Object.entries(E.BASES).find(([,a])=>a.some(([rr,cc])=>rr===r&&cc===c));
  let fill="#fff",stroke="#d7dce4";
  const lane=Object.entries(E.LANES).find(([,a])=>a.some(([rr,cc])=>rr===r&&cc===c));
  if(lane){fill=COLORS[lane[0]]+"55";stroke=COLORS[lane[0]];}
  if(track>=0){fill=E.CONFIG.SAFE.includes(track)?"#f2f4f7":"#fff";stroke="#cbd2dc";}
  if(base){fill=COLORS[base[0]]+"30";stroke=COLORS[base[0]];}
  nodes.push(`<rect x="${c*22}" y="${r*22}" width="21.4" height="21.4" rx="2.5" fill="${fill}" stroke="${stroke}" stroke-width=".8"/>`);
  if(track>=0&&E.CONFIG.SAFE.includes(track))nodes.push(`<text x="${c*22+11}" y="${r*22+15}" text-anchor="middle" font-size="10" font-weight="700" fill="#667085" aria-hidden="true">★</text>`);
 }
 // Coloured home corners and inset nests, matching familiar classic Ludo boards.
 const corners=[["red",0,0],["green",198,0],["blue",0,198],["yellow",198,198]];
 for(const [colour,x,y] of corners){
  nodes.push(`<rect x="${x}" y="${y}" width="132" height="132" fill="${COLORS[colour]}" stroke="#fff" stroke-width="2"/>`);
  nodes.push(`<rect x="${x+19}" y="${y+19}" width="94" height="94" rx="9" fill="#fff" stroke="#fff" stroke-width="2"/>`);
  const spots=E.BASES[colour];
  for(const [rr,cc] of spots){
   nodes.push(`<circle cx="${cc*22+11}" cy="${rr*22+11}" r="11.2" fill="#fff" stroke="${COLORS[colour]}" stroke-width="1.8"/>`);
  }
 }
 // Repaint track and coloured home lanes over the home-corner underlay.
 for(const [colour,lane] of Object.entries(E.LANES))for(const [r,c] of lane){
  nodes.push(`<rect x="${c*22+1}" y="${r*22+1}" width="20" height="20" rx="2" fill="${COLORS[colour]}" opacity=".42"/>`);
 }
 // Player tokens, layered above all board cells.
 for(const colour of game.seats)for(let i=0;i<4;i++){
  const p=game.players[colour][i],[r,c]=E.getTokenCell(colour,p,i);
  const movable=selected?.colour===colour&&selected.moves.some(m=>m.token===i);
  nodes.push(`<g data-token="${colour}:${i}" class="token-hit ludo-pawn ${movable?"can-move":""}" filter="url(#token-shadow)" style="--pawn:${COLORS[colour]}"><ellipse cx="${c*22+11}" cy="${r*22+18}" rx="8.8" ry="2.5" fill="#07182c" opacity=".35"/><path d="M ${c*22+2.8} ${r*22+16.5} Q ${c*22+3.1} ${r*22+12} ${c*22+7.1} ${r*22+8.5} L ${c*22+14.9} ${r*22+8.5} Q ${c*22+18.9} ${r*22+12} ${c*22+19.2} ${r*22+16.5} Q ${c*22+11} ${r*22+22} ${c*22+2.8} ${r*22+16.5}Z" fill="url(#pawn-${colour})" stroke="#fff" stroke-width="1.05"/><path d="M ${c*22+5} ${r*22+15} Q ${c*22+6} ${r*22+10} ${c*22+9} ${r*22+9}" fill="none" stroke="#fff" stroke-width="1.25" stroke-linecap="round" opacity=".62"/><circle cx="${c*22+11}" cy="${r*22+7}" r="5.9" fill="url(#pawn-${colour})" stroke="#fff" stroke-width="1"/><ellipse cx="${c*22+9}" cy="${r*22+5}" rx="1.9" ry="1.25" fill="#fff" opacity=".8"/></g>`);
 }
 return `<svg viewBox="0 0 330 330" role="img" aria-label="Ludo board" class="ludo-board"><defs>
 <filter id="token-shadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#00142b" flood-opacity=".48"/></filter>
 <radialGradient id="pawn-red" cx="30%" cy="20%" r="85%"><stop offset="0" stop-color="#fff1f1"/><stop offset=".22" stop-color="#ff7373"/><stop offset=".62" stop-color="#e52331"/><stop offset="1" stop-color="#8e0e1d"/></radialGradient>
 <radialGradient id="pawn-green" cx="30%" cy="20%" r="85%"><stop offset="0" stop-color="#edfff5"/><stop offset=".22" stop-color="#76e6a9"/><stop offset=".62" stop-color="#16a653"/><stop offset="1" stop-color="#075d35"/></radialGradient>
 <radialGradient id="pawn-yellow" cx="30%" cy="20%" r="85%"><stop offset="0" stop-color="#fff9d9"/><stop offset=".22" stop-color="#ffe477"/><stop offset=".62" stop-color="#e9ad08"/><stop offset="1" stop-color="#9b6500"/></radialGradient>
 <radialGradient id="pawn-blue" cx="30%" cy="20%" r="85%"><stop offset="0" stop-color="#eaf6ff"/><stop offset=".22" stop-color="#77c8ff"/><stop offset=".62" stop-color="#0878e8"/><stop offset="1" stop-color="#06418d"/></radialGradient>
</defs>${nodes.join("")}<path d="M132 132 L165 165 L198 132 Z" fill="${COLORS.green}"/><path d="M198 132 L165 165 L198 198 Z" fill="${COLORS.yellow}"/><path d="M198 198 L165 165 L132 198 Z" fill="${COLORS.blue}"/><path d="M132 198 L165 165 L132 132 Z" fill="${COLORS.red}"/></svg>`;
}
function render(){
 const app=$("#ludo-app");if(!app)return;
 if(!started){app.innerHTML=`<section class="ludo-card ludo-start"><h1 class="ludo-start-brand">FINEDUCATION <span>LUDO</span></h1><p>${t("chooseMode")}</p><div class="ludo-mode"><button data-mode="computer">${t("vsComputer")}</button><button data-mode="pass">${t("passPlay")}</button></div><p>${t("players")}</p><div class="ludo-chips"><button data-count="2">2</button><button data-count="3">3</button><button data-count="4">4</button></div><p>${t("difficulty")}</p><div class="ludo-mode"><button data-level="easy">${t("easy")}</button><button data-level="hard">${t("hard")}</button></div><button id="start" class="ludo-primary">${t("start")}</button><button id="resume" ${localStorage.getItem("fin-ludo-save")?"":"disabled"}>${t("resume")}</button><button id="back-home">${t("homeButton")}</button></section>`;
 app.querySelectorAll("[data-mode]").forEach(b=>{b.classList.toggle("selected",b.dataset.mode===setup.mode);b.onclick=()=>{setup.mode=b.dataset.mode;render();};});app.querySelectorAll("[data-count]").forEach(b=>{b.classList.toggle("selected",Number(b.dataset.count)===setup.count);b.onclick=()=>{setup.count=Number(b.dataset.count);render();};});app.querySelectorAll("[data-level]").forEach(b=>{b.classList.toggle("selected",b.dataset.level===setup.difficulty);b.onclick=()=>{setup.difficulty=b.dataset.level;render();};});$("#start").onclick=()=>{game=E.createGame(setup.count,setup.mode,setup.difficulty);if(game.mode==="computer"&&game.seats.length===4)game.turn=game.seats.indexOf("blue");selected=null;started=true;saved();render();};$("#resume").onclick=()=>{try{const restored=JSON.parse(localStorage.getItem("fin-ludo-save"));if(!Array.isArray(restored.seats)||restored.seats.length!==4){localStorage.setItem("fin-ludo-save-legacy",JSON.stringify(restored));setup={count:4,mode:"computer",difficulty:"hard"};game=E.createGame(4,"computer","hard");game.turn=game.seats.indexOf("blue");selected=null;started=false;render();return;}game=restored;started=true;render();if(game.mode==="computer"&&game.seats[game.turn]!==humanSeat())setTimeout(bot,700);}catch{localStorage.removeItem("fin-ludo-save");}};$("#back-home").onclick=()=>location.href="/";return;
 }
 if(game.winner){app.innerHTML=`<section class="ludo-card ludo-winner"><div class="winner-confetti" aria-hidden="true">✦　✧　✦</div><div class="winner-trophy" aria-hidden="true">🏆</div><p class="winner-kicker">${t("gameComplete")}</p><h1><span class="winner-colour" style="--winner:${COLORS[game.winner]}">${t(game.winner)}</span> ${t("won")}</h1><p class="winner-subtitle">${t("congratulations")}</p><div class="winner-actions"><button id="again" class="ludo-primary">${t("again")}</button><button id="home" class="winner-home">${t("homeButton")}</button></div></section>`;$("#again").onclick=()=>{game=E.createGame(setup.count,setup.mode,setup.difficulty);if(game.mode==="computer"&&game.seats.length===4)game.turn=game.seats.indexOf("blue");selected=null;started=true;saved();render();};$("#home").onclick=()=>{localStorage.removeItem("fin-ludo-save");location.href="/";};return;}
 const colour=game.seats[game.turn],moves=game.dice?E.legalMoves(game,game.dice):[];
 const playerCard=(seat,index)=>{const computerName=game.seats.length===4?({red:"Computer 2",green:"Computer 3",yellow:"Computer 4"}[seat]||"Computer"):`Computer ${index+1}`;const human=game.mode==="pass"?(index===0?"Player 1":`Player ${index+1}`):(seat===humanSeat()?"You":computerName);return `<div class="ludo-player-card ${seat===colour?"active":""}" style="--pc:${COLORS[seat]}"><div class="player-avatar">${game.mode==="computer"&&seat!==humanSeat()?"🤖":"👦"}</div><div class="player-info"><strong>${human}</strong><div class="player-pawns">${game.players[seat].map((p,i)=>`<i class="${p===56?"home":""}"></i>`).join("")}</div></div></div>`;};
 const seats=game.seats,topSeats=seats.length===4?[seats[0],seats[1]]:seats.slice(1),bottomSeats=seats.length===4?[seats[3],seats[2]]:[seats[0]];
 app.innerHTML=`<header class="ludo-premium-head"><button id="back" class="premium-icon" aria-label="Back">❮</button><div class="premium-logo"><div class="logo-crown">♛</div><div class="logo-name">FINEDUCATION</div><div class="logo-game">LUDO</div></div><div class="premium-actions"><button id="mute" class="premium-icon" aria-label="Toggle sound">${muted?"🔇":"🔊"}</button><button id="settings" class="premium-icon" aria-label="Settings">⚙</button></div></header>
 <section class="ludo-premium-shell">
 <div class="premium-player-row">${topSeats.map(seat=>playerCard(seat,seats.indexOf(seat))).join("")}</div>
 <div class="ludo-board-wrap premium-board-wrap">${board()}</div>
 <div class="premium-player-row premium-bottom-row">${bottomSeats.map(seat=>playerCard(seat,seats.indexOf(seat))).join("")}</div>
 <div class="premium-turn-banner"><span>${t(colour)} ${t("turn")}</span><b>${game.turn+1}/${seats.length}</b></div>
 <div class="premium-controls"><button id="chat" class="premium-action">💬<span>Chat</span></button><button id="emoji" class="premium-action">😊<span>Emoji</span></button><button id="roll" class="premium-dice-button ${game.dice?"dice-locked":""}" ${game.dice?"disabled":""}>${diceMarkup(game.dice??6)}<span>Roll</span></button><button id="rules" class="premium-action">📖<span>Rules</span></button><button id="settings-bottom" class="premium-action">☷<span>Settings</span></button></div>
 <p class="ludo-message premium-message" aria-live="polite">${t(game.message||"ready")}</p>
 <div class="premium-options"><label><input id="auto" type="checkbox" ${auto?"checked":""}/> Auto move</label><label class="sound-level">Sound <input id="sound-volume" type="range" min="0" max="100" value="${Math.round(soundVolume*100)}"/></label><label><input id="haptics" type="checkbox" ${haptics?"checked":""}/> Haptics</label></div>
 <details><summary>${t("players")} &amp; Game options</summary><button id="new">${t("new")}</button></details></section>
 <dialog id="rules-dialog"><h3>${t("rules")}</h3><p>${t("ruletext")}</p><button id="close-rules">${t("close")}</button></dialog>
 <dialog id="settings-dialog"><h3>Game Settings</h3><label><input id="mute-setting" type="checkbox" ${muted?"checked":""}/> Mute sound</label><label><input id="haptics-setting" type="checkbox" ${haptics?"checked":""}/> Haptics</label><label>Sound volume <input id="volume-setting" type="range" min="0" max="100" value="${Math.round(soundVolume*100)}"/></label><button id="close-settings">Done</button></dialog>`;

 
 $("#back").onclick=()=>location.href="/";
 const toggleMute=()=>{muted=!muted;render();};$("#mute").onclick=toggleMute;
 const openSettings=()=>$("#settings-dialog").showModal();$("#settings").onclick=openSettings;$("#settings-bottom").onclick=openSettings;
 $("#mute-setting").onchange=e=>{muted=e.target.checked;$("#mute").textContent=muted?"🔇":"🔊";};
 $("#haptics").onchange=e=>haptics=e.target.checked;$("#haptics-setting").onchange=e=>haptics=e.target.checked;
 $("#auto").onchange=e=>auto=e.target.checked;
 const volume=e=>{soundVolume=Number(e.target.value)/100;if(soundVolume>0)muted=false;};$("#sound-volume").oninput=volume;$("#volume-setting").oninput=volume;
 $("#close-settings").onclick=()=>$("#settings-dialog").close();
 $("#rules").onclick=()=>$("#rules-dialog").showModal();$("#close-rules").onclick=()=>$("#rules-dialog").close();
 const notice=msg=>{const el=$(".premium-message");if(el)el.textContent=msg;};$("#chat").onclick=()=>notice("Chat is disabled in this offline game.");$("#emoji").onclick=()=>notice("😊  🎉  👍  ❤️");
 $("#roll").onclick=()=>{const button=$("#roll");if(button.disabled||moving)return;button.disabled=true;button.classList.add("is-rolling");diceSound();setTimeout(()=>{const colour=game.seats[game.turn];const g=E.resolveRoll(game,E.rollDice());game=g;if(g.message==="rolled"){selected={colour,moves:E.legalMoves(g,g.dice)};if(auto&&selected.moves.length===1)setTimeout(()=>move(selected.moves[0].token),600);}else selected=null;saved();render();if(game.mode==="computer"&&game.seats[game.turn]!==humanSeat())setTimeout(bot,700);},520);};
 app.querySelectorAll("[data-token]").forEach(el=>el.onclick=()=>{const [c,i]=el.dataset.token.split(":");if(c===game.seats[game.turn]&&selected?.moves.some(m=>m.token===Number(i)))move(Number(i));});
 app.querySelectorAll("[data-count]").forEach(b=>b.onclick=()=>{setup.count=Number(b.dataset.count);setup.mode=game.mode;setup.difficulty=game.difficulty;game=E.createGame(setup.count,setup.mode,setup.difficulty);selected=null;render();saved();});
 $("#new").onclick=()=>{setup.count=game.seats.length;setup.mode=game.mode;setup.difficulty=game.difficulty;started=false;selected=null;render();};
}
async function move(token){if(!game.dice||moving)return;moving=true;const colour=game.seats[game.turn],roll=game.dice,from=game.players[colour][token],to=from===-1?0:from+roll;try{await animateToken(colour,token,from,to);}catch{}const next=E.applyMove(game,token,roll),last=next.lastMove;game=next;selected=null;if(last?.captured?.length)captureSound();else if(to===56)homeSound();if(game.winner)winSound();saved();moving=false;render();if(game.mode==="computer"&&game.seats[game.turn]!==humanSeat())setTimeout(bot,700);}
async function bot(){if(game.winner||moving)return;const roll=E.rollDice();diceSound();await wait(520);game=E.resolveRoll(game,roll);if(game.message==="rolled"){const token=E.botChooseMove(game,roll,game.difficulty);if(token!==null){selected={colour:game.seats[game.turn],moves:E.legalMoves(game,roll)};render();await wait(350);await move(token);return;}}saved();render();if(game.mode==="computer"&&game.seats[game.turn]!==humanSeat())setTimeout(bot,700);}
render();
