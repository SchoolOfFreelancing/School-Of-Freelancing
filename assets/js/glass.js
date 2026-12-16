// SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)
//
// SPDX-License-Identifier: GPL-3.0-or-later

(function(){
  var burger=document.getElementById('burger')||document.querySelector('.nav-toggle,.burger'),links=document.getElementById('links')||document.getElementById('nav-links')||document.querySelector('.links,.nav-links');
  if(burger&&links){burger.addEventListener('click',function(){var open=links.classList.toggle('open');burger.setAttribute('aria-expanded',String(open))});links.addEventListener('click',function(e){if(e.target.closest('a')){links.classList.remove('open');burger.setAttribute('aria-expanded','false')}})}
  var els=document.querySelectorAll('[data-r]');
  if('IntersectionObserver'in window){var io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});els.forEach(function(el){io.observe(el)})}else{els.forEach(function(el){el.classList.add('in')})}
  setTimeout(function(){els.forEach(function(el){el.classList.add('in')})},4000);
  var buttons=document.querySelectorAll('.filter-btn[data-filter]');
  if(buttons.length){var cards=document.querySelectorAll('[data-category]'),count=document.getElementById('count');buttons.forEach(function(btn){btn.addEventListener('click',function(){var filter=btn.getAttribute('data-filter'),shown=0;buttons.forEach(function(b){b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn))});cards.forEach(function(card){var categories=(card.getAttribute('data-category')||'').split(/\s+/);var visible=filter==='all'||categories.indexOf(filter)!==-1;card.hidden=!visible;if(visible)shown++});if(count)count.textContent=String(shown)})})}
})();
