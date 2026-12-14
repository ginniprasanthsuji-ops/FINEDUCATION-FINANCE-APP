import test from "node:test";import assert from "node:assert/strict";
import {createGame,resolveRoll,legalMoves,applyMove,absoluteIndex,CONFIG,LANES,botChooseMove,rollDice} from "./engine.js";
const started=()=>{let g=createGame(4);g=resolveRoll(g,6);return applyMove(g,0,6);};
test("base exits only on six",()=>{const g=createGame(4);assert.equal(legalMoves(g,5).length,0);assert.equal(legalMoves(g,6).length,4);});
test("three sixes forfeit third move",()=>{let g=createGame(4);g=resolveRoll(g,6);g=resolveRoll(g,6);g=resolveRoll(g,6);assert.equal(g.turn,1);assert.equal(g.players.red[0],-1);});
test("capture and extra turn",()=>{let g=createGame(4);g.players.red[0]=0;g.players.green[0]=40;g.turn=0;g=applyMove({...g,dice:1},0,1);assert.equal(g.players.green[0],-1);assert.equal(g.turn,0);});
test("safe square cannot capture",()=>{let g=createGame(4);g.players.red[0]=7;g.players.green[0]=47;g.turn=0;g=applyMove(g,0,1);assert.equal(g.players.green[0],47);});
test("exact roll required to finish",()=>{let g=createGame(4);g.players.red[0]=55;g.turn=0;assert.equal(legalMoves(g,2).length,0);assert.equal(legalMoves(g,1)[0].to,56);});
test("six grants extra turn",()=>{let g=started();assert.equal(g.turn,0);});
test("no legal move passes non-six turn",()=>{let g=createGame(4);g=resolveRoll(g,4);assert.equal(g.turn,1);assert.equal(g.message,"no_move");});
test("each colour lane geometry",()=>{for(const c of CONFIG.ORDER)assert.equal(LANES[c].length,5);assert.equal(absoluteIndex("green",0),13);});
test("four home tokens declare winner",()=>{let g=createGame(2);g.players.red=[56,56,56,55];g=applyMove(g,3,1);assert.equal(g.winner,"red");});
test("capture extra turn",()=>{let g=createGame(4);g.players.red[0]=0;g.players.green[0]=40;g=applyMove(g,0,1);assert.equal(g.turn,0);});

test("extra turn clears dice so player can roll again",()=>{let g=createGame(4);g=resolveRoll(g,6);g=applyMove(g,0,6);assert.equal(g.turn,0);assert.equal(g.dice,null);});
test("no legal move on six keeps turn and clears dice",()=>{let g=createGame(4);g.players.red=[51,52,53,54];g=resolveRoll(g,6);assert.equal(g.turn,0);assert.equal(g.dice,null);assert.equal(g.message,"no_move");});


test("four-player hard bots can complete a full game",()=>{
 let g=createGame(4,"computer","hard"),seed=246813579,steps=0;
 const nextRoll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed%6)+1;};
 while(!g.winner&&steps<100000){
  const roll=nextRoll();g=resolveRoll(g,roll);steps++;
  if(g.message==="rolled"){
   const token=botChooseMove(g,roll,"hard");
   assert.notEqual(token,null);
   g=applyMove(g,token,roll);
  }
 }
 assert.ok(g.winner, `game did not finish in ${steps} turns`);
 assert.ok(["red","green","yellow","blue"].includes(g.winner));
});

test("four-player layout puts the human blue first, with red/green above and yellow last",()=>{
 const g=createGame(4,"computer");
 assert.deepEqual(g.seats,["blue","red","green","yellow"]);
 assert.equal(g.seats[0],"blue");
});
test("dice values stay within the six visible pip faces",()=>{
 const values=[0,1,2,3,4,5].map(v=>rollDice({getRandomValues(a){a[0]=v;return a;}}));
 assert.deepEqual(values,[1,2,3,4,5,6]);
});
