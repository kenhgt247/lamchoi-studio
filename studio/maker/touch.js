// On-screen controls for phones and tablets. Each button presses the same keys the
// game already listens to (arrows and E), so the game logic stays unchanged.
(function(){
 var q=new URLSearchParams(location.search);
 if(q.has('film')||q.has('capture'))return;
 var touch=q.has('touch')||(window.matchMedia&&matchMedia('(pointer: coarse)').matches);
 if(!touch)return;
 function start(){
  var css='#lc-pad{position:fixed;z-index:4;left:14px;bottom:14px;display:grid;grid-template-columns:repeat(3,58px);grid-template-rows:repeat(3,58px);gap:6px;touch-action:none;user-select:none;-webkit-user-select:none}'+
   '#lc-pad button,#lc-act{border:0;border-radius:14px;background:rgba(23,43,36,.72);color:#ffefd2;font:700 22px system-ui;touch-action:none;-webkit-tap-highlight-color:transparent}'+
   '#lc-pad button.on,#lc-act.on{background:rgba(229,189,119,.9);color:#30271a}'+
   '#lc-act{position:fixed;z-index:4;right:18px;bottom:30px;width:84px;height:84px;border-radius:50%;font-size:26px}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var pad=document.createElement('div');pad.id='lc-pad';pad.setAttribute('aria-label','Nút di chuyển');
  var keys=[[null],['ArrowUp','▲','Đi lên'],[null],['ArrowLeft','◀','Sang trái'],[null],['ArrowRight','▶','Sang phải'],[null],['ArrowDown','▼','Đi xuống'],[null]];
  keys.forEach(function(k){
   if(!k[0]){pad.appendChild(document.createElement('span'));return}
   var b=document.createElement('button');b.type='button';b.textContent=k[1];b.setAttribute('aria-label',k[2]);b.dataset.code=k[0];hold(b,k[0],k[0]);pad.appendChild(b);
  });
  var act=document.createElement('button');act.id='lc-act';act.type='button';act.textContent='E';act.setAttribute('aria-label','Nhặt hoặc nói chuyện');hold(act,'KeyE','e');
  document.body.appendChild(pad);document.body.appendChild(act);
 }
 function send(type,code,key){window.dispatchEvent(new KeyboardEvent(type,{code:code,key:key,bubbles:true}))}
 function hold(el,code,key){
  var down=false;
  function on(e){e.preventDefault();e.stopPropagation();if(down)return;down=true;el.classList.add('on');try{el.setPointerCapture(e.pointerId)}catch(_){}send('keydown',code,key)}
  function off(e){if(e)e.stopPropagation();if(!down)return;down=false;el.classList.remove('on');send('keyup',code,key)}
  el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('lostpointercapture',off);
  el.addEventListener('contextmenu',function(e){e.preventDefault()});
  window.addEventListener('blur',function(){off()});
 }
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
