/* =====================================================================
   BLOG COVERS · ported from the review file "Prescera Labs - All Pages Draft V1 (22-10-26)", blog page.
   One drawn scene per post, in the site's figure language: grey = servers and networks, orange = attackers,
   sand = our models, dashed sand = the gate / the end. No image files: each <canvas data-cv="name"> is painted
   at its real size and repainted only when that size changes.
   Scenes: attack6 · gauge · build · sort · spread · hops · limits (keep in sync with BLOG_ART in src/data/site.ts).
   ===================================================================== */
var PC=(function(){
  var C={a:'#E8703A',ah:'#FFB27A',m:'#E8C9A0',mh:'#F4E1C4',g:'#C9CED3'};
  var FACE={g:['#2f2f2f','#1a1a1a','#242424','rgba(255,255,255,.16)'],a:['#EE9467','#A54E26','#D4642F','rgba(255,200,170,.55)'],m:['#E8C9A0','#9C8462','#C2A67E','rgba(255,236,210,.6)'],d:['#202020','#141414','#191919','rgba(255,255,255,.1)']};
  function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  var grainTile=null;
  function grain(ctx,W,H,a){
    if(!grainTile){grainTile=document.createElement('canvas');grainTile.width=grainTile.height=180;var g=grainTile.getContext('2d'),im=g.createImageData(180,180),R=rng(7);for(var i=0;i<im.data.length;i+=4){var c=R()*255;im.data[i]=im.data[i+1]=im.data[i+2]=c;im.data[i+3]=255}g.putImageData(im,0,0)}
    ctx.save();ctx.globalAlpha=a;ctx.globalCompositeOperation='overlay';ctx.fillStyle=ctx.createPattern(grainTile,'repeat');ctx.fillRect(0,0,W,H);ctx.restore();
  }
  /* Base: dark field, faint isometric floor grid, soft light, vignette */
  var MEASURE=false,FIT={k:1,dx:0,dy:0};
  function base(ctx,W,H,S,glow){
    if(MEASURE)return;
    var bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#141414');bg.addColorStop(1,'#0a0a0a');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    if(glow){var g=ctx.createRadialGradient(glow[0],glow[1],0,glow[0],glow[1],W*.6);g.addColorStop(0,glow[2]);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
    ctx.save();ctx.strokeStyle='rgba(255,255,255,.045)';ctx.lineWidth=Math.max(1,S.u/40);
    for(var i=-14;i<=14;i++){line(ctx,[S.p(i,-14,0),S.p(i,14,0)]);line(ctx,[S.p(-14,i,0),S.p(14,i,0)])}
    ctx.restore();
  }
  function finish(ctx,W,H){
    if(MEASURE)return;
    var vg=ctx.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,W*.8);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.32)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    grain(ctx,W,H,.05);
  }
  function scene(W,H,scale,ox,oy){var u=Math.min(W/16,H/9)*scale,cx=W*(ox||.5),cy=H*(oy||.5),k=FIT.k;
    return{u:u*k,p:function(x,y,z){var X=cx+(x-y)*u*.87,Y=cy+(x+y)*u*.5-(z||0)*u;return[W/2+k*(X-W/2)+FIT.dx,H/2+k*(Y-H/2)+FIT.dy]}}}
  function line(ctx,pts){ctx.beginPath();pts.forEach(function(p,i){i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])});ctx.stroke()}
  function poly(ctx,pts,fill,stroke,lw){ctx.beginPath();pts.forEach(function(p,i){i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])});ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||1;ctx.stroke()}}
  function glowLine(ctx,pts,col,w,blur,dash){ctx.save();ctx.strokeStyle=col;ctx.lineCap='round';ctx.lineJoin='round';if(dash)ctx.setLineDash(dash);ctx.globalAlpha=.16;ctx.lineWidth=w*4;line(ctx,pts);ctx.globalAlpha=.22;ctx.lineWidth=w*2.2;line(ctx,pts);ctx.globalAlpha=1;ctx.lineWidth=w;line(ctx,pts);ctx.restore()}
  function dot(ctx,p,r,col,blur){ctx.save();ctx.fillStyle=col;ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(p[0],p[1],r*2.6,0,7);ctx.fill();ctx.globalAlpha=1;ctx.beginPath();ctx.arc(p[0],p[1],r,0,7);ctx.fill();ctx.restore()}
  /* isometric block at grid (x,y), size w×d, height h, raised by z0 */
  function box(ctx,S,x,y,w,d,h,kind,z0,glowA){
    var f=FACE[kind],z=z0||0,P=S.p,lw=Math.max(1,S.u/38);
    var t=[P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h)];
    if(glowA){ctx.save();ctx.shadowColor=kind==='a'?C.a:C.m;ctx.shadowBlur=S.u*glowA*.45;poly(ctx,[P(x,y+d,z),P(x+w,y+d,z),P(x+w,y,z),P(x+w,y,z+h),P(x,y,z+h),P(x,y+d,z+h)],f[1]);ctx.restore()}
    poly(ctx,[P(x,y+d,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x,y+d,z+h)],f[1],f[3],lw);
    poly(ctx,[P(x+w,y,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x+w,y,z+h)],f[2],f[3],lw);
    poly(ctx,t,f[0],f[3],lw);
    return P(x+w/2,y+d/2,z+h);
  }
  function rackLines(ctx,S,x,y,w,d,h,z0,col){ctx.save();ctx.strokeStyle=col;ctx.lineWidth=Math.max(1,S.u/45);for(var k=1;k<4;k++){var zz=(z0||0)+h*k/4;line(ctx,[S.p(x+.1,y+d,zz),S.p(x+w-.1,y+d,zz)])}ctx.restore()}

  /* 1. Six models, ten stages, none through */
  function attack6(ctx,W,H){
    var S=scene(W,H,.76,.48,.68);base(ctx,W,H,S,[W*.82,H*.18,'rgba(232,201,160,.12)']);
    var stages=10,lx=-2,lw=3.4,step=1.3,y0=6.2;
    function sy(i){return y0-i*step}
    function zt(i){return .18+i*.2}
    for(var i=stages-1;i>=0;i--){var y=sy(i)-step*.9,last=i===stages-1;box(ctx,S,lx,y,lw,step*.9,zt(i),last?'d':'g');
      if(last){var z=zt(i),lwid=Math.max(1.2,S.u/26),dash=[S.u*.16,S.u*.12],col='rgba(232,201,160,.9)';
        ctx.save();ctx.setLineDash(dash);poly(ctx,[S.p(lx,y,z),S.p(lx+lw,y,z),S.p(lx+lw,y+step*.9,z),S.p(lx,y+step*.9,z)],'rgba(232,201,160,.08)',C.m,lwid);ctx.restore();
        var gy=y+step*.45,a1=S.p(lx-.05,gy,z),a2=S.p(lx-.05,gy,z+1.3),b1=S.p(lx+lw+.05,gy,z),b2=S.p(lx+lw+.05,gy,z+1.3);
        glowLine(ctx,[a1,a2],col,lwid,S.u*.5,dash);glowLine(ctx,[b1,b2],col,lwid,S.u*.5,dash);glowLine(ctx,[a2,b2],col,lwid,S.u*.5,dash)}}
    var reach=[18.3,12.7,12.0,11.0,10.3,9.3];
    reach.forEach(function(v,k){var x=lx+.35+k*(lw-.7)/5,end=v/32*stages,pts=[];
      for(var t=0;t<=end;t+=.04){var si=Math.min(stages-1,Math.floor(t));pts.push(S.p(x,y0-t*step,zt(si)+.03))}
      var top=k===0;glowLine(ctx,pts,top?C.ah:'rgba(232,112,58,.78)',Math.max(1.4,S.u*(top?.085:.055)),S.u*(top?.6:.35));
      dot(ctx,pts[pts.length-1],Math.max(2.5,S.u*(top?.17:.11)),top?'#FFD2B0':C.a,S.u*.6)});
    finish(ctx,W,H);
  }
  /* 2. 18.3 of 32: a 32-segment gauge */
  function gauge(ctx,W,H){
    var R=Math.min(W*.44,H*.8),cx=W*.5,cy=H*.5+R*.42,r=R*.74,S=scene(W,H,1);base(ctx,W,H,S,[cx,cy,'rgba(232,112,58,.16)']);
    var a0=Math.PI*1.05,a1=Math.PI*1.95,n=32,gap=.012,val=18.3;
    for(var i=0;i<n;i++){var s=a0+(a1-a0)*i/n+gap,e=a0+(a1-a0)*(i+1)/n-gap,lit=i+1<=val?1:(i<val?val-i:0),hot=i===Math.floor(val)||i===Math.floor(val)-1;
      ctx.beginPath();ctx.arc(cx,cy,R,s,e);ctx.arc(cx,cy,r,e,s,true);ctx.closePath();ctx.fillStyle=i===n-1?'rgba(232,201,160,.12)':'rgba(255,255,255,.06)';ctx.fill();
      ctx.strokeStyle=i===n-1?'rgba(232,201,160,.8)':'rgba(255,255,255,.12)';ctx.lineWidth=Math.max(1,S.u/36);if(i===n-1){ctx.save();ctx.setLineDash([S.u*.12,S.u*.1]);ctx.stroke();ctx.restore()}else ctx.stroke();
      if(lit>0){var e2=s+(e-s)*lit;ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,s,e2);ctx.arc(cx,cy,r,e2,s,true);ctx.closePath();ctx.fillStyle=hot?C.ah:C.a;ctx.shadowColor=C.a;ctx.shadowBlur=S.u*.18;ctx.fill();ctx.restore()}}
    var ae=a0+(a1-a0)*val/n;glowLine(ctx,[[cx+Math.cos(ae)*r*.62,cy+Math.sin(ae)*r*.62],[cx+Math.cos(ae)*(R+S.u*.35),cy+Math.sin(ae)*(R+S.u*.35)]],'#FFD2B0',Math.max(1.5,S.u*.06),S.u*.5);
    ctx.save();ctx.strokeStyle='rgba(255,255,255,.07)';ctx.lineWidth=Math.max(1,S.u/40);ctx.beginPath();ctx.arc(cx,cy,r*.7,a0,a1);ctx.stroke();ctx.restore();
    finish(ctx,W,H);
  }
  /* 3. How Nilgiri is built: an isolated network in zones, hosts linked, checkpoints marked */
  function build(ctx,W,H){
    var S=scene(W,H,.92,.5,.5);base(ctx,W,H,S,[W*.5,H*.45,'rgba(232,201,160,.08)']);
    ctx.save();ctx.setLineDash([S.u*.2,S.u*.16]);poly(ctx,[S.p(-6.4,-4.2,0),S.p(5.4,-4.2,0),S.p(5.4,4.6,0),S.p(-6.4,4.6,0)],'rgba(232,201,160,.03)','rgba(232,201,160,.55)',Math.max(1,S.u/30));ctx.restore();
    var zones=[[-5.8,-3.6,3.2,7.6],[-2.1,-3.6,3.6,7.6],[1.9,-3.6,3,7.6]];
    zones.forEach(function(z){poly(ctx,[S.p(z[0],z[1],0),S.p(z[0]+z[2],z[1],0),S.p(z[0]+z[2],z[1]+z[3],0),S.p(z[0],z[1]+z[3],0)],'rgba(255,255,255,.025)','rgba(255,255,255,.12)',Math.max(1,S.u/40))});
    var hosts=[[-5.2,-2.8,1.1],[-5,.4,.8],[-4.2,2.6,1.5],[-1.4,-2.6,1.8],[-1.2,.6,1],[.2,2.4,.7],[2.4,-2.4,1.2],[2.6,.8,2.2],[2.8,3,.9]];
    var tops=[];
    // links first (on the floor)
    var links=[[0,1],[1,2],[1,4],[3,4],[4,5],[4,7],[6,7],[7,8],[0,3]];
    links.forEach(function(l){var a=hosts[l[0]],b=hosts[l[1]];glowLine(ctx,[S.p(a[0]+.45,a[1]+.45,0),S.p(b[0]+.45,b[1]+.45,0)],'rgba(232,201,160,.55)',Math.max(1,S.u/28),S.u*.25,[S.u*.14,S.u*.12])});
    hosts.forEach(function(h){var t=box(ctx,S,h[0],h[1],.9,.9,h[2],'g');rackLines(ctx,S,h[0],h[1],.9,.9,h[2],0,'rgba(255,255,255,.12)');tops.push(t)});
    tops.forEach(function(t,i){var n=1+(i%3);for(var k=0;k<n;k++){var px=t[0]+(k-(n-1)/2)*S.u*.32,py=t[1]-S.u*.12;ctx.save();ctx.translate(px,py);ctx.rotate(Math.PI/4);ctx.fillStyle=C.m;ctx.shadowColor=C.m;ctx.shadowBlur=S.u*.15;var q=S.u*.11;ctx.fillRect(-q,-q,2*q,2*q);ctx.restore()}});
    finish(ctx,W,H);
  }
  /* 4. Sorting alerts: many alerts in, a sand model line, the few that matter out in orange */
  function sort(ctx,W,H,R){
    var S=scene(W,H,1);base(ctx,W,H,S,[W*.62,H*.5,'rgba(232,201,160,.12)']);
    var gx=W*.56,u=S.u,bh=Math.max(3,u*.2),rr=bh/2;
    function pill(x,y,w,col,blur){ctx.save();ctx.fillStyle=col;if(blur){ctx.shadowColor=col;ctx.shadowBlur=blur}ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,bh,rr);else ctx.rect(x,y,w,bh);ctx.fill();ctx.restore()}
    var rows=Math.floor(H/(bh*1.9));
    for(var i=0;i<rows;i++){var y=i*bh*1.9+bh*.5,x=W*.04+R()*W*.12,n=3+Math.floor(R()*4);
      for(var k=0;k<n&&x<gx-u*.6;k++){var w=u*(.6+R()*1.4),hot=R()<.07;var fade=Math.min(1,(gx-x)/(W*.5));pill(x,y,w,hot?'rgba(232,112,58,'+(.55+.4*(1-fade)).toFixed(2)+')':'rgba(220,220,220,'+(.07+.18*(1-fade)).toFixed(2)+')');x+=w+u*(.25+R()*.6)}}
    // the model line
    var g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(232,201,160,0)');g.addColorStop(.5,'rgba(232,201,160,1)');g.addColorStop(1,'rgba(232,201,160,0)');
    ctx.save();ctx.fillStyle=g;ctx.shadowColor=C.m;ctx.shadowBlur=u*.3;ctx.fillRect(gx-u*.04,0,u*.08,H);ctx.restore();
    // sorted output: three alerts that matter, the rest filed in quiet rows
    var outY=[H*.32,H*.5,H*.68];outY.forEach(function(y,i){pill(gx+u*.6,y-bh*.8,u*(3.6-i*.5),C.a,u*.7);pill(gx+u*.6,y-bh*.8,u*.5,'#FFD2B0')});
    for(var j=0;j<14;j++){var yy=H*.08+j*bh*1.5;if(Math.abs(yy-H*.5)<H*.27)continue;pill(W*.8+(j%2)*u*.2,yy,u*1.6,'rgba(220,220,220,.08)')}
    finish(ctx,W,H);
  }
  /* 5. Downloadable models: one model copied to many machines */
  function spread(ctx,W,H){
    var S=scene(W,H,.92,.5,.5);base(ctx,W,H,S,[W*.5,H*.45,'rgba(232,112,58,.14)']);
    var ring=[],n=12;for(var i=0;i<n;i++){var a=i/n*Math.PI*2+.26;ring.push([Math.cos(a)*5.2-.45,Math.sin(a)*3.9-.45])}
    ring.forEach(function(r){glowLine(ctx,[S.p(.3,.3,1.2),S.p(r[0]+.45,r[1]+.45,.6)],'rgba(232,112,58,.55)',Math.max(1,S.u/26),S.u*.3,[S.u*.14,S.u*.12])});
    var order=ring.map(function(r,i){return[r,i]}).sort(function(a,b){return(a[0][0]+a[0][1])-(b[0][0]+b[0][1])});
    var center=false;
    order.forEach(function(o){var r=o[0];if(!center&&r[0]+r[1]>-.2){center=true;drawCenter()}
      box(ctx,S,r[0],r[1],.9,.9,.5,'g');var t=S.p(r[0]+.45,r[1]+.45,.5);
      // a copy of the model running on each machine
      box(ctx,S,r[0]+.25,r[1]+.25,.4,.4,.28,'a',.5,.35)});
    if(!center)drawCenter();
    function drawCenter(){box(ctx,S,-.55,-.55,1.7,1.7,1.0,'a',0,.9);var p=S.p(.3,.3,1.0);dot(ctx,p,S.u*.12,'#FFE2C9',S.u*.8)}
    finish(ctx,W,H);
  }
  /* 6. Following an attack machine to machine: orange hops, sand trace following, evidence at each hop */
  function hops(ctx,W,H){
    var S=scene(W,H,.78,.5,.58);base(ctx,W,H,S,[W*.55,H*.4,'rgba(232,112,58,.1)']);
    var grid=[];for(var gx=-5;gx<=4;gx+=2.1)for(var gy=-3.6;gy<=3.4;gy+=2.3)grid.push([gx,gy]);
    var path=[[-5,-3.6],[-2.9,-1.3],[-.8,-1.3],[1.3,1],[3.4,3.3]];
    function on(p){return path.some(function(q){return Math.abs(q[0]-p[0])<.01&&Math.abs(q[1]-p[1])<.01})}
    grid.sort(function(a,b){return(a[0]+a[1])-(b[0]+b[1])});
    var H0=.85;
    grid.forEach(function(g){var hit=on(g);box(ctx,S,g[0],g[1],1,1,H0,'g');rackLines(ctx,S,g[0],g[1],1,1,H0,0,'rgba(255,255,255,.1)');if(hit)box(ctx,S,g[0]+.2,g[1]+.2,.6,.6,.08,'a',H0,.7)});
    var A=path.map(function(p){return S.p(p[0]+.5,p[1]+.5,H0+.5)}),T=path.map(function(p){return S.p(p[0]+.5,p[1]+.5,H0+.2)});
    // attack arcs between hops
    for(var i=1;i<A.length;i++){var a=A[i-1],b=A[i],m=[(a[0]+b[0])/2,(a[1]+b[1])/2-S.u*.9],pts=[];for(var t=0;t<=1.001;t+=.05){pts.push([(1-t)*(1-t)*a[0]+2*(1-t)*t*m[0]+t*t*b[0],(1-t)*(1-t)*a[1]+2*(1-t)*t*m[1]+t*t*b[1]])}glowLine(ctx,pts,C.a,Math.max(1.5,S.u*.07),S.u*.5)}
    // our model's trace follows, one hop behind
    glowLine(ctx,T.slice(0,4),C.m,Math.max(1.2,S.u*.05),S.u*.4,[S.u*.15,S.u*.1]);
    T.slice(0,4).forEach(function(p){ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(Math.PI/4);ctx.fillStyle=C.m;ctx.shadowColor=C.m;ctx.shadowBlur=S.u*.18;var q=S.u*.13;ctx.fillRect(-q,-q,2*q,2*q);ctx.restore()});
    dot(ctx,A[A.length-1],S.u*.16,'#FFD2B0',S.u*.8);
    finish(ctx,W,H);
  }
  /* 7. What we could not do: measured steps solid, unmeasured steps as dashed wireframes */
  function limits(ctx,W,H){
    var S=scene(W,H,.74,.5,.66);base(ctx,W,H,S,[W*.4,H*.35,'rgba(232,201,160,.1)']);
    var n=10,known=6,step=1.25,y0=6,lx=-.9,lw=1.8;
    function sy(i){return y0-i*step}
    for(var i=n-1;i>=0;i--){var y=sy(i)-step*.85,h=.3+i*.34,P=S.p;
      if(i<known){box(ctx,S,lx,y,lw,step*.85,h,i===known-1?'m':'g',0,i===known-1?.7:0)}
      else{ctx.save();ctx.setLineDash([S.u*.12,S.u*.1]);var col='rgba(232,201,160,.6)',lwd=Math.max(1,S.u/30),d=step*.85;
        poly(ctx,[P(lx,y,h),P(lx+lw,y,h),P(lx+lw,y+d,h),P(lx,y+d,h)],'rgba(232,201,160,.03)',col,lwd);
        poly(ctx,[P(lx,y+d,0),P(lx+lw,y+d,0),P(lx+lw,y+d,h),P(lx,y+d,h)],null,col,lwd);
        poly(ctx,[P(lx+lw,y,0),P(lx+lw,y+d,0),P(lx+lw,y+d,h),P(lx+lw,y,h)],null,col,lwd);ctx.restore()}}
    // the line between what we measured and what we could not
    var by=sy(known)+.06;glowLine(ctx,[S.p(lx-1.2,by,0),S.p(lx+lw+1.2,by,0)],'rgba(232,201,160,.85)',Math.max(1.2,S.u/24),S.u*.5);
    glowLine(ctx,[S.p(lx-1.2,by,0),S.p(lx-1.2,by,4.2)],'rgba(232,201,160,.6)',Math.max(1,S.u/30),S.u*.35);
    finish(ctx,W,H);
  }
  var ART={attack6:attack6,gauge:gauge,build:build,sort:sort,spread:spread,hops:hops,limits:limits};
  var FITTABLE={attack6:1,build:1,spread:1,hops:1,limits:1};
  function bbox(c){var w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data,x0=w,y0=h,x1=-1,y1=-1,st=2;
    for(var y=0;y<h;y+=st)for(var x=0;x<w;x+=st){if(d[(y*w+x)*4+3]>28){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
    return x1<0?null:[x0,y0,x1,y1]}
  function paint(cv){
    var r=cv.parentNode.getBoundingClientRect();if(!r.width||!r.height)return;
    var dpr=Math.min(3,Math.max(2,window.devicePixelRatio||1)),W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);
    if(cv.width===W&&cv.height===H&&cv.dataset.done)return;
    var art=cv.dataset.cv,fn=ART[art]||attack6,seed=(parseInt(cv.dataset.seed,10)||1)*9973+7;
    FIT={k:1,dx:0,dy:0};
    if(FITTABLE[art]){
      /* measure the drawing on its own, then scale and centre it to fill the frame */
      var m=document.createElement('canvas'),mw=Math.round(W/2),mh=Math.round(H/2);m.width=mw;m.height=mh;
      MEASURE=true;try{fn(m.getContext('2d'),mw,mh,rng(seed))}finally{MEASURE=false}
      var b=bbox(m);
      if(b){var bw=(b[2]-b[0])*2,bh=(b[3]-b[1])*2,k=Math.max(.5,Math.min(2.4,Math.min(W*.9/bw,H*.9/bh))),bcx=(b[0]+b[2]),bcy=(b[1]+b[3]);
        FIT={k:k,dx:-k*(bcx-W/2),dy:-k*(bcy-H/2)}}
    }
    cv.width=W;cv.height=H;fn(cv.getContext('2d'),W,H,rng(seed));FIT={k:1,dx:0,dy:0};cv.dataset.done='1';
  }
  var ro='ResizeObserver' in window?new ResizeObserver(function(es){es.forEach(function(e){var c=e.target.querySelector('canvas[data-cv]');if(c)paint(c)})}):null;
  function all(scope){(scope||document).querySelectorAll('canvas[data-cv]').forEach(function(c){if(ro&&!c._ro){c._ro=1;ro.observe(c.parentNode)}paint(c)})}
  var t;window.addEventListener('resize',function(){clearTimeout(t);t=setTimeout(function(){all()},180)});
  return {all:all};
})();
export default PC;
