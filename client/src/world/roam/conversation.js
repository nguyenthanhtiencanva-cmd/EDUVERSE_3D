// Bộ phân loại láng giềng gần nhất trên từ, cặp từ và bộ ba ký tự tiếng Việt.
// Các mẫu huấn luyện và câu thoại dùng tại máy, không gửi câu hỏi ra ngoài.
export const answers={
  vendor:'Chào bạn, cá mới về đấy! Bạn muốn bán cá hay mua tôm mang sang quán?',
  chef:'Mời bạn ghé Bếp Sóng. Quán có cháo cá nóng và tôm nướng.',
  home:'Chào bạn! Vào hiên ngồi chơi nhé. Bạn muốn hỏi đường hay nghe chuyện làng chài?',
  hello:'Chào bạn, mừng bạn ghé Bến Hèn! Có gì muốn hỏi thì cứ nói nhé.',
  village:'Sáng ra mình chăm mấy chậu cây, gần trưa thì nấu cơm. Chiều mát lại ra hiên ngồi hóng gió.',
  fish:'Ra mép cát cạnh chợ, chọn thả câu. Đợi phao chìm, giật cần rồi cuốn dây ba lần trước khi cá thoát.',
  trade:'Một con cá đổi được mười hai vỏ sò ở chợ. Một phần tôm tươi giá sáu vỏ sò.',
  market:'Chợ cá ở Bến Hèn, dưới mái vải xanh. Từ bãi cát nhìn vào bờ, bạn sẽ thấy hai quầy sát hàng dừa.',
  food:'Bếp Sóng ở cạnh chợ, dưới mái đỏ. Cháo cá giá tám vỏ sò. Có tôm tươi thì quán nướng giúp miễn phí.',
  hen:'Bến Hèn có chợ cá, quán ăn và chỗ thả câu. Từ đường làng, đi xuống bờ cát rồi nhìn tìm tấm biển hình cá nhé.',
  beach:'Bãi Đầu Đông nằm về phía đông của Bến Hèn. Mở bản đồ khi ngồi trên xe, chọn bãi rồi đi bộ xuống cát nhé.',
  tower:'Muốn đến hải đăng, lên xe máy và chọn Hải đăng Vĩnh Thực trên bản đồ. Đến nơi nhớ xuống xe ngắm cảnh.',
  boat:'Ca nô có ở Vạn Gia và ngoài hai bãi biển. Theo chấm xanh trên bản đồ nhỏ, đến sát mạn rồi chọn lên ca nô.',
  rising:'Triều đang lên, sóng sắp phủ thêm một dải cát đấy. Bạn nhìn đồng hồ ở góc màn hình nhé.',
  falling:'Triều đang xuống. Nhìn ra mép biển, bạn sẽ thấy dải cát ướt lộ dần ra.',
  door:'Đến gần cửa rồi chọn mở hoặc đóng. Nhớ đứng lệch khỏi ngưỡng cửa để chừa lối đi.',
  thanks:'Có gì đâu! Chúc bạn đi chơi vui, hôm nào lại ghé nhé.',
  empty:'Giỏ còn trống. Ra bãi câu một con cá rồi mang về chợ đổi vỏ sò nhé.',
  sold:'Cá tươi quá! Mình gửi bạn mười hai vỏ sò. Qua Bếp Sóng ăn một bát cháo nóng nhé.',
  shrimp:'Tôm của bạn đây. Mang sang Bếp Sóng bên cạnh nhờ nướng nhé.',
  meal:'Mời bạn dùng bữa! Ngồi nghỉ một lát rồi mình lại đi khám phá đảo nhé.',
  poor:'Chưa đủ vỏ sò rồi. Bạn có thể ra bãi câu cá và đem về chợ bán.',
  done:'Bạn đã đủ dấu trong sổ hành trình rồi. Chúc mừng bạn đã khám phá đảo Vĩnh Thực!',
  unknown:'Mình chưa hiểu ý bạn. Bạn thử hỏi về chợ cá, món ăn, thủy triều hoặc đường lên hải đăng nhé.',
};
const examples={
  identity:'bạn tên gì|chị là ai|bác tên là gì|chú tên gì|cô là ai|giới thiệu bản thân',
  hello:'xin chào|chào cô|chào chú|chào bác|chào chị|chào anh|hi|hello|bạn khỏe không',
  village:'bác làm gì hôm nay|cuộc sống người dân|kể chuyện làng chài|bác bình là ai|sinh hoạt hàng ngày|bạn làm nghề gì|nhà dân|ở đây có gì vui|bạn là ai',
  fish:'câu cá|hướng dẫn câu cá|đi câu cá ở đâu|cách bắt cá|thả câu ở đâu|làm sao câu được cá|đánh cá|làm sao đánh cá|điểm câu cá ở đâu|đánh bắt cá|giật cần|cuốn dây|phao chìm|cá cắn câu|kiếm vỏ sò',
  trade:'bán cá|tôi muốn bán cá ở đâu|cá giá bao nhiêu|bao nhiêu tiền một con cá|giá cá hôm nay|đổi cá lấy sò|mua tôm|bán tôm không|giá tôm|tôm tươi|tôm bao nhiêu|hải sản giá thế nào|chợ bán gì',
  market:'đi chợ|chợ cá ở đâu|chợ|chợ ở chỗ nào|chợ hải sản|tìm chợ|đường tới chợ|cho em hỏi đường đến chợ|chỉ đường ra chợ|quầy cá ở chỗ nào|ở đâu có chợ',
  food:'có món gì|món gì ngon|cháo giá bao nhiêu|giá cháo cá|cháo bao nhiêu tiền|ăn ở đâu|quán ăn|ăn gì ngon|đói bụng|món ngon trên đảo|cháo cá|quán có gì|thực đơn|quán ăn hải sản ở đâu|ăn gì ở đây|bếp sóng ở đâu|nướng tôm|tôm nướng|ăn trưa ở đâu|tìm chỗ ăn tối|đặc sản|giá món ăn|quán ở đâu',
  hen:'Vĩnh Thực có gì|đảo Vĩnh Thực có gì vui|bến hèn|bãi bến hèn|bến hèn có gì|du lịch bến hèn',
  beach:'bãi biển|bãi đầu đông|đi tắm biển|bơi ở đâu|đi đâu ngắm biển|bãi tắm',
  tower:'hải đăng|chỉ đường tới hải đăng|đến ngọn đèn biển|lên tháp đèn|ngọn hải đăng ở đâu|đi xe máy lên hải đăng',
  boat:'ca nô|lên tàu|cảng vạn gia|đi thuyền|bến tàu ở đâu|lái ca nô',
  tide:'thủy triều|nước lên hay xuống|mực nước biển|triều đang lên à|con nước|nước rút chưa',
  door:'mở cửa nhà|đóng cửa|làm sao vào nhà|cửa bị kẹt',
  quest:'nhiệm vụ|tôi nên làm gì tiếp|việc tiếp theo|cần đi đâu tiếp|sổ hành trình|khám phá đảo|chưa biết làm gì|giúp tôi chơi',
  thanks:'cảm ơn|cám ơn bác|tạm biệt|hẹn gặp lại|chào tạm biệt',
};
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
  .replace(/[^a-z0-9]+/g,' ').trim();
function extract(s){
  const words=s.split(' '),f=new Map();
  words.forEach((w,i)=>{
    f.set(w,1);
    if(i)f.set(words[i-1]+' '+w,1.55);
    const padded='_'+w+'_';
    for(let k=2;k<padded.length;k++)f.set('#'+padded.slice(k-2,k+1),.36);
  });
  return f;
}
const rows=Object.entries(examples).flatMap(([intent,list])=>list.split('|').map(s=>({intent,f:extract(normalize(s))})));
const df=new Map();
for(const {f} of rows)for(const k of f.keys())df.set(k,(df.get(k)||0)+1);
function vector(f){
  const v=new Map();
  let size=0;
  for(const [k,x] of f){
    // Từ chưa gặp có trọng số nhỏ để tên riêng và lời xưng hô không lấn át địa danh.
    const weight=df.has(k)?x*Math.log((rows.length+1)/(1+df.get(k))):.54*x;
    v.set(k,weight);size+=weight**2;
  }
  for(const [k,w] of v)v.set(k,w/Math.sqrt(size||1));
  return v;
}
for(const row of rows)row.v=vector(row.f);
const filler=new Set('o em minh toi gi la cho co anh chi ban bac a di duoc dang nay khong mot nao dau len thich choi the ai hom gia mua den hoi duong ra vao lam sao hay troi thi'.split(' '));
export function intentOf(text,previous){
  const s=normalize(text.slice(0,180));
  if(!s)return 'unknown';
  if(s==='cho')return 'market';
  if(s==='chao')return text.toLowerCase().includes('cháo')?'food':'hello';
  if(/^(gia sao|gia the nao|bao nhieu|bao nhieu tien|co dat khong|gia bao nhieu)$/.test(s))
    return previous==='food'?'food':'trade';
  if(/^(o dau|cho nao|duong nao|di the nao|o cho nao)$/.test(s)&&examples[previous])
    return previous==='trade'?'market':previous;
  const clean=s.replace(/^(?:chi|anh|bac|chu|co|ban)(?: man| hoa| binh)? oi /,'')
    .replace(/\b(?:vui long|giup em|cho em hoi|cho toi hoi|cho minh hoi|duoc khong|voi a|lam on)\b/g,' ')
    .replace(/ +/g,' ').trim();
  const terms=extract(clean);
  // Tránh trả lời chỉ vì khớp những từ đệm phổ biến.
  const known=[...terms.keys()].filter(k=>!k.startsWith('#')&&df.has(k)&&!k.includes(' '));
  if(!known.some(k=>!filler.has(k))&&!/\b(ban la ai|lam gi|di dau|ban khoe|di cho|o dau co cho|den cho|cho o dau|ra cho|gia ca)\b/.test(clean))return 'unknown';
  const q=vector(terms);
  const scores=rows.map(({intent,v})=>{
    let score=0;
    for(const [k,w] of v)score+=w*(q.get(k)||0);
    return {intent,score};
  }).sort((a,b)=>b.score-a.score);
  if(scores[0].score<.32)return 'unknown';
  const votes=new Map();
  for(const {intent,score} of scores.slice(0,4))votes.set(intent,(votes.get(intent)||0)+score**4);
  return [...votes].sort((a,b)=>b[1]-a[1])[0][0];
}
export function replyTo(text,previous,p,next){
  const intent=intentOf(text,previous);
  let line=intent;
  if(intent==='identity')line=p.chat?.who.role||'hello';
  if(intent==='quest')line=next?.hint||'done';
  if(intent==='tide')line=p.clock.rising?'rising':'falling';
  return {intent,line};
}
