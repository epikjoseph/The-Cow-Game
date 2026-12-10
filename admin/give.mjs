// Cow Game admin tool: hand out gifts and look up players.
// Runs on YOUR computer with a service account key. Never commit or upload that key.
//
// Setup (once):
//   1. Firebase console -> Project settings -> Service accounts -> Generate new private key.
//      Save the file OUTSIDE your game folder, e.g. C:\keys\cow-key.json
//   2. In this folder:  npm install firebase-admin
//   3. Tell the tool where the key is:
//        Windows (PowerShell):  $env:GOOGLE_APPLICATION_CREDENTIALS="C:\keys\cow-key.json"
//        Mac/Linux:             export GOOGLE_APPLICATION_CREDENTIALS=/path/cow-key.json
//
// Usage:
//   node give.mjs players                          list players (uid, days, cows, poo)
//   node give.mjs <uid> poo 1000000 "Sorry!"       personal gift
//   node give.mjs <uid> money 500 "Event prize"
//   node give.mjs <uid> epic 2
//   node give.mjs <uid> bells 3
//   node give.mjs <uid> cow midas "Winner!" --fx=midas,noneuc
//   node give.mjs all money 200 "Welcome back"     gift for everyone
//   add --days=7 to make a gift expire after 7 days (recommended for "all")
//   node give.mjs list                             show gifts for everyone
//   node give.mjs remove <giftId>                  delete a gift for everyone
//   node give.mjs names                            list ranked names (uid, name, PR)
//   node give.mjs rename <uid> "New Name"           force a new ranked name (for rude names; 2 to 16 letters, digits, space _ . -)
import {readFileSync} from 'fs';
import {initializeApp,cert} from 'firebase-admin/app';
import {getFirestore,FieldValue,Timestamp} from 'firebase-admin/firestore';

const keyPath=process.env.GOOGLE_APPLICATION_CREDENTIALS;
if(!keyPath){console.error('Set GOOGLE_APPLICATION_CREDENTIALS to your service account key file (see the top of this file).');process.exit(1)}
initializeApp({credential:cert(JSON.parse(readFileSync(keyPath,'utf8')))});
const db=getFirestore();

const flags=Object.fromEntries(process.argv.slice(2).filter(a=>a.startsWith('--')).map(a=>{const [k,...v]=a.slice(2).split('=');return [k,v.join('=')||true]}));
const args=process.argv.slice(2).filter(a=>!a.startsWith('--'));
const NUM=['poo','money','epic','bells'];

async function main(){
  const [who,type,val,note]=args;
  if(who==='names'){
    const snap=await db.collection('ranked').get();
    console.table(snap.docs.map(d=>({uid:d.id,name:d.data().name,pr:d.data().pr})));return;
  }
  if(who==='rename'){
    const uid=type,name=String(val||'').replace(/[^\p{L}\p{N} _.\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,16);
    if(!uid||name.length<2){console.error('Usage: node give.mjs rename <uid> "New Name"');process.exit(1)}
    await db.collection('nameset').doc(uid).set({name,at:FieldValue.serverTimestamp()});
    const r=db.collection('ranked').doc(uid);if((await r.get()).exists)await r.update({name});
    console.log('Renamed',uid,'to',name,'(the game picks this up the next time the player is online).');return;
  }
  if(who==='players'){
    const snap=await db.collection('saves').get();
    const rows=snap.docs.map(d=>{const s=d.data().summary||{};return{uid:d.id,days:s.days,cows:s.cows,barn:s.tier,poo:s.poo,berries:s.money,lastSaved:d.data().updatedAt&&d.data().updatedAt.toDate().toISOString()}});
    console.table(rows);return;
  }
  if(who==='list'){
    const snap=await db.collection('gifts').get();
    console.table(snap.docs.map(d=>({id:d.id,...d.data(),expiresAt:d.data().expiresAt&&d.data().expiresAt.toDate().toISOString()})));return;
  }
  if(who==='remove'){await db.collection('gifts').doc(type).delete();console.log('removed',type);return}

  if(!who||!type||val===undefined){console.error('Usage: node give.mjs <uid|all> <poo|money|epic|bells|cow> <amount|cowId> ["note"] [--fx=a,b] [--days=7]');process.exit(1)}
  const g={type,note:note||'',createdAt:FieldValue.serverTimestamp()};
  if(NUM.includes(type)){
    const n=Number(val);if(!Number.isFinite(n)||n<1){console.error('Amount must be a number of 1 or more');process.exit(1)}
    g.amount=Math.floor(n);
  }else if(type==='cow'){
    g.cow=val;if(flags.fx&&flags.fx!==true)g.fx=flags.fx.split(',').filter(Boolean);
  }else{console.error('Type must be poo, money, epic, bells or cow');process.exit(1)}
  if(flags.days){g.expiresAt=Timestamp.fromMillis(Date.now()+Number(flags.days)*864e5)}

  if(who==='all'){
    const ref=await db.collection('gifts').add(g);
    console.log('Gift for everyone created:',ref.id);
  }else{
    const exists=(await db.collection('saves').doc(who).get()).exists;
    if(!exists)console.warn('Warning: no save found for that uid. Check it with:  node give.mjs players');
    const ref=await db.collection('mail').add({...g,to:who,claimed:false});
    console.log('Gift sent to',who+':',ref.id);
  }
}
main().catch(e=>{console.error(e.message);process.exit(1)});
