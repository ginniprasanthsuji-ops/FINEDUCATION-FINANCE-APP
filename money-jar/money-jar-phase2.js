(function(root){'use strict';
const C=root.MoneyJarConfig||(typeof require==='function'?require('./money-jar-config'):null);
function assertPaise(n){if(!Number.isSafeInteger(n)||n<0)throw new Error('Amount must be non-negative integer paise.');return n;}
function createMandate({memberId,groupId,installmentPaise,cycles=C.cycles,bufferCycles=C.bufferMandateCycles},provider){assertPaise(installmentPaise);if(!memberId||!groupId||cycles!==11||bufferCycles!==1)throw new Error('Invalid mandate terms.');return provider.createMandate({memberId,groupId,amountPaise:installmentPaise,maxCycles:cycles+bufferCycles}).then(result=>({...result,maxAmountPaise:installmentPaise,maxCycles:cycles+bufferCycles}));}
async function collectCycle({group,members,cycle,attempt=1},provider){
 if(!group||group.status!=='ACTIVE'||cycle<1||cycle>11)throw new Error('Group or cycle is not collectible.');
 if(members.length!==11||members.some(m=>m.mandateStatus!=='ACTIVE'))throw new Error('All 11 active mandates are required.');
 const results=[];for(const member of members){const key=group.id+':'+cycle+':'+member.id;const result=await provider.executeDebit({amountPaise:group.installmentPaise,idempotencyKey:key+':'+attempt});results.push({memberId:member.id,cycle,attempt,status:result.status,amountPaise:group.installmentPaise,transactionId:result.transactionId||null});}
 return {cycle,results,allCollected:results.every(x=>x.status==='SUCCESS'),failedMemberIds:results.filter(x=>x.status!=='SUCCESS').map(x=>x.memberId)};
}
function retryAllowed(collection,now=new Date(),createdAt){if(collection.status==='SUCCESS'||collection.attempt>=C.collectionRetryCount+1)return false;const base=new Date(createdAt||collection.createdAt||now).getTime();return now.getTime()-base<=C.collectionRetryWindowDays*86400000;}
function auctionEligibility({allCollected,cycle,previousWinners=[],memberId,mandateStatus}){return Boolean(allCollected&&cycle>=1&&cycle<11&&mandateStatus==='ACTIVE'&&!previousWinners.includes(memberId));}
function openAuction({allCollected,cycle,potPaise,now=new Date()}){assertPaise(potPaise);if(!allCollected||cycle<1||cycle>10)throw new Error('Auction requires complete collections; final cycle has no auction.');return {status:'OPEN',cycle,potPaise,openedAt:now.toISOString(),closesAt:new Date(now.getTime()+C.auctionWindowMinutes*60000).toISOString(),extensions:0,bids:[]};}
function placeBid(auction,{memberId,discountPaise,now=new Date(),maxDiscountBps=C.maxDiscountBps}){
 if(auction.status!=='OPEN'||!memberId||!Number.isSafeInteger(discountPaise)||discountPaise<=0)throw new Error('Auction is not open or bid is invalid.');
 const closes=new Date(auction.closesAt).getTime(),at=now.getTime();if(at>closes)throw new Error('Auction has closed.');
 const max=Math.floor(auction.potPaise*maxDiscountBps/10000);if(discountPaise>max||discountPaise%C.minBidStepPaise!==0)throw new Error('Bid exceeds configured cap or ₹50 step.');
 if(auction.bids.some(b=>b.memberId===memberId))throw new Error('One bid per member.');
 const next={...auction,bids:[...auction.bids,{memberId,discountPaise,at:now.toISOString()}]};
 if(closes-at<=C.antiSnipeWindowSeconds*1000&&next.extensions<C.maxAntiSnipeExtensions){next.closesAt=new Date(closes+C.antiSnipeExtensionSeconds*1000).toISOString();next.extensions++;}
 return next;
}
function settleAuction(auction,{now=new Date(),seed='MOCK-SEED'}={}){
 if(auction.status!=='OPEN'||now.getTime()<new Date(auction.closesAt).getTime())throw new Error('Auction has not closed.');
 const bids=[...auction.bids].sort((a,b)=>b.discountPaise-a.discountPaise||a.at.localeCompare(b.at)||a.memberId.localeCompare(b.memberId));
 let winner=bids[0]||null;let drawWinnerId=null;if(!winner){const eligible=arguments[1]?.eligibleMemberIds||[];if(!eligible.length)throw new Error('No-bid draw requires eligible member IDs.');let hash=0;for(const ch of String(seed))hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;drawWinnerId=eligible[hash%eligible.length];}return {...auction,status:'SETTLED',winnerId:winner?.memberId||drawWinnerId,winningDiscountPaise:winner?.discountPaise||0,drawSeed:winner?null:String(seed),settledAt:now.toISOString()};
}
function payoutAmounts({potPaise,discountPaise}){assertPaise(potPaise);assertPaise(discountPaise);if(discountPaise>potPaise)throw new Error('Discount cannot exceed pot.');const gross=potPaise-discountPaise,commission=Math.floor(potPaise*C.commissionBps/10000);return {grossPaise:gross,commissionPaise:commission,netPayoutPaise:gross-commission};}
function createPayout({groupId,cycle,memberId,amountPaise,idempotencyKey},provider,registry={}){
 assertPaise(amountPaise);if(!groupId||!memberId||!Number.isInteger(cycle)||cycle<1||cycle>11||!idempotencyKey)throw new Error('Invalid payout request.');
 if(registry[idempotencyKey])return Promise.resolve(registry[idempotencyKey]);
 const pending=provider.payout({amountPaise,idempotencyKey}).then(result=>{const record={...result,groupId,cycle,memberId,amountPaise,idempotencyKey};registry[idempotencyKey]=record;return record;});return pending;
}
function dividendAllocation({totalDividendPaise,memberIds,carryPaise=0}){assertPaise(totalDividendPaise);assertPaise(carryPaise);if(!Array.isArray(memberIds)||memberIds.length!==11)throw new Error('Dividend requires 11 members.');const total=totalDividendPaise+carryPaise,each=Math.floor(total/11),distributed=each*11;return {perMemberPaise:each,allocations:memberIds.map(memberId=>({memberId,amountPaise:each})),carryForwardPaise:total-distributed};}
function appendLedger(ledger,entry){if(!entry||!entry.idempotencyKey||!Number.isSafeInteger(entry.debitPaise)||!Number.isSafeInteger(entry.creditPaise)||entry.debitPaise<0||entry.creditPaise<0||entry.debitPaise!==entry.creditPaise)throw new Error('Ledger entry must balance and include idempotency key.');if(ledger.some(x=>x.idempotencyKey===entry.idempotencyKey))return ledger;return [...ledger,{...entry,sequence:ledger.length+1,createdAt:entry.createdAt||new Date().toISOString()}];}
function reverseLedger(ledger,sequence,reason){const original=ledger.find(x=>x.sequence===sequence);if(!original||!reason)throw new Error('Original entry and reversal reason required.');return appendLedger(ledger,{idempotencyKey:'REV:'+original.idempotencyKey,debitPaise:original.creditPaise,creditPaise:original.debitPaise,description:'Reversal: '+reason,reversesSequence:sequence});}
const api={createMandate,collectCycle,retryAllowed,auctionEligibility,openAuction,placeBid,settleAuction,payoutAmounts,createPayout,dividendAllocation,appendLedger,reverseLedger};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MoneyJarPhase2=api;
})(typeof window!=='undefined'?window:globalThis);
