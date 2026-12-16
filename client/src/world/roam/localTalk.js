import {answers,replyTo} from './conversation.js';
import {nextStop} from './islandLife.js';

export const canGenerate=typeof location!=='undefined'&&
  ['localhost','127.0.0.1'].includes(location.hostname)&&['3000','4173'].includes(location.port);

export function promptFor(p,question){
  const {who,history=[]}=p.chat;
  const {shells,fish,shrimp}=p.book;
  const state=`Bây giờ là ${Math.floor(p.clock.hour)} giờ, triều đang ${p.clock.rising?'lên':'xuống'}. Khách có ${shells} vỏ sò, ${fish} cá và ${shrimp} tôm. Việc tiếp theo: ${nextStop(p)?.name||'đã hoàn thành sổ'}.`;
  return {role:who.role,name:who.name,question,state,previous:history.slice(-2)};
}
export async function askLocal(p,question,signal,send=fetch){
  const body=promptFor(p,question);
  const resp=await send('http://127.0.0.1:18472/reply',{
    method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',signal,
    body:JSON.stringify(body)
  });
  if(!resp.ok)throw Error('offline');
  const {text}=await resp.json();
  if(typeof text!=='string'||!text.trim()||text.length>280)throw Error('empty');
  return text.trim();
}
export function answerFor(p,text){
  if(/chợ đêm|cho dem|mực nướng|muc nuong/i.test(text)||
      p.chat.who.role==='night'&&/giá|bán|mua|món|mở cửa/i.test(text))
    return {line:'night',intent:'night'};
  const result=replyTo(text,p.chat.intent,p,nextStop(p));
  if(/(ra khơi|tàu cá|kéo lưới|nghề ngư|thả lưới|ra khoi|tau ca|keo luoi|tha luoi)/i.test(text))
    return {line:'offshore',intent:'offshore'};
  return result;
}
export const precise=new Set(['night','trade','tide','quest','identity','offshore','door','tower','fish','market','food','boat','beach']);
export const offshoreLine='Đến điểm câu ở Bến Hèn rồi chọn “Lái tàu cá” rồi đi tới phao vàng. Trên tàu, thả lưới, kéo theo nhịp phao xanh và thả cá nhỏ. Mang mẻ cá về chợ gặp chị Mận nhé.';
export const extraLines={
  delivered:'Cá đã được ướp đá, còn cá nhỏ thì được trả về biển. Đây là 24 vỏ sò tiền công của bạn!',
  offshore:offshoreLine,
  night:'Chợ đêm Bến Hèn mở từ sáu giờ tối đến mười một giờ đêm. Chị Ngọc mua cá giá mười lăm vỏ sò một con. Mực nướng tám vỏ sò một phần nhé!',
  nightSale:'Cá tươi quá! Gửi bạn mười lăm vỏ sò, mai lại mang cá đến nhé.',
  nightMeal:'Mực vừa nướng xong đây! Bạn ăn lúc còn nóng, chấm với muối ớt nhé.',
  closed:'Chợ đóng cửa rồi. Hẹn gặp lại lúc sáu giờ tối nhé!'
};
export const lineFor=c=>c.generated||extraLines[c.line]||answers[c.line];
