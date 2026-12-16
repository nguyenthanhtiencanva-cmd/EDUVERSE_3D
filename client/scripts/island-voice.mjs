import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {answers} from '../src/world/roam/conversation.js';
const out='public/audio/island';
const rows=Object.entries(answers).flatMap(([key,text])=>['NF','NM2'].map(speaker=>({
  speaker,text,filename:speaker+'-'+key+'.wav'
})));
if(process.argv.includes('--list'))console.log(JSON.stringify(rows));
else{
  mkdirSync(out,{recursive:true});
  execFileSync('python3',['scripts/van-gia-voice.py',out],{input:JSON.stringify(rows),stdio:['pipe','inherit','inherit']});
}
