import React,{useEffect,useState} from 'react';
import {BookOpen,Check,ChevronRight,Send,Volume2,X} from 'lucide-react';
import {islandVoice,SoundButton} from '../vangia/PortAudio';
import {answerFor,canGenerate,askLocal,lineFor,precise,extraLines} from './localTalk';
import {market,cafe,nightMarket,nightOpen,sitDown,footGuide,nearbySpeaker,stamp,tour,nextStop,trade} from './islandLife';
import {bearing,navigate,turn} from './journey';
import {dist} from './island';

export function talk(p){
  const who=nearbySpeaker(p);
  if(!who)return;
  if(who===market)stamp(p,'meet');
  const angle=who.home?bearing(who,p):who.yaw;
  p.speed=0;
  p.chat={who,angle,intent:null,serial:0,at:0};
  answer(p,who.role);
}
function answer(p,line){
  const c=p.chat;
  c.request?.abort();
  c.request=null;c.generated=null;c.offline=false;c.silent=false;c.line=line;
  c.serial++;
  c.id=c.who.voice+'-'+line;
}
function Bag({p}){
  const {shells,fish,shrimp}=p.book;
  return <div className="bag">{shells} vỏ sò　·　{fish} cá　·　{shrimp} tôm</div>;
}
export function Conversation({p,close,update}){
  const c=p.chat,who=c.who;
  const [question,setQuestion]=useState('');
  const voice=islandVoice();
  useEffect(()=>()=>c.request?.abort(),[c]);
  const live=!!c.generated||!!extraLines[c.line]&&canGenerate;
  const voiced=!c.request;
  useEffect(()=>{
    if(!voice||!voiced)return;
    const serial=c.serial;
    voice.speak({scope:'island',id:c.id,speaker:who.voice,recorded:!c.generated,liveText:live?lineFor(c):null,
      onUnavailable:()=>{if(p.chat===c&&serial===c.serial){c.silent=true;update();}}});
    return ()=>voice.stop();
  },[voice,c.id,c.serial,voiced]);
  async function ask(text,free=false){
    text=text.trim();
    if(!text)return;
    const {intent,line}=answerFor(p,text);
    c.intent=intent;
    answer(p,line);setQuestion('');
    if(!free||!canGenerate||precise.has(intent)&&!/(kể|kỷ niệm|cảm thấy|thích nhất|câu chuyện)/i.test(text)){update();return;}
    const request=c.request=new AbortController();
    const timeout=setTimeout(()=>request.abort(),18000);
    update();
    try{
      const generated=await askLocal(p,text,request.signal);
      if(p.chat!==c||c.request!==request||request.signal.aborted)return;
      c.generated=generated;
      c.history=[...(c.history||[]),[text,generated]].slice(-2);
    }catch{
      if(c.request===request)c.offline=true;
    }finally{
      clearTimeout(timeout);
      if(p.chat===c&&c.request===request){c.request=null;c.serial++;update();}
    }
  }
  function deal(id){
    if(p.chat!==c)return;
    const result=trade(p,id);
    answer(p,result);
    if(result==='meal')sitDown(p,id);
    update();
  }
  const shop=who===market||who===cafe||who===nightMarket;
  return <section className="dialogue panel" role="dialog" aria-label={'Trò chuyện với '+who.name}>
    <div className="strip">
      <b>{who.name} <em>· {who.title}</em></b>
      <div className="mic"><SoundButton dialog/>
        {voiced&&voice&&<button onClick={()=>{c.silent=false;c.serial++;update();}} aria-label="Nghe lại"><Volume2 size={16}/></button>}
        <button onClick={close} aria-label="Tạm biệt"><X size={18}/></button>
      </div>
    </div>
    <p aria-live="polite">{c.intent==='identity'&&c.line===who.role&&<strong>{who.name} · </strong>}{c.request?'Đang nghĩ…':lineFor(c)}{c.silent&&<em> · Chưa phát được tiếng</em>}{(c.generated||c.offline)&&<em> · {c.generated?'AI trên máy':'Thoại dự phòng'}</em>}</p>
    {shop&&<div className="deal">
      <Bag p={p}/>
      {who===nightMarket?<><button onClick={()=>deal('sell')}>Bán cá +15</button><button onClick={()=>deal('squid')}>Mực nướng −8</button></>:who===market?<>{p.haul.waiting&&<button className="main" onClick={()=>deal('deliver')}>Giao mẻ cá +24</button>}<button onClick={()=>deal('sell')}>Bán cá +12</button><button onClick={()=>deal('buy')}>Mua tôm −6</button></>:
        <><button onClick={()=>deal('porridge')}>Cháo cá −8</button><button disabled={!p.book.shrimp} onClick={()=>deal('grill')}>Nướng 1 tôm</button></>}
    </div>}
    <div className="prompts">
      {[who===nightMarket?'Chợ đêm có gì?':who===market?'Câu cá thế nào?':who===cafe?'Quán có gì?':'Kể chuyện làng chài','Triều lên hay xuống?','Làm gì tiếp?'].map(q=><button key={q} onClick={()=>ask(q)}>{q}</button>)}
    </div>
    <form onSubmit={e=>{e.preventDefault();ask(question,true);}}>
      <input aria-label="Hỏi bằng tiếng Việt" maxLength={180} placeholder={canGenerate?'Hỏi AI · Kể em nghe chuyện chợ cá…':'Hỏi về đảo, món ăn, đường đi…'} value={question}
        onChange={e=>setQuestion(e.target.value)} autoComplete="off"/>
      <button aria-label="Gửi câu hỏi" className="main" disabled={!question.trim()}><Send size={17}/></button>
    </form>
  </section>;
}
const nightGoal={...tour[0],id:'night',name:'Chợ đêm · 18–23 giờ',to:nightMarket.spot};
export function targetOf(p){
  if(p.haul.waiting)return {...tour[2],name:'Giao mẻ cá cho chị Mận'};
  if(p.tracking==='night')return nightGoal;
  if(p.tracking==='sea')return {...tour[1],id:'sea',name:'Ra khơi cùng ngư dân'};
  return tour.find(t=>p.tracking===t.id)||nextStop(p);
}
function direction(p,o){
  const a=turn(p.yaw,bearing(p,o));
  return Math.abs(a)<.28?'↑':Math.abs(a)>2.66?'↓':a>0?'←':'→';
}
export function Tracker({p,show}){
  const goal=targetOf(p);
  const point=goal&&(p.mode==='bike'?goal.site.stop:p.mode==='foot'?footGuide(p,goal):goal.to);
  return <button className="panel log-toggle" onClick={show} aria-label="Sổ hành trình">
    <BookOpen size={17}/><b>{p.book.stamps.length}/6</b>
    <span>{point?.instruction||(goal?(point.label||goal.name)+(p.mode==='bike'?'':' · '+Math.round(dist(p,point))+' m '+direction(p,point)):'Đã khám phá đảo')}</span>
  </button>;
}
export function Journal({p,close}){
  const current=targetOf(p);
  function follow(task){
    // Có thể chỉ đường về một quầy đã ghé, kể cả sau khi nhận thưởng.
    p.tracking=task.id;
    if(p.mode==='bike')navigate(p,task.site);
    else if(p.mode==='foot'){
      p.target=task.site;
      p.yaw=bearing(p,footGuide(p,task));
    }else if(p.mode==='boat'){p.mark=null;p.target=task.site;}
    close();
  }
  return <div className="panel isle-map journal" role="dialog" aria-label="Nhật ký khám phá">
    <div className="strip"><strong>Sổ hành trình · {p.book.stamps.length}/6</strong><button onClick={close} aria-label="Đóng sổ"><X size={18}/></button></div>
    <Bag p={p}/>
    <p>{p.book.stamps.length<tour.length?'Chọn một việc để theo dõi. Đi xe máy để dẫn đường đến điểm dừng gần nhất.':'Đã nhận 30 vỏ sò thưởng cho hành trình trọn đảo!'}</p>
    {tour.map((task,i)=>{
      const done=p.book.stamps.includes(task.id);
      return <button key={task.id} aria-pressed={current===task} className="entry" onClick={()=>follow(task)}>
        {done?<Check size={16}/>:<b>{i+1}</b>} <span>{task.name}</span>
        <em>{Math.round(dist(p,task.to))} m</em><ChevronRight size={16}/>
      </button>;
    })}
    <button className="entry" aria-pressed={current?.id==='sea'||p.haul.waiting} onClick={()=>follow(p.haul.waiting?tour[2]:{...tour[1],id:'sea'})}>
      ⚓ <span>{p.haul.waiting?'Giao mẻ cá cho chị Mận':'Nghề ngư dân · Ra khơi'}</span>
      <em>{p.haul.done} chuyến · +24 sò</em><ChevronRight size={16}/>
    </button>
    <button className="entry" aria-pressed={current===nightGoal} onClick={()=>follow(nightGoal)}>
      ☾ <span>{nightGoal.name}</span><em>{nightOpen(p)?'Đang mở':'T để tua giờ'}</em><ChevronRight size={16}/>
    </button>
    <p>{p.noSave?'Không ghi được vào bộ nhớ trình duyệt. Tiến độ chỉ giữ trong phiên này.':'Tiến độ lưu trên trình duyệt. Đủ 6 dấu nhận 30 vỏ sò. Vỏ sò dùng riêng tại chợ và quán.'}</p>
  </div>;
}
export function FishingControls({p,action}){
  const c=p.cast;
  const early=c.phase==='wait',bite=c.phase==='bite';
  return <div className="panel reeling" aria-live="polite">
    <strong>{early?'Đợi phao chìm…':bite?'Cá cắn câu!':'Cuốn dây · '+c.pulls+'/3'}</strong>
    {!early&&<progress value={Math.max(0,c.limit-c.age)} max={bite?1.85:5}/>}
    <div>
      <button onClick={()=>action('Escape')}>Thu cần</button>
      <button disabled={early||c.age-c.last<.31} className="main" onClick={()=>action('KeyK')}>{early||bite?'Giật cần · K':'Cuốn dây · K'}</button>
    </div>
  </div>;
}
