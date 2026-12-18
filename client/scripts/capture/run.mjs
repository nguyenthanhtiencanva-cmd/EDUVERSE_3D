import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const here=fileURLToPath(new URL('.',import.meta.url));
const base=resolve(here,'../../../.capture');
const env=resolve(base,'venv');
const python=resolve(env,process.platform==='win32'?'Scripts/python.exe':'bin/python');
const args=process.argv.slice(2);
function run(cmd,...argv){
  const r=spawnSync(cmd,argv,{stdio:'inherit'});
  if(r.error)throw r.error;
  if(r.status!==0)process.exit(r.status??1);
}
if(args[0]==='setup'){
  mkdirSync(base,{recursive:true});
  if(!existsSync(python))run('uv','venv','--python','3.12',env);
  run('uv','pip','install','--python',python,'-r',resolve(here,'requirements.txt'));
  if(args.includes('--brush')){
    if(process.platform!=='darwin'||process.arch!=='arm64')throw Error('Bản Brush tự cài dành cho Mac Apple Silicon. Dùng biến BRUSH cho hệ máy khác.');
    const archive=resolve(base,'brush.tar.xz');
    const digest='65b2631398c839be3c1d4d7160fe2326389dec87830aac0710985e6690a1048c';
    const valid=()=>existsSync(archive)&&createHash('sha256').update(readFileSync(archive)).digest('hex')===digest;
    if(!valid())run('curl','-fsSL','-o',archive,'https://github.com/ArthurBrussee/brush/releases/download/v0.3.0/brush-app-aarch64-apple-darwin.tar.xz');
    if(!valid())throw Error('Sai SHA-256 của Brush');
    run('tar','-xf',archive,'-C',base);
  }
}else if(!existsSync(python)){
  console.error('Cài công cụ trước bằng npm run capture -- setup (Mac M1 trở lên có thể thêm --brush).');
  process.exitCode=1;
}else run(python,resolve(here,'capture.py'),...args);
