(function(root){'use strict';
const config=Object.freeze({
 groupSize:11,cycles:11,frequencies:['WEEKLY','MONTHLY'],
 installment:{minimumPaise:20000,defaultPaise:100000,stepPaise:10000},
 commissionBps:150,maxDiscountBps:3000,minBidStepPaise:5000,
 formingExpiryDays:15,auctionDelayDays:2,auctionWindowMinutes:30,
 antiSnipeWindowSeconds:60,antiSnipeExtensionSeconds:60,maxAntiSnipeExtensions:5,
 collectionRetryCount:2,collectionRetryWindowDays:3,bufferMandateCycles:1,
 monthlyIncomeCommitmentBps:4000,lateFeeDefaultPaise:0,lateFeeMaxBps:200,
 timezone:'Asia/Kolkata',currency:'INR',moneyUnit:'paise',
 liveEnabled:false,storageMode:'LOCAL_MOCK_ONLY',
 registeredForemanName:'',registeredForemanNumber:'',
 collections:{groups:'moneyJarGroups',profiles:'moneyJarProfiles',audit:'moneyJarAudit'},
 states:{FORMING:'FORMING',READY:'READY',ACTIVE:'ACTIVE',COMPLETED:'COMPLETED',DISSOLVED:'DISSOLVED'},
 kycStates:{NOT_STARTED:'NOT_STARTED',PENDING:'PENDING',VERIFIED:'VERIFIED',REJECTED:'REJECTED'}
});
if(typeof module!=='undefined'&&module.exports)module.exports=config;
root.MoneyJarConfig=config;
})(typeof window!=='undefined'?window:globalThis);
