// Pure Ludo rules engine. No DOM, storage, timers, or UI dependencies.
export const CONFIG = Object.freeze({
  PLAYERS: Object.freeze({2:["red","yellow"],3:["red","green","yellow"],4:["blue","red","green","yellow"]}),
  ORDER:Object.freeze(["red","green","yellow","blue"]),
  START:Object.freeze({red:0,green:13,yellow:26,blue:39}),
  SAFE:Object.freeze([0,8,13,21,26,34,39,47]),
  EXTRA_TURN_ON_SIX:true, THREE_SIXES_FORFEIT:true, EXTRA_TURN_ON_CAPTURE:true,
  EXTRA_TURN_ON_HOME:true, FIRST_WINNER_ENDS:true, TOKENS_PER_PLAYER:4,
  HOME:56, AUTO_MOVE_DELAY_MS:600
});
export const TRACK = Object.freeze([[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]]);
export const LANES=Object.freeze({red:[[7,1],[7,2],[7,3],[7,4],[7,5]],green:[[1,7],[2,7],[3,7],[4,7],[5,7]],yellow:[[7,13],[7,12],[7,11],[7,10],[7,9]],blue:[[13,7],[12,7],[11,7],[10,7],[9,7]]});
export const BASES=Object.freeze({red:[[2,2],[2,4],[4,2],[4,4]],green:[[2,11],[2,13],[4,11],[4,13]],yellow:[[11,11],[11,13],[13,11],[13,13]],blue:[[11,2],[11,4],[13,2],[13,4]]});
export const safeIndex=i=>CONFIG.SAFE.includes(i);
export function createGame(playerCount=4,mode="pass",difficulty="hard"){
 const seats=CONFIG.PLAYERS[playerCount]; if(!seats)throw Error("players");
 return {version:1,mode,difficulty,seats,turn:0,dice:null,sixes:0,winner:null,players:Object.fromEntries(seats.map(c=>[c,[-1,-1,-1,-1]])),message:"",lastMove:null};
}
export function absoluteIndex(colour,relative){return (CONFIG.START[colour]+relative)%52;}
export function legalMoves(game,roll){
 if(!Number.isInteger(roll)||roll<1||roll>6||game.winner)return [];
 const colour=game.seats[game.turn],tokens=game.players[colour];
 return tokens.map((p,i)=>({token:i,from:p,to:p===-1?(roll===6?0:-1):p+roll}))
 .filter(m=>m.to>=0&&m.to<=56);
}
export function applyMove(game,token,roll){
 const moves=legalMoves(game,roll),move=moves.find(m=>m.token===token);
 if(!move)throw Error("illegal_move");
 const next=structuredClone(game),colour=next.seats[next.turn],from=next.players[colour][token];
 let captured=[],home=move.to===56;
 next.players[colour][token]=move.to;
 if(move.to>=0&&move.to<=50){
  const abs=absoluteIndex(colour,move.to);
  if(!safeIndex(abs)) for(const other of next.seats.filter(c=>c!==colour)){
   next.players[other]=next.players[other].map((p,i)=>{
    if(p>=0&&p<=50&&absoluteIndex(other,p)===abs){captured.push({colour:other,token:i});return -1;}return p;
   });
  }
 }
 const won=next.players[colour].every(p=>p===56);
 next.winner=won?colour:null;
 const extra=(roll===6&&CONFIG.EXTRA_TURN_ON_SIX)||captured.length>0&&CONFIG.EXTRA_TURN_ON_CAPTURE||home&&CONFIG.EXTRA_TURN_ON_HOME;
 next.dice=null;
 next.lastMove={colour,token,from,to:move.to,captured};
 next.message=captured.length?"capture":home?"home":roll===6?"six":"move";
 if(!won&&!extra)advanceTurn(next);
 return next;
}
export function advanceTurn(game){game.turn=(game.turn+1)%game.seats.length;game.sixes=0;game.dice=null;return game;}
export function resolveRoll(game,roll){
 if(game.winner)throw Error("finished");
 const next=structuredClone(game),colour=next.seats[next.turn];
 if(roll===6){next.sixes++;if(CONFIG.THREE_SIXES_FORFEIT&&next.sixes>=3){next.message="three_sixes";advanceTurn(next);return next;}}
 else next.sixes=0;
 next.dice=roll;
 const moves=legalMoves(next,roll);
 if(!moves.length){next.message="no_move";next.dice=null;if(roll!==6)advanceTurn(next);return next;}
 next.message="rolled";return next;
}
export function rollDice(cryptoSource=globalThis.crypto){
 const a=new Uint32Array(1);cryptoSource.getRandomValues(a);return (a[0]%6)+1;
}
export function botChooseMove(game,roll,difficulty="hard"){
 const moves=legalMoves(game,roll);if(!moves.length)return null;
 if(difficulty==="easy")return moves[(rollDice()-1)%moves.length].token;
 const colour=game.seats[game.turn],opp=game.seats.filter(c=>c!==colour);
 const score=m=>{const dest=m.to===-1?-1:m.to<=50?absoluteIndex(colour,m.to):null;
  let s=m.to===56?10000:0;
  if(dest!==null&&dest>=0&&!safeIndex(dest)&&opp.some(c=>game.players[c].some(p=>p>=0&&p<=50&&absoluteIndex(c,p)===dest)))s+=9000;
  if(m.from===-1&&roll===6)s+=7000;
  if(dest!==null&&safeIndex(dest))s+=5000;
  if(m.from>=0&&m.from<=50&&opp.some(c=>game.players[c].some(p=>p>=0&&p<=50&&((absoluteIndex(c,p)-absoluteIndex(colour,m.from)+52)%52)<=6)))s+=3000;
  s+=m.to;return s;};
 return moves.slice().sort((a,b)=>score(b)-score(a))[0].token;
}
export function getTokenCell(colour,relative,token){
 if(relative===-1)return BASES[colour][token];
 if(relative===56){const home={red:[[6,6],[6,7],[7,6],[7,7]],green:[[6,7],[6,8],[7,7],[7,8]],yellow:[[7,7],[7,8],[8,7],[8,8]],blue:[[7,6],[7,7],[8,6],[8,7]]};return home[colour][token];}
 if(relative>=51)return LANES[colour][relative-51];
 return TRACK[absoluteIndex(colour,relative)];
}
