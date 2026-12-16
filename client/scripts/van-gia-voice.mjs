// Chạy từ client. Xem hướng dẫn và giấy phép trong tài liệu hành trình.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { STOPS, tripItem } from '../src/world/vangia/trip.js';
import { INTERACTABLES } from '../src/player/interactions.js';
import { PORT_CONVERSATIONS } from '../src/world/vangia/conversations.js';
import { spokenLine } from '../src/world/vangia/voice.js';

const out='public/audio/van-gia';
mkdirSync(out,{recursive:true});

const items=INTERACTABLES.vangia.filter(item=>item.kind==='npc');
for (const [id,dialogue] of Object.entries(PORT_CONVERSATIONS)) {
  for (const answer of [null,...dialogue.choices]) items.push({scope:'vangia',kind:'npc',id,dialogue,answer});
}
items.push(...Object.keys(STOPS).map(tripItem));
const input=JSON.stringify(items.map(spokenLine));
if(process.argv.includes('--list'))console.log(input);
else execFileSync('python3',['scripts/van-gia-voice.py',out],{input,stdio:['pipe','inherit','inherit']});
