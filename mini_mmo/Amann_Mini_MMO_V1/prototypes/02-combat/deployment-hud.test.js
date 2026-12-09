const test=require('node:test'),assert=require('node:assert/strict'),H=require('./deployment-hud');
test('HUD projects own selected live ship only; cargo and manifest use authoritative snapshot',()=>{
const snap={deployment:{ships:[{id:0,owner:0,role:'dropship',state:'alive',sortie:{bayOpen:true}},{id:1,owner:0,role:'rook',parentId:0,state:'aboard'},{id:2,owner:1,role:'dropship',state:'alive'}]},mining:{orbit:[{seat:0,holds:[{unit:0,quantity:8,capacity:240},{unit:1,quantity:12,capacity:60}]}],ships:[]}};
const m=H.model(snap,0,0);assert.equal(m.aboard,1);assert.equal(m.holdTotal,20);assert.equal(m.ship.sortie.bayOpen,true);assert.equal(H.model(snap,0,2).ship,undefined);assert.equal(H.model(snap,0,1).ship,undefined);assert.equal(H.model(snap,0,-1).ship,undefined);
});
