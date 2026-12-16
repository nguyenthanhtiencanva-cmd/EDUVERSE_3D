export const FARE = 20;
export const INITIAL_TRIP = { phase:'counter', coins:60, serial:0 };
export const PARK = [21.2, .035, 10.9];
export const STOPS = {
  counter: {
    position:[4,.084,39.45], yaw:0, label:'Đến quầy vé', action:'Mua vé tàu',
    speaker:'Lan · Quầy vé', voice:'NF',
    description:'Tàu Vĩnh Thực số tám chạy một vòng ngắm vịnh rồi trở về bến này. Anh chị lấy một vé nhé?',
  },
  dock: {
    position:[18,-2.5,-33.65], yaw:Math.PI, label:'Ra bến tàu', action:'Soát vé và lên tàu',
    speaker:'Hải · Thuyền trưởng', voice:'NM1',
    description:'Mời anh chị lên tàu. Nhớ mặc áo phao và ngồi yên khi tàu chạy nhé!',
  },
  garage: {
    position:[PARK[0]-3,.04,PARK[2]-1], yaw:1.22, label:'Đến xe điện', action:'Lái xe điện',
    speaker:'Mai · Hướng dẫn viên', voice:'SF',
    description:'Mình đi xe điện ngắm biển nhé! Qua bãi Đầu Đông là đường lên hải đăng.',
  },
};
export function tripItem(id) {
  return {...STOPS[id], id, kind:'trip', scope:'vangia'};
}
export function distanceToStop([x,,z], phase) {
  const [px,,pz]=STOPS[phase].position;
  return Math.hypot(px-x,pz-z);
}
export function atStop(position,phase) {
  const [x,y,z]=position;
  const [px,py,pz]=STOPS[phase].position;
  if(Math.abs(y-py-1.4)>1.3)return false;
  if(phase==='counter')return Math.abs(x-px)<3 && z>37 && z<42;
  if(phase==='dock')return Math.abs(x-px)<3.25 && Math.abs(z-pz)<2.45;
  return Math.hypot(x-PARK[0],z-PARK[2])<4.3;
}
export function tripSpawn(phase) {
  const {position,yaw}=STOPS[phase];
  const [x,y,z]=position;
  return {playerPosition:[x,y+1.4,z], vanGiaYaw:yaw,
    playerTeleport:{position:[...position],yaw,pitch:.07,level:'ground',nonce:Date.now()},
    viewPerspective:'third', cameraMode:'fps'};
}
// Mọi thao tác kiểm tra trạng thái hiện tại để chặn bấm đúp hoặc dùng lại vé.
export function tripStep(s,event) {
  if(s.worldScope!=='vangia' || s.cameraMode!=='fps' || s.vanGiaListOpen)return {};
  const {trip,playerPosition,activeInteraction:item}=s;
  const {phase,coins,serial}=trip;
  if(event==='return' && ['sailing','driving'].includes(phase)){
    return {trip:{...trip,phase:'garage'}, ...tripSpawn(phase==='sailing'?'dock':'garage'), activeInteraction:null};
  }
  if(!STOPS[phase] || s.playerTeleport)return {};
  if(event==='visit' && !item){
    if(!atStop(playerPosition,phase))return tripSpawn(phase);
    return {activeInteraction:tripItem(phase),joystickInput:{moveX:0,moveY:0,isJumping:false,isRunning:false}};
  }
  if(event==='repeat' && !item && phase==='garage' && coins>=FARE){
    return {trip:{...trip,phase:'counter'},...tripSpawn('counter')};
  }
  if(event!=='confirm' || item?.kind!=='trip' || item.id!==phase || !atStop(playerPosition,phase))return {};
  if(phase==='counter'){
    if(coins<FARE)return {};
    return {trip:{phase:'dock',coins:coins-FARE,serial:serial+1},activeInteraction:null};
  }
  return {trip:{...trip,phase:phase==='dock'?'sailing':'driving'},activeInteraction:null};
}
