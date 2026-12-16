import React,{useEffect,useState} from 'react';
import {BookOpen,Check,ChevronRight,Send,Volume2,X} from 'lucide-react';
import {islandVoice,SoundButton} from '../vangia/PortAudio';
import {answers,replyTo} from './conversation';
import {market,cafe,footGuide,nearbySpeaker,stamp,tour,nextStop,trade} from './islandLife';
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
  c.line=line;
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
  useEffect(()=>{
    if(!voice)return;
    voice.speak({scope:'island',id:c.id});
    return ()=>voice.stop();
  },[voice,c.id,c.serial]);
  function ask(text){
    if(!text.trim())return;
    const {intent,line}=replyTo(text,c.intent,p,nextStop(p));
    c.intent=intent;
    answer(p,line);setQuestion('');update();
  }
  function deal(id){
    answer(p,trade(p,id));update();
  }
  const shop=who===market||who===cafe;
  return <section className="dialogue panel" role="dialog" aria-label={'Trò chuyện với '+who.name}>
    <div className="strip">
      <b>{who.name} <em>· {who.title}</em></b>
      <div className="mic"><SoundButton dialog/>
        {voice&&<button onClick={()=>{c.serial++;update();}} aria-label="Nghe lại"><Volume2 size={16}/></button>}
        <button onClick={close} aria-label="Tạm biệt"><X size={18}/></button>
      </div>
    </div>
    <p aria-live="polite">{c.intent==='identity'&&c.line===who.role&&<strong>{who.name} · </strong>}{answers[c.line]}</p>
    {shop&&<div className="deal">
      <Bag p={p}/>
      {who===market?<><button onClick={()=>deal('sell')}>Bán cá +12</button><button onClick={()=>deal('buy')}>Mua tôm −6</button></>:
        <><button onClick={()=>deal('porridge')}>Cháo cá −8</button><button disabled={!p.book.shrimp} onClick={()=>deal('grill')}>Nướng 1 tôm</button></>}
    </div>}
    <div className="prompts">
      {[who===market?'Câu cá thế nào?':who===cafe?'Quán có gì?':'Kể chuyện làng chài','Triều lên hay xuống?','Làm gì tiếp?'].map(q=><button key={q} onClick={()=>ask(q)}>{q}</button>)}
    </div>
    <form onSubmit={e=>{e.preventDefault();ask(question);}}>
      <input aria-label="Hỏi bằng tiếng Việt" maxLength={180} placeholder="Hỏi về đảo, món ăn, đường đi…" value={question}
        onChange={e=>setQuestion(e.target.value)} autoComplete="off"/>
      <button aria-label="Gửi câu hỏi" className="main" disabled={!question.trim()}><Send size={17}/></button>
    </form>
  </section>;
}
export function targetOf(p){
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
    <span>{goal?(point.label||goal.name)+' · '+Math.round(dist(p,point))+' m '+direction(p,point):'Đã khám phá đảo'}</span>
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
