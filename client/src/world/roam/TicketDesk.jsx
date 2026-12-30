import React from 'react';
import {Anchor,ArrowRight,Map,ChevronLeft,Coins,Ship,TicketCheck,Ticket,UserRound,Zap} from 'lucide-react';
import {useStore} from '../../store/useStore';
import {AVATARS} from '../../player/avatars';
import {balance,crossings,travelCredit,passedGate} from './harborTrip';
import {muiNgoc} from './harbors';

export function TicketDesk({p,from,action}){
  const avatar=useStore(s=>s.avatarId);
  const name=AVATARS.find(a=>a.id===avatar)?.name;
  const ticket=p.ticket,kind=ticket?.kind??p.selection;
  const trip=crossings[kind],coins=balance(p);
  const mainland=from===muiNgoc;
  const route=mainland?'Mũi Ngọc → Vạn Gia':'Vạn Gia → Mũi Ngọc';
  const short=trip&&trip.fare>coins&&!ticket;
  const Icon=ticket?TicketCheck:Ticket;
  return <div className="isle boarding">
    <div className="strip">
      <div className="panel origin"><Anchor size={19}/>{from.name}</div>
      {!ticket&&<a className="panel" href={'?nhanvat=trainghiem&avatar='+avatar}><UserRound size={17}/> Đổi nhân vật</a>}
    </div>
    <section className="sail-picker" aria-label="Quầy vé">
      {mainland&&!trip&&<button className="panel pier-plan" onClick={()=>action('plan')}><Map size={16}/> Mặt bằng bến</button>}
      <div className="ticket-kicker"><span><Icon size={17}/>{ticket?'Đã thanh toán':trip?'Vé một chiều':'Quầy vé'}</span>
        <span><Coins size={16}/>{coins} xu</span>
      </div>
      {!trip?<><div className="sail-heading">
        <h2>{mainland?'Ra Cảng Vạn Gia':'Về bến Mũi Ngọc'}</h2>
        <button onClick={()=>action('Escape')}>Đi dạo ở bến</button>
      </div>
      <div className="sail-options">
        {Object.entries(crossings).map(([id,v])=>{
          const ferry=id==='ferry',Vessel=ferry?Ship:Zap;
          return <button key={id} aria-label={'Đi '+v.label.toLowerCase()}
            onClick={()=>action(ferry?'Digit2':'Digit1')}>
            <Vessel size={24}/>
            <span><b>{v.label}</b>{v.fare} xu · {v.seconds} giây</span><ArrowRight size={18}/>
          </button>;
        })}
      </div>
      <p>Giá vé và thời gian mô phỏng · Xu chỉ dùng trong lượt chơi này</p></>:
      <>
        <article className="port-ticket" aria-live="polite">
          <div>
            <h2>{route}</h2>
            <div>{name} · {trip.label} · {trip.place}</div>
            <div>{trip.seconds} giây trên biển · {trip.fare} xu</div>
          </div>
          <div className="port-stub"><span>Cửa</span><b>{trip.gate}</b>
            {ticket?<><i aria-hidden="true"/>{ticket.code}</>:<span>1 khách</span>}</div>
        </article>
        <div className="ticket-actions">
          <button onClick={()=>action(ticket?'refund':'Escape')}><ChevronLeft size={16}/>{ticket?'Hoàn vé':'Đổi chuyến'}</button>
          {short?<button className="buy" onClick={()=>action('refill')}>Nhận lại {travelCredit} xu</button>:
          ticket?<button className="buy" onClick={()=>action('present')}>Ra cửa {trip.gate} <ArrowRight size={17}/></button>:
            <button className="buy" onClick={()=>action('buy')}>Mua vé · {trip.fare} xu</button>}
        </div>
        <p role="status">{ticket?'Đưa vé ở cửa '+trip.gate+' để lên '+trip.label.toLowerCase()+'.':
          short?'Thiếu '+(trip.fare-coins)+' xu. Có thể đặt lại ví mô phỏng miễn phí.':
          'Số dư sau khi mua còn '+(coins-trip.fare)+' xu · Vé mô phỏng'}</p>
      </>}
    </section>
  </div>;
}

export function PassageNotice({p}){
  const trip=p.passage;
  const {gate,label,place}=crossings[trip.kind];
  const {inside,gangway,check}=trip;
  const scanned=passedGate(p);
  const text=trip.ashore?'Đi vào bến':check!=null?(scanned?'Vé hợp lệ · Mời lên '+label.toLowerCase():'Đang soát vé '+trip.ticket.code):
    gangway?(gangway.boarding?'Bước lên cầu dẫn':'Rời tàu qua cầu dẫn'):
    inside?(inside.route.boarding?(trip.kind==='cano'?'Vào ghế A1':'Lên boong ngắm cảnh'):
      (trip.kind==='cano'?'Đứng dậy và ra cửa':'Đi xuống cầu thang')):
    trip.path.length?'Cửa '+gate+' · '+place:trip.progress<.085?'Rời '+trip.from.name:
    trip.progress>.88?'Sắp cập '+trip.to.name:null;
  return text?<div className={'port-notice'+(scanned?' checked':'')} role="status">
    {check!=null&&(scanned?<TicketCheck size={19}/>:<Ticket size={19}/>)}{text}</div>:null;
}
