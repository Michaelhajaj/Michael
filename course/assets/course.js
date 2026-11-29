(function(){
'use strict';
var KEY='bonim-claude-done', root=document.documentElement;
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}}
function theme(){try{return localStorage.getItem('bonim-theme')}catch(e){return null}}
if(theme())root.setAttribute('data-theme',theme());
var tb=document.getElementById('theme');
if(tb)tb.addEventListener('click',function(){
  var dark=root.getAttribute('data-theme')==='dark'||(!root.getAttribute('data-theme')&&matchMedia('(prefers-color-scheme:dark)').matches);
  var n=dark?'light':'dark';root.setAttribute('data-theme',n);try{localStorage.setItem('bonim-theme',n)}catch(e){}
});

function paintProgress(){
  var d=load(),T=window.TOTAL||30,pb=document.getElementById('pbar');
  if(pb)pb.style.width=Math.round(d.length/T*100)+'%';
  var pt=document.getElementById('ptext');if(pt)pt.textContent=d.length+' מתוך '+T+' הושלמו';
  document.querySelectorAll('.card').forEach(function(c){c.classList.toggle('done',d.indexOf(+c.dataset.n)>-1)});
  var sb=document.getElementById('startbtn');
  if(sb&&d.length){var next=1;for(var i=1;i<=T;i++){if(d.indexOf(i)<0){next=i;break}}
    sb.textContent=d.length>=T?'סיימתם! חזרה לשיעור 1':'ממשיכים בשיעור '+next;
    sb.href='lessons/'+(next<10?'0':'')+next+'.html';}
}
paintProgress();
var rs=document.getElementById('reset');
if(rs)rs.addEventListener('click',function(){if(confirm('לאפס את ההתקדמות?')){save([]);paintProgress()}});

// completion
var done=document.getElementById('done'),lesson=document.querySelector('.lesson');
if(done&&lesson){
  var n=+lesson.dataset.n;
  function paintDone(){var is=load().indexOf(n)>-1;done.classList.toggle('is-done',is);done.textContent=is?'✔ השיעור הושלם (לחצו לביטול)':'סימון השיעור כהושלם ✔'}
  done.addEventListener('click',function(){var d=load(),i=d.indexOf(n);if(i>-1)d.splice(i,1);else d.push(n);save(d);paintDone();paintProgress()});
  paintDone();
}

// copy buttons
document.querySelectorAll('.copy').forEach(function(b){
  b.addEventListener('click',function(){
    var t=b.parentNode.querySelector('code').textContent;
    function ok(){b.textContent='הועתק ✔';setTimeout(function(){b.textContent='העתק'},1500)}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,function(){})}
    else{var ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');ok()}catch(e){}ta.remove()}
  });
});

// quiz
document.querySelectorAll('.q').forEach(function(q){
  var c=+q.dataset.correct,opts=q.querySelectorAll('.opt'),why=q.querySelector('.why');
  opts.forEach(function(o){o.addEventListener('click',function(){
    if(q.dataset.answered)return;
    var i=+o.dataset.i;
    if(i===c){o.classList.add('right');q.dataset.answered='1'}
    else{o.classList.add('wrong')}
    if(i===c||true){why.hidden=false;opts[c].classList.add('right')}
    q.dataset.answered='1';
  })});
});

// video-style player
var synth=window.speechSynthesis;
function hebVoice(){if(!synth)return null;var v=synth.getVoices();for(var i=0;i<v.length;i++){if(/^he/i.test(v[i].lang))return v[i]}return null}
document.querySelectorAll('.player').forEach(function(p){
  var data=JSON.parse(p.dataset.demo),steps=data.steps;
  var term=p.querySelector('.term'),cap=p.querySelector('.caption'),dots=p.querySelector('.dots');
  var bPlay=p.querySelector('.b-play'),bPrev=p.querySelector('.b-prev'),bNext=p.querySelector('.b-next'),bRe=p.querySelector('.b-restart');
  var sel=p.querySelector('.b-speed'),voice=p.querySelector('.b-voice');
  var cur=-1,playing=false,token=0,timer=null;
  if(!synth){voice.parentNode.style.display='none'}
  steps.forEach(function(s,i){var d=document.createElement('b');d.title='צעד '+(i+1);d.addEventListener('click',function(){stop();jump(i)});dots.appendChild(d)});
  function speed(){return parseFloat(sel.value)}
  function paintDots(){[].forEach.call(dots.children,function(d,i){d.className=i<cur?'on':(i===cur?'cur':'')})}
  function line(s){var d=document.createElement('div');d.className='ln '+s[0];d.setAttribute('dir','auto');return d}
  function clearTerm(){term.innerHTML=''}
  function jump(i){ // instant render up to i
    clearTerm();for(var k=0;k<=i;k++){var d=line(steps[k]);d.textContent=steps[k][1];d.style.animation='none';term.appendChild(d)}
    cur=i;cap.textContent=steps[i][2];paintDots();term.scrollTop=term.scrollHeight;
  }
  function stop(){playing=false;token++;clearTimeout(timer);if(synth)synth.cancel();bPlay.textContent=(cur>=steps.length-1&&cur>=0)?'↺ שוב':'▶ נגן'}
  function type(el,text,tk,cb){
    var i=0,cursor=document.createElement('span');cursor.className='cur';el.appendChild(cursor);
    (function tick(){
      if(tk!==token)return;
      if(i>=text.length){cursor.remove();cb();return}
      var chunk=Math.max(1,Math.round(1/speed()));
      el.insertBefore(document.createTextNode(text.substr(i,chunk)),cursor);i+=chunk;term.scrollTop=term.scrollHeight;
      timer=setTimeout(tick,22*speed());
    })();
  }
  function playStep(i){
    if(i>=steps.length){stop();return}
    var tk=token,s=steps[i];if(i===0)clearTerm();cur=i;paintDots();cap.textContent=s[2];
    var d=line(s);term.appendChild(d);term.scrollTop=term.scrollHeight;
    function afterTyped(){
      if(tk!==token)return;
      var wait=Math.max(1800,s[2].length*55)*speed(),finished=false;
      function next(){if(finished||tk!==token)return;finished=true;playStep(i+1)}
      if(voice.checked&&synth){
        var u=new SpeechSynthesisUtterance(s[2]);u.lang='he-IL';var hv=hebVoice();if(hv)u.voice=hv;u.rate=1/Math.max(.7,speed()>1?1.15:1);
        u.onend=function(){timer=setTimeout(next,500)};u.onerror=function(){timer=setTimeout(next,wait)};
        synth.cancel();synth.speak(u);
        timer=setTimeout(next,wait+9000); // רשת ביטחון
      }else{timer=setTimeout(next,wait)}
    }
    if(s[0]==='cmd'||s[0]==='user'){type(d,s[1],tk,afterTyped)}
    else{d.textContent=s[1];timer=setTimeout(afterTyped,350*speed())}
  }
  function play(){
    if(cur>=steps.length-1){clearTerm();cur=-1}
    playing=true;token++;bPlay.textContent='⏸ השהה';playStep(cur+1);
  }
  bPlay.addEventListener('click',function(){playing?stop():play()});
  bNext.addEventListener('click',function(){stop();jump(Math.min(steps.length-1,cur+1))});
  bPrev.addEventListener('click',function(){stop();jump(Math.max(0,cur-1))});
  bRe.addEventListener('click',function(){stop();clearTerm();cur=-1;cap.innerHTML='&nbsp;';paintDots();play()});
  voice.addEventListener('change',function(){
    if(voice.checked&&synth&&!hebVoice()&&synth.getVoices().length){cap.textContent='ℹ️ לא נמצא קול עברי במכשיר שלכם. אפשר להתקין חבילת שפה עברית בהגדרות המערכת. הכתוביות ממשיכות כרגיל.'}
  });
  window.addEventListener('pagehide',function(){stop()});
});
})();
