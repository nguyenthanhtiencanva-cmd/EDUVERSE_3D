// Nhà mái ngói, nhà mái tôn và nhà có sân thượng. Gộp các phần tĩnh để vẽ hàng loạt.
export function villageHome({box,rod,quad,tri},style,open=false){
  const white='#f9f0da',wood='#653525',steel='#8b9c9c',glass='#24434a';
  const wall=['#f3dcac','#c1dbd1','#edd1b5'][style];
  const roof=['#aa442b','#316e7a','#984839'][style];
  const trim=['#37645f','#825138','#376e80'][style];
  box(0,-.65,0,7.31,1.85,6.08,'#9b9281');
  box(0,.3,0,7.55,.13,6.88,'#ded0b6');
  if(!open){
    box(0,1.94,-.31,7.02,3.18,5.03,wall);
    box(0,.544,-.31,7.06,.33,5.1,trim);
  }else{
    // Ba hàng tường chừa ô cửa sổ xuyên ra vườn.
    for(const d of [-1,1]){
      box(d*3.41,1.88,-.31,.2,3.05,4.69,wall);
      box(d*3.3,.63,-.31,.035,.53,4.69,trim);
      box(d*3.3,.922,-.31,.053,.06,4.69,wood);
      const z=d===1?2.11:-2.73;
      const from=d===1?.93:0;
      for(const sign of [-1,1]){
        const span=3.51-from,x=sign*(3.51+from)*.5;
        box(x,.815,z,span,.92,.19,wall);
        box(x,.54,z,span,.34,.216,trim);
        box(x,3.01,z,span,.82,.19,wall);
        box(sign*(1.5+from)*.5,1.94,z,1.5-from,1.34,.19,wall);
        box(sign*3.165,1.94,z,.69,1.34,.19,wall);
      }
    }
    box(0,3.05,2.11,1.86,.77,.19,wall);
    for(const side of [-1,1]){
      box(.926*side,1.52,2.11,.114,2.34,.27,wood);

    }
    box(0,2.67,2.13,1.96,.12,.26,wood);
  }
  box(0,3.42,-.31,7.17,.18,5.15,white);
  for(const side of [-1,1]){
    for(const x of [1.07,3.34]){
      const u=x*side;
      box(u,1.897,3.19,.166,3.17,.166,white);
      for(const v of [.44,3.19])box(u,v,3.19,.25,.24,.25,trim);
    }
    const x=2.16*side;
    for(const d of [-1,1]){
      const z=d>0?2.24:-2.86;
      if(!open){
        box(x,1.94,z,1.44,1.55,.09,wood);
        box(x,1.94,z+.055*d,1.32,1.406,.03,glass);
      }else{
        for(const sign of [-1,1]){
          box(x+.689*sign,1.94,z-.115*d,.067,1.55,.31,wood);
          box(x,1.94+.714*sign,z-.115*d,1.44,.105,.33,wood);
        }
      }
      for(const t of [-.34,0,.34])box(x+t,1.94,z+.09*d,.043,1.42,.044,white);
      box(x,2.27,z+.09*d,1.35,.041,.044,white);
      box(x,1.116,z+.05*d,1.62,.084,.25,white);
    }
    for(const d of [-1,1]){
      box(x+.89*d,1.94,2.248,.31,1.54,.08,trim);
      for(let k=0;k<9;k++)box(x+.89*d,1.37+k*.14,2.298,.27,.024,.02,wood);
    }
    box(x,1.01,3.19,2.25,.078,.109,trim);
    for(let j=0;j<9;j++)box((1.23+j*.23)*side,.67,3.19,.055,.68,.06,white);
    const sx=side*3.56;
    for(const z of [-1.52,.59]){
      box(sx,1.95,z,.11,1.49,1.27,trim);
      box(sx+.064*side,1.95,z,.05,1.34,1.14,glass);
      for(let k=-1;k<=1;k++)box(sx+.1*side,1.95,z+k*.29,.044,1.35,.034,white);
      box(sx,2.89,z,.65,.087,1.66,roof);
    }
    rod([3.6*side,.11,-2.94],[3.6*side,3.52,-2.94],.046,steel);
    if(!open){
    box(.43*side,1.55,2.236,.832,2.37,.08,wood);
    box(.43*side,2.039,2.288,.67,1.069,.04,glass);
    for(let j=0;j<4;j++)box(.43*side,.612+j*.194,2.288,.67,.13,.044,trim);
    box(.12*side,1.441,2.346,.046,.176,.047,'#e5ad48');
    }
    // Đôn gốm và bụi cây ở chân hiên.
    rod([x,-.17,3.74],[x,.55,3.74],.179,roof,.281,9);
    for(let k=0;k<12;k++){
      const a=k*2.4;
      tri([x,.49,3.74],[x+.29*Math.sin(a),.83+.21*Math.sin(k*4),3.74+.26*Math.cos(a)],
        [x+.16*Math.sin(a+1),.64,3.74+.16*Math.cos(a+1)],k%2?'#42652c':'#83a642');
    }
  }
  box(0,3.26,3.18,7.5,.18,.24,trim);
  for(let i=0;i<3;i++)box(0,.07-.155*i,3.63+i*.31,2.04,.172,.375,'#b9b4a8');
  // Mái hiên che mưa, máng hứng và cửa gió. Chi tiết giữ trong footprint có va chạm.
  for(const side of [-1,1]){
    const x=side*3.47;
    rod([x,.12,3.34],[x,3.44,3.34],.042,steel,.042,6);
    rod([x,3.19,3.35],[side*2.97,2.78,3.35],.038,trim);
    box(side*2.52,3.013,3.23,.45,.29,.064,white);
    for(let k=-1;k<=1;k++)box(side*2.52+.112*k,3.013,3.275,.066,.188,.028,trim);
    if(style===0){
      for(let k=-3;k<=3;k++){
        const h=.67-.109*Math.abs(k);
        box(side*3.52,3.82,k*.23,.075,h,.176,'#573529');
        box(side*3.56,3.82,k*.23,.041,h,.045,white);
      }
    }
  }
  box(0,3.32,3.69,7.92,.143,.111,steel);
  if(style===1){
    for(let i=0;i<24;i++){
      const x=i*.296-3.55,col=i%2?'#f2e3ba':'#318181';
      quad([x,3.29,3.51],[x+.296,3.29,3.51],[x+.296,2.81,4.17],[x,2.81,4.17],col);
      box(x+.148,2.737,4.163,.296,.155,.029,col);
    }
  }else{
    for(let i=-3;i<=3;i++){
      const x=i*.215;
      box(x,2.958,2.26,.16,.329,.064,trim);
      box(x,2.958,2.299,.095,.256,.023,glass);
    }
  }
  if(style!==2){
    for(const side of [-1,1]){
      const edge=side*3.66;
      quad([-3.93,3.39,edge],[3.93,3.39,edge],[3.93,4.88,0],[-3.93,4.88,0],roof);
      tri([side*3.5,3.48,-3.51],[side*3.5,3.48,3.51],[side*3.5,4.85,0],wall);
      box(0,3.392,edge,7.97,.163,.12,white);
      if(style===0)for(let i=1;i<12;i++){
        const t=i/12;
        box(0,3.42+t*1.49,edge*(1-t),7.89,.044,.072,i%2?'#94361f':'#a64025');
      }
      for(let i=0;i<40;i++){
        const x=i*.2-3.9;
        rod([x,3.41,edge],[x,4.904,0],.022,style?'#5b8996':'#d67348',.019,4);
      }
      rod([side*3.91,3.405,edge],[side*3.91,4.89,0],.073,roof);
    }
    rod([-4,4.88,0],[4,4.88,0],.109,roof,.109,8);
  }else{
    box(0,3.636,0,7.82,.256,7.35,white);
    for(const d of [-1,1]){
      box(0,3.97,3.51*d,7.57,.47,.15,trim);
      box(3.71*d,3.97,0,.16,.47,7.02,trim);
    }
    rod([2,3.79,-1.5],[2,5.26,-1.5],.69,steel,.69,16);
    for(const y of [3.9,4.26,4.73,5.12,5.26])rod([2,y,-1.5],[2,y+.068,-1.5],.717,'#d9dddc',.717,16);
    box(2,5.35,-1.5,1.29,.08,1.28,steel);
    for(let i=0;i<3;i++)box(-1.27,3.892,i*.88-1.39,2.9,.16,.83,'#233c53');
  }
}

// Chỉ nạp đồ đạc trong cụm gần. Màu tường, gỗ, men gốm được giữ theo đỉnh.
export function furnish({box,rod,quad,tri},style){
  const wood='#8d4d2e',dark='#552f21',pale='#f3dfba',sea=['#23635d','#4a6293','#21747b'][style];
  const glaze='#d7ebdc',gold='#f5ad43';
  const post=(x,y,z,r,h,col,r2=r)=>rod([x,y,z],[x,y+h,z],r,col,r2,12);
  const pot=(x,y,z,r,col)=>{
    post(x,y,z,r*.62,r,col,r);
    post(x,y+r,z,r,r*.66,col,r*.61);
    post(x,y+r*1.66,z,r*.61,r*.4,sea,r*.5);
  };
  // Sàn gạch bông và diềm chân tường, tủ bếp có chạn bát.
  box(0,.367,-.3,6.57,.009,4.58,'#d2b489');
  for(const y of [.46,3.24])box(0,y,-2.61,6.64,.09,.082,wood);
  box(0,.776,-2.27,3.08,.801,.69,dark);
  box(0,1.188,-2.27,3.16,.081,.75,'#d7ccb7');
  for(let i=-2;i<=2;i++){
    const x=i*.604;
    box(x,.78,-1.919,.573,.703,.04,wood);
    box(x,.78,-1.896,.462,.57,.019,'#a8633b');
    box(x,.99,-1.857,.16,.023,.045,gold);
  }
  for(const y of [1.76,2.19,2.61])box(0,y,-2.45,2.51,.067,.38,wood);
  for(const x of [-1.21,0,1.21])box(x,2.18,-2.45,.069,.93,.38,dark);
  for(let i=0;i<8;i++)pot((i-3.5)*.302,2.23,-2.44,.105,i%2?sea:pale);
  for(let i=0;i<5;i++)for(let k=0;k<3;k++)
    post((i-2)*.43+.12,1.8+.057*k,-2.42,.079,.082,glaze,.132);
  box(.64,1.24,-2.26,1.07,.04,.49,'#2a3432');
  for(const x of [.41,.91]){
    post(x,1.26,-2.27,.17,.181,'#687571');
    post(x,1.44,-2.27,.19,.04,glaze,.064);
    post(x,1.48,-2.27,.035,.055,dark);
  }
  // Ván giường, gối, chăn có đường thêu và đèn đầu giường.
  box(2.54,.57,-1.54,1.49,.38,2.07,wood);
  box(2.54,1,-2.56,1.5,.82,.085,dark);
  box(2.54,.829,-1.54,1.44,.16,1.98,pale);
  for(const x of [2.22,2.86])box(x,.978,-2.206,.57,.132,.39,glaze);
  box(2.54,.902,-1.174,1.49,.14,1.31,sea);
  for(const z of [-1.72,-1.65,-.68])box(2.54,.976,z,1.49,.015,.027,gold);
  box(2.97,.995,1.09,.68,1.25,1.57,dark);
  for(let i=0;i<6;i++)box(2.616,.993,.47+i*.25,.054,1.07,.216,wood);
  pot(2.92,1.63,1.38,.19,glaze);
  for(let i=0;i<7;i++){
    const x=2.92+.232*Math.sin(i*4),z=1.38+.23*Math.cos(i*4),y=2.32+.16*Math.cos(i);
    rod([2.92,1.99,1.38],[x,y,z],.009,'#476c3b');
    post(x,y,z,.034,.082,i%2?gold:'#e24737',.071);
  }
  // Trường kỷ, đệm dệt, trà và đĩa trái cây.
  for(const [x,d] of [[-2.99,2.06],[-1.09,1.29]]){
    for(const dx of [-.19,.19])for(const n of [-1,1])box(x+dx,.585,.06+n*(d/2-.084),.08,.449,.084,dark);
    box(x,.799,.06,.51,.11,d,wood);
    box(x,.908,.06,.47,.121,d-.052,sea);
  }
  for(let j=0;j<13;j++)box(-3.222,1.15,-.9+j*.16,.073,.66,.071,wood);
  box(-3.222,1.487,.06,.12,.093,2.06,dark);
  for(const x of [-2.45,-1.61])for(const z of [-.51,.63])box(x,.695,z,.084,.65,.084,dark);
  box(-2.03,1.06,.06,1.11,.088,1.41,wood);
  box(-2.03,1.111,.06,.38,.016,1.39,'#ce7834');
  for(const x of [-2.32,-1.78])for(const z of [-.13,.38])post(x,1.11,z,.041,.088,glaze,.056);
  pot(-2.03,1.12,.22,.097,glaze);
  rod([-2.03,1.21,.22],[-1.861,1.279,.226],.052,glaze,.023);
  post(-2.03,1.124,-.331,.12,.061,sea,.225);
  for(let j=0;j<6;j++)pot(-2.03+.11*Math.cos(j),1.173,-.33+.11*Math.sin(j),.061,j%2?gold:'#abc151');
  // Tranh biển ở vách bên và chao đèn đan tre.
  for(const side of [-1,1]){
    const x=side*3.26;
    box(x,2.23,-.42,.065,1.28,2.07,dark);
    box(x-side*.04,2.23,-.42,.031,1.17,1.96,'#ffbe81');
    box(x-side*.07,1.942,-.42,.036,.58,1.96,sea);
    const a=x-side*.1;
    for(let j=0;j<3;j++){
      const z=-1.28+j*.57;
      tri([a,2.12,z],[a,2.39+.19*Math.sin(j+side),z+.36],[a,2.12,z+.64],'#264748');
      box(a,1.9+.052*j,z+.23,.02,.016,.34,glaze);
    }
  }
  post(0,2.944,-.4,.018,.41,dark);
  post(0,2.659,-.4,.313,.294,'#ffcb68',.119);
  for(let k=0;k<20;k++){
    const a=k*.31416,x=Math.cos(a),z=Math.sin(a);
    rod([x*.32,2.651,z*.32-.4],[x*.13,2.964,z*.13-.4],.013,wood,.011,4);
  }
  post(0,2.619,-.4,.092,.089,'#fff4ab');
  quad([-.27,2.649,-.67],[.27,2.649,-.67],[.27,2.649,-.13],[-.27,2.649,-.13],'#fff4ab');
}
