// DukaanDost site: mobile menu, scroll reveal, 3D tilt, live counters
(function(){
  var btn=document.querySelector('.menu-btn'),nav=document.querySelector('nav.links');
  if(btn&&nav){btn.addEventListener('click',function(){nav.classList.toggle('open');});}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12});
  document.querySelectorAll('.reveal').forEach(function(el){io.observe(el);});
  // counters
  document.querySelectorAll('[data-count]').forEach(function(el){
    var target=parseFloat(el.getAttribute('data-count')),prefix=el.getAttribute('data-prefix')||'',suffix=el.getAttribute('data-suffix')||'';
    var cio=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;cio.disconnect();
      var t0=null;function tick(t){if(!t0)t0=t;var p=Math.min((t-t0)/1400,1);var v=Math.round(target*(1-Math.pow(1-p,3)));
      el.textContent=prefix+v.toLocaleString('en-IN')+suffix;if(p<1)requestAnimationFrame(tick);}requestAnimationFrame(tick);});},{threshold:.4});
    cio.observe(el);
  });
  // pointer tilt on hero mockup
  var stage=document.querySelector('.stage'),mock=document.querySelector('.mock');
  if(stage&&mock&&window.matchMedia('(pointer:fine)').matches){
    stage.addEventListener('pointermove',function(ev){
      var r=stage.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width-.5,y=(ev.clientY-r.top)/r.height-.5;
      mock.style.transform='rotateY('+(x*16-4)+'deg) rotateX('+(-y*12+2)+'deg) translateY(-4px)';
    });
    stage.addEventListener('pointerleave',function(){mock.style.transform='';});
  }
  var y=document.getElementById('year');if(y)y.textContent=new Date().getFullYear();
})();
