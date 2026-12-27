// Illustrative geometry only. All observation values come from evidence.js.
// The coordinates below are canvas layout units, not equipment dimensions.
(function () {
  'use strict';
  const ink = '#144b47', accent = '#c74820';
  const left = -.25, right = .46;
  function line(c, path, color, weight) {
    c.beginPath();
    path.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.strokeStyle = color; c.lineWidth = weight; c.stroke();
  }
  function dot(c,x,y,r,color) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function point(x,y,both) {
    const mound = (dx,spread) => Math.exp(-((dx*dx)/(spread*spread) + y*y*4.4));
    const h = 126*mound(x-right,.24) + both*97*mound(x-left,.213);
    return [326+x*227-y*74, 221-x*35+y*65-h-3*Math.cos(5*x+2*y), h];
  }
  function draw(c,both,focus) {
    c.clearRect(0,0,650,345);
    // Transparent construction grid under the surface
    const floor=(x,y)=>[326+x*227-y*74,239-x*35+y*65];
    for(let j=-10;j<=10;j+=2){
      const n=j/10;
      line(c,[floor(-1,n),floor(1,n)],'#ccdad3',.7);
      line(c,[floor(n,-1),floor(n,1)],'#ccdad3',.7);
    }
    for(const x of [-1,1]) for(const y of [-1,1])
      line(c,[floor(x,y),point(x,y,both)],'#96b2a8',1);
    // Draw back to front so each row hides the mesh behind it.
    const count = 104, depth = 54;
    let last;
    for(let j=0;j<=depth;j++) {
      const row = Array.from({length:count+1},(_,i)=>point(i*2/count-1,j*2/depth-1,both));
      if(last) {
        const strip=row.concat([...last].reverse());
        c.beginPath();
        strip.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
        c.closePath(); c.fillStyle='#e3f0e9'; c.fill();
        for(let i=0;i<count;i++) {
          let rise=(row[i+1][2]-row[i][2])*.043 + (row[i][2]-last[i][2])*.019;
          let opacity = Math.min(.9, Math.max(.015, .14+row[i][2]/345-rise));
          c.fillStyle='rgba(14,111,99,'+opacity+')';
          c.beginPath();
          for(const p of [row[i],row[i+1],last[i+1],last[i]]) c.lineTo(p[0],p[1]);
          c.closePath();c.fill();
        }
        row.forEach((p,i)=>line(c,[p,last[i]],i%4?'#266a628f':'#135d56bb',i%4?.52:.75));
      }
      line(c,row,j%5?'#195f58b5':'#104740',j%5?.77:1.08);
      row.forEach(([x,y],i)=>{if(i%2===0 && j%2===0)dot(c,x,y,.86,ink)});
      last=row;
    }
    [left,right,-.78].forEach((v,i)=>{
      const [x,y] = point(v,0,both), on=i===focus;
      const top=[52,22,129][i];
      c.setLineDash([4,4]);line(c,[[x,top+14],[x,y]],accent,1.6);c.setLineDash([]);
      dot(c,x,y,on?12:10,'rgba(240,94,30,.18)');
      dot(c,x,y,6.5,'white');dot(c,x,y,4.7,accent);
      dot(c,x,top,16,accent);dot(c,x,top,14.5,on?accent:'#fffdf7');
      c.fillStyle=on?'white':accent;c.font='bold 15px Consolas, monospace';
      c.textAlign='center';c.textBaseline='middle';c.fillText('0'+(i+1),x,top+.65);
    });
  }
  let raf, previous=1;
  window.drawSurface = function(canvas, isDouble, focus, animate=false) {
    cancelAnimationFrame(raf);
    const c=canvas.getContext('2d');
    c.setTransform(2,0,0,2,0,0);
    const to = isDouble ? 1 : 0;
    const from=previous;
    const start=performance.now();
    const duration=animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 270 : 0;
    function tick(now){
      const progress=duration?Math.min(1,(now-start)/duration):1;
      previous=from+(to-from)*progress*progress*(3-2*progress);
      draw(c,previous,focus);
      if(progress<1)raf=requestAnimationFrame(tick);
    }
    tick(start);
  };
})();
