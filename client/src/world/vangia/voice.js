export const PORT_VOICES = {
  'vg-npc-staff':'NM1', 'vg-npc-ferry':'NF', 'vg-npc-fisher':'NM2',
  portNguDan:'SM', portBanHang:'SF', portKhachDuLich:'NF',
};

// Chỉ tải câu đang nói. Số thứ tự 0 là lời chào, sau đó là từng lựa chọn.
export function spokenLine(item) {
  if(item?.scope==='island'&&/^(NF|NM2)-[a-zA-Z]+$/.test(item.id))
    return {filename:item.id+'.wav',url:'/audio/island/'+item.id+'.wav'};
  if (item?.scope !== 'vangia' || !['npc','trip'].includes(item.kind)) return null;
  const index = item.answer ? item.dialogue.choices.indexOf(item.answer)+1 : 0;
  const text = item.answer?.reply ?? item.dialogue?.greeting ?? item.description;
  const filename = item.id+'-'+index+'.wav';
  return {text:text.replace(/["“”]/g,''), speaker:item.voice ?? PORT_VOICES[item.id], filename, url:'/audio/van-gia/'+filename};
}

// Năng lượng các dải tiếng nói gợi ý độ tròn môi và các âm xát.
// Chỉ xử lý âm thanh của tệp đang phát trong game.
export function speechShape(samples,bins,sampleRate,result){
  let sum=0,low=0,mid=0,high=0;
  for(const v of samples)sum+=v*v;
  const energy=Math.min(1,Math.max(0,(Math.sqrt(sum/samples.length)-.006)*8.3));
  for(let i=1;i<bins.length;i++){
    const hz=i*sampleRate/(2*bins.length);
    if(hz>7900)break;
    const power=10**(bins[i]/10);
    if(hz<730)low+=power;
    else if(hz<2800)mid+=power;
    else high+=power;
  }
  const total=low+mid+high+1e-9;
  const hiss=Math.min(1,5*high/total);
  result.open=energy*(1-.55*hiss);
  result.round=energy*Math.max(0,low/total-.45)*1.74;
  result.spread=energy*Math.min(1,mid/total*1.63+hiss);
  return result;
}

// Tách ở ranh giới từ để phát đoạn đầu trong khi tổng hợp đoạn tiếp theo.
export function speechParts(text){
  const parts=[];
  let phrase='';
  for(const word of text.trim().split(/\s+/)){
    if(phrase.length+word.length>=126&&phrase){parts.push(phrase);phrase='';}
    phrase+=(phrase?' ':'')+word.slice(0,125);
    if(/[.!?…]$/.test(word)||phrase.length>42&&/[,;:]$/.test(word)){
      parts.push(phrase);phrase='';
    }
  }
  if(phrase)parts.push(phrase);
  return parts;
}
export function createVoice(ctx, output) {
  const analyser=ctx.createAnalyser();
  analyser.fftSize=512;
  analyser.smoothingTimeConstant=.36;
  const frequencies=new Float32Array(analyser.frequencyBinCount);
  const shape={open:0,round:0,spread:0};
  const data=new Float32Array(analyser.fftSize);
  const gain=ctx.createGain();
  gain.gain.value=.83;
  analyser.connect(gain).connect(output);
  let current, request;
  const nodes=new Set();
  async function speak(item) {
    if (current===item) return;
    current=item;
    request?.abort();
    for(const node of nodes)node.stop();
    nodes.clear();
    const line=spokenLine(item);
    if (!line&&!item?.liveText) return;
    const controller=request=new AbortController();
    try {
      const signal=controller.signal;
      let next=0;
      for(const text of item.liveText?speechParts(item.liveText):[null]){
        const response=text?await fetch('http://127.0.0.1:18472/speak',{
          signal,method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
          body:JSON.stringify({text,speaker:item.speaker})
        }):await fetch(line.url,{signal});
        if(!response.ok)throw Error('HTTP '+response.status);
        const clip=await ctx.decodeAudioData(await response.arrayBuffer());
        if(signal.aborted||ctx.state==='closed')return;
        const node=ctx.createBufferSource();
        node.buffer=clip;node.connect(analyser);
        nodes.add(node);
        node.onended=()=>{nodes.delete(node);node.disconnect();};
        next=Math.max(next,ctx.currentTime);
        node.start(next);
        next+=clip.duration+.093;
      }
    } catch (error) {
      if (!controller.signal.aborted){
        if(item.liveText&&item.recorded&&line&&!nodes.size)return speak({...item,liveText:null});
        item.onUnavailable?.();
        console.warn('Không phát được lời thoại',line?.filename,error);
      }
    }
  }
  function articulation(id) {
    if(current?.id!==id || !nodes.size)return null;
    analyser.getFloatTimeDomainData(data);
    analyser.getFloatFrequencyData(frequencies);
    return speechShape(data,frequencies,ctx.sampleRate,shape);
  }
  return {speak,articulation,amplitude:id=>articulation(id)?.open??0,stop:()=>speak(null)};
}
