// เทียบการเดินของเกมก่อนและหลังแก้   TRY=nomana = แบบไม่มีแรงท่า
import {resolve} from 'node:path';const d=resolve(process.argv[2]||'.');const {createWorld,step,nextRound,matchOver}=await import(d+'/js/sim.js');const {think,newBrain}=await import(d+'/js/bot.js');
import {createHash} from 'node:crypto';const h=createHash('sha1');
for(const a of ['glove','umb','amp','cam'])for(const b of ['glove','umb','amp','cam'])for(const s of [1,2,3]){const w=createWorld({items:[a,b],seed:s*97}),B=[newBrain(),newBrain()];for(let t=0;t<9000;t++){const e=step(w,[think(w,0,B[0],'hard'),think(w,1,B[1],'mid')]);if(t%5==0||e.length)h.update(JSON.stringify([e,w.f.map(f=>({...f,k:undefined}))]));if(w.phase==='over'&&w.pt>30){if(matchOver(w))break;nextRound(w,[a,b])}}}
console.log(h.digest('hex'));
