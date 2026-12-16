import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {answers} from '../src/world/roam/conversation.js';
import {extraLines} from '../src/world/roam/localTalk.js';
const out='public/audio/island';
const lines=process.argv.includes('--extra')?extraLines:{...answers,...extraLines};
const rows=Object.entries(lines).flatMap(([key,text])=>{
  const speakers=['nightMeal','nightSale','closed','delivered'].includes(key)?['NF']:['NF','NM2'];
  return speakers.map(speaker=>({speaker,text,live:!!extraLines[key],filename:speaker+'-'+key+'.wav'}));
});
if(process.argv.includes('--list'))console.log(JSON.stringify(rows));
else{
  mkdirSync(out,{recursive:true});
  execFileSync(process.env.PYTHON||'python3',['scripts/van-gia-voice.py',out],{input:JSON.stringify(rows),stdio:['pipe','inherit','inherit']});
}
