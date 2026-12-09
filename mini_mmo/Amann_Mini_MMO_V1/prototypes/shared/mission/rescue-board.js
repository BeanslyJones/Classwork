'use strict';
// Prototype contract state machine implementing Decisions 27/28.
// No payments, REP or player authentication until an account service exists.
function createRescueBoard(){
 const jobs=new Map();let seq=0;
 const string=(s,name,max=80)=>{if(typeof s!=='string'||!s.trim()||s.length>max)throw Error(`Invalid ${name}`);return s.trim()};
 const urgency=v=>{if(!['yellow','red'].includes(v))throw Error('Urgency must be yellow or red');return v};
 const round=v=>{if(!Number.isFinite(v)||v<=0||v>1e8)throw Error('Price must be positive');return Math.round(v*100)/100};
 const publicJob=j=>({id:j.id,requester:j.requester,zone:j.zone,urgency:j.urgency,status:j.status,createdAt:j.createdAt,bidCount:j.bids.length,accepted:j.accepted?{rescuer:j.accepted.rescuer,price:j.accepted.price}:null});
 function open(input){const j={id:`R-${++seq}`,requester:string(input.requester,'requester'),zone:string(input.zone,'zone'),urgency:urgency(input.urgency),maxBid:round(input.maxBid),status:'open',createdAt:Date.now(),bids:[],accepted:null};jobs.set(j.id,j);return publicJob(j)}
 function bid(input){const j=jobs.get(input.id);if(!j)throw Error('Unknown rescue job');if(j.status!=='open')throw Error('Rescue bidding is closed');const rescuer=string(input.rescuer,'rescuer');if(rescuer===j.requester)throw Error('Cannot bid on your own rescue');const price=round(input.price);const old=j.bids.find(x=>x.rescuer===rescuer);if(old)old.price=price;else j.bids.push({rescuer,price});return {id:j.id,submitted:true,bidCount:j.bids.length}}
 function view(input){const j=jobs.get(input.id);if(!j)throw Error('Unknown rescue job');const base=publicJob(j);if(input.requester===j.requester){base.maxBid=j.maxBid;base.bids=j.bids.map(x=>({...x,overBudget:x.price>j.maxBid})).sort((a,b)=>a.price-b.price)}return base}
 function accept(input){const j=jobs.get(input.id);if(!j)throw Error('Unknown rescue job');if(j.status!=='open')throw Error('Rescue bidding is closed');if(input.requester!==j.requester)throw Error('Only requester may accept a bid');const b=j.bids.find(x=>x.rescuer===input.rescuer);if(!b)throw Error('No bid from rescuer');j.accepted={...b};j.status='accepted';return publicJob(j)}
 function finish(input){const j=jobs.get(input.id);if(!j)throw Error('Unknown rescue job');if(j.status!=='accepted')throw Error('No accepted rescue to complete');if(input.requester!==j.requester)throw Error('Only requester can finish rescue');j.status=input.success===true?'completed':'failed';return publicJob(j)}
 function list(){return [...jobs.values()].map(publicJob)}
 return {open,bid,view,accept,finish,list};
}
module.exports={createRescueBoard};
