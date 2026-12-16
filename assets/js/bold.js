<!--
SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)

SPDX-License-Identifier: GPL-3.0-or-later
-->

/* shared behaviour: mobile menu, scroll reveal (+ home-page video/terminal when present) */
(function(){
  var b=document.getElementById('burger'),l=document.getElementById('links');
  if(b&&l){b.addEventListener('click',function(){var o=l.classList.toggle('open');b.setAttribute('aria-expanded',o)});
  l.addEventListener('click',function(e){if(e.target.tagName==='A')l.classList.remove('open')});}
  var els=document.querySelectorAll('[data-r]');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
    els.forEach(function(el){io.observe(el)});
  }else{els.forEach(function(el){el.classList.add('in')})}
  setTimeout(function(){els.forEach(function(el){el.classList.add('in')})},4000);
  var v=document.getElementById('vid');
  if(v){
    v.querySelector('.vidbtn').addEventListener('click',function(){
      var src=(v.getAttribute('data-video')||'').trim();
      if(!src){location.href=v.getAttribute('data-fallback');return}
      var yt=src.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)||src.match(/^([\w-]{11})$/);
      var el;
      if(yt){
        el=document.createElement('iframe');
        el.src='https://www.youtube-nocookie.com/embed/'+yt[1]+'?autoplay=1&rel=0&modestbranding=1&start=1';
        el.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';el.referrerPolicy='strict-origin-when-cross-origin';
        el.allowFullscreen=true;el.title='School Of Freelancing intro video';
      }else{
        el=document.createElement('video');
        el.src=src;el.controls=true;el.autoplay=true;el.playsInline=true;
      }
      v.classList.add('playing');
      v.innerHTML='';v.appendChild(el);
    });
  }
  var t=document.getElementById('typed');
  if(t){
    var lines=['<span class="g">$</span> ssh root@your-server','<span class="g">$</span> docker compose up -d','<span class="g">✔</span> live training: ready','<span class="g">$</span> '];
    var i=0,html='';
    (function step(){
      if(i>=lines.length){t.innerHTML=html+'<span class="cur"></span>';return}
      html+=lines[i]+(i<lines.length-1?'\n':'');
      t.innerHTML=html+'<span class="cur"></span>';i++;
      setTimeout(step,i===lines.length?900:750);
    })();
  }
})();
