// Node 24. Keep job identifiers and signed downloads out of the client and Git.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';

const root=fileURLToPath(new URL('../../',import.meta.url));
if(!process.env.MESHY_API_KEY)process.loadEnvFile(path.join(root,'.env'));
const dir=path.join(root,'.capture','meshy-vangia');
const photo='Original fictional adult character from a coastal village in Quang Ninh, northern Vietnam. Photorealistic full-length studio casting photo of ONE person, straight-on front view, even soft frontal fill, clean neutral pale grey background. Look straight ahead at camera. Entire head and shoes visible. Natural adult body proportions, subtle skin pores, brown eyes with sharp irises, realistic hands. Arms straight diagonally down to sides in A-pose, separated from body, open relaxed empty hands. Feet shoulder width apart. No scenery, accessories in hands, shadow, writing or logos. ';
const cast={
  minh:{height:1.73,description:'Minh, a handsome Vietnamese male island explorer aged 28. Athletic lean build, naturally broad shoulders. Warm tan skin, angular jaw, dark brown almond shaped eyes, defined brows, smooth black short side-swept hair tapered above the ears, clean shaven, subtle confident friendly smile. Refined modern coastal adventure outfit. Deep petrol teal short sleeve fitted performance swim shirt, ivory shoulder panels, single burnt orange band on each sleeve, realistic seams and fabric grain. Charcoal hiking board shorts just above knees with side zip pockets. Dark navy low-profile water shoes with light rubber soles, no socks. Slim sports watch. No bags, no hat, no glasses.'},
  angler:{height:1.65,description:'A lean 58 year old Vietnamese fisherman. Deep tan, angular cheekbones, expressive gentle eyes with laugh lines, cropped salt and pepper hair at temples, neat small grey moustache. Quiet warm closed-mouth smile. Worn navy fisherman bucket hat with short brim tilted up to reveal entire forehead. Sunfaded indigo cotton work shirt with sleeves rolled below elbows, patched chest pocket, off-white undershirt, olive work trousers rolled just above ankles, black rubber slip-on deck shoes. Authentic weathering and seam detail.'},
  vendor:{height:1.56,description:'A charismatic 36 year old Vietnamese woman who runs a small coconut stall. Warm medium complexion, softly rounded cheeks, lively eyes, defined dark brows and a friendly subtle closed-lip smile. Black hair swept neatly into a low bun, wisps at temples, no hat. Muted sea-jade button-front linen blouse with elegant small ivory botanical print and rolled elbow length sleeves, ochre short tied waist apron with one large pocket ending mid thigh, slim dark navy ankle pants, warm brown flat closed shoes. Natural textile detail.'}
};
const stage=process.argv[2],roles=process.argv.slice(3);
if(!['concept','model','rig','status'].includes(stage)||!roles.length||roles.some(k=>!Object.hasOwn(cast,k))||new Set(roles).size!==roles.length)
  throw new Error('Dùng concept|model|rig|status với minh, angler hoặc vendor');
if(!process.env.MESHY_API_KEY)throw new Error('Chưa có MESHY_API_KEY');
fs.mkdirSync(dir,{recursive:true});
async function api(endpoint,body){
  const response=await fetch('https://api.meshy.ai/openapi/v1/'+endpoint,{
    headers:{Authorization:'Bearer '+process.env.MESHY_API_KEY,'Content-Type':'application/json'},
    method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000)});
  if(!response.ok){
    const detail=await response.json().catch(()=>({}));
    throw new Error('Meshy HTTP '+response.status+' '+(detail.message??detail.code??'').toString().replaceAll(process.env.MESHY_API_KEY,'[hidden]').slice(0,180));
  }
  return response.json();
}
async function download(url,file){
  if(!url||new URL(url).protocol!=='https:')throw new Error('Thiếu tệp '+file);
  const res=await fetch(url,{signal:AbortSignal.timeout(120000)});
  if(!res.ok)throw new Error('Tải '+file+' HTTP '+res.status);
  const buf=Buffer.from(await res.arrayBuffer());
  if(file.endsWith('.glb')&&buf.toString('ascii',0,4)!=='glTF')throw new Error('GLB hỏng');
  fs.writeFileSync(path.join(dir,file),buf);
}
async function run(role){
  const {description,height}=cast[role];
  const stateFile=path.join(dir,role+'.json');
  const state=fs.existsSync(stateFile)?JSON.parse(fs.readFileSync(stateFile)):{};
  if(stage==='status'){console.log(role,Object.keys(state));return;}
  const [endpoint,previous,body]={
    concept:['text-to-image',null,{ai_model:'nano-banana-2',prompt:photo+description,pose_mode:'a-pose'}],
    model:['image-to-3d','concept',{input_task_id:state.concept,ai_model:'latest',pose_mode:'a-pose',should_remesh:true,
      topology:'triangle',target_polycount:28000,should_texture:true,texture_resolution:'4k',enable_pbr:true,target_formats:['glb']}],
    rig:['rigging','model',{input_task_id:state.model,height_meters:height}]
  }[stage];
  if(previous&&!state[previous])throw new Error('Thiếu '+previous);
  if(!state[stage]){
    const {result}=await api(endpoint,body);
    if(!result||typeof result!=='string')throw new Error('Thiếu id tác vụ');
    state[stage]=result;
    fs.writeFileSync(stateFile,JSON.stringify(state,null,2));
  }
  for(let i=0;i<240;i++){
    const task=await api(endpoint+'/'+state[stage]);
    console.log(role,stage,task.status,task.progress);
    if(task.status==='SUCCEEDED'){
      if(stage==='concept')await download(task.image_urls[0],role+'-concept.png');
      if(stage==='model'){
        if(task.thumbnail_url)await download(task.thumbnail_url,role+'-preview.png');
        await download(task.model_urls.glb,role+'-model.glb');
      }
      if(stage==='rig'){
        await download(task.result.rigged_character_glb_url,role+'-rig.glb');
        if(role==='minh'){
          const clips=task.result.basic_animations;
          for(const name of ['walking','running'])await download(clips[name+'_glb_url'],role+'-'+name+'.glb');
        }
      }
      return;
    }
    if(!['PENDING','IN_PROGRESS','QUEUED'].includes(task.status))throw new Error('Kiểm tra tác vụ Meshy '+role+' '+stage+' '+task.status);
    await sleep(6000);
  }
  throw new Error('Quá thời gian. Chạy lại để đọc tác vụ đã lưu');
}
const results=await Promise.allSettled(roles.map(run));
for(const result of results)if(result.status==='rejected'){
  console.error(result.reason.message);
  process.exitCode=1;
}
