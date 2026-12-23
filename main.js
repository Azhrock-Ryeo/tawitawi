/* =========================================================
   Concept 4 · LAYAG · Province of Tawi-Tawi
   Vanilla JS + GSAP/ScrollTrigger/SplitText (all optional).
   Content is fully visible without JS. Every motion layer is
   guarded, and prefers-reduced-motion gets a calm static page.
   ========================================================= */
(function () {
  'use strict';

  var d = document;
  var root = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = mqReduce.matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = window.gsap;
  var ST = window.ScrollTrigger;
  var hasG = !!(G && ST);
  var hasSplit = !!(hasG && window.SplitText);
  var motion = hasG && !reduced;

  if (hasG) G.registerPlugin(ST);
  if (hasSplit) G.registerPlugin(window.SplitText);

  

  function headerH() {
    var h = $('.site-header');
    return h ? h.querySelector('.govbar').offsetHeight + h.querySelector('.nav').offsetHeight : 94;
  }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }
  function fontsReady(ms) {
    var p = (d.fonts && d.fonts.load) ? Promise.all([d.fonts.load('800 100px "Inter Tight"'), d.fonts.ready]) : Promise.resolve();
    return Promise.race([p, new Promise(function (r) { setTimeout(r, ms || 2500); })]).catch(function () {});
  }

  /* -------------------------------------------------------
     1. Capitol open status (Asia/Manila)
     ------------------------------------------------------- */
  function initStatus() {
    var wraps = $$('[data-open-status-wrap]');
    var fmt;
    try { fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }); }
    catch (e) { return; }
    function tick() {
      var wd = '', h = 0, m = 0;
      fmt.formatToParts(new Date()).forEach(function (p) {
        if (p.type === 'weekday') wd = p.value;
        if (p.type === 'hour') h = parseInt(p.value, 10) % 24;
        if (p.type === 'minute') m = parseInt(p.value, 10);
      });
      var mins = h * 60 + m;
      var open = wd !== 'Sat' && wd !== 'Sun' && mins >= 480 && mins < 1020;
      wraps.forEach(function (w) {
        var t = w.querySelector('[data-open-status]');
        if (t) t.textContent = open ? 'Capitol open now · until 5:00 pm (Manila time)' : 'Capitol closed now · open Monday–Friday, 8:00 am – 5:00 pm';
        w.classList.toggle('is-open', open);
        w.classList.toggle('is-closed', !open);
      });
    }
    tick();
    setInterval(tick, 30000);
  }

  /* -------------------------------------------------------
     2. Native scroll and anchor links
     ------------------------------------------------------- */
  function initScroll() {
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href');
      if (id.length < 2 && id !== '#') return;
      var target = id === '#' || id === '#top' ? d.body : $(id);
      if (!target) return;
      e.preventDefault();
      closeDrawer();
      var off = target === d.body ? 0 : -headerH() + 1;
      window.scrollTo({ top: target === d.body ? 0 : target.getBoundingClientRect().top + window.pageYOffset + off, behavior: reduced ? 'auto' : 'smooth' });
      if (id === '#towns') {
        $('.islands').focus({ preventScroll: true });
      } else if (target !== d.body) {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
      if (history.replaceState) history.replaceState(null, '', id === '#top' ? location.pathname : id);
    });
  }
  function scrollToY(y) {
    window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }

  /* -------------------------------------------------------
     3. Header: solid state, drawer, current section
     ------------------------------------------------------- */
  var drawerBtn, drawer;
  function closeDrawer() {
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    drawerBtn.setAttribute('aria-expanded', 'false');
    root.classList.remove('drawer-open');
  }
  function initHeader() {
    var header = $('.site-header');
    drawerBtn = $('.nav__menu');
    drawer = $('#drawer');
    let solidAt = 0;
    function onScroll() { header.classList.toggle('is-solid', window.scrollY >= solidAt); }
    function measureHeader() {
      solidAt = $('#towns').getBoundingClientRect().top + window.scrollY - headerH() - 2;
      onScroll();
    }
    measureHeader();
    if (hasG) ST.addEventListener('refresh', measureHeader);
    window.addEventListener('scroll', onScroll, {passive:true});
    window.addEventListener('resize', debounce(measureHeader,100));

    drawerBtn.addEventListener('click', function () {
      var open = drawer.hidden;
      drawer.hidden = !open;
      drawerBtn.setAttribute('aria-expanded', String(open));
      root.classList.toggle('drawer-open', open);
      if (open) { var first = drawer.querySelector('a'); if (first) first.focus(); }
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer && !drawer.hidden) { closeDrawer(); drawerBtn.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 1180) closeDrawer(); });

    if ('IntersectionObserver' in window) {
      var links = $$('.nav__links a');
      var map = {};
      links.forEach(function (l) { map[l.getAttribute('href').slice(1)] = l; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && map[en.target.id]) {
            links.forEach(function (l) { l.classList.remove('is-current'); l.removeAttribute('aria-current'); });
            map[en.target.id].classList.add('is-current');
            map[en.target.id].setAttribute('aria-current', 'true');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach(function (id) { var s = d.getElementById(id); if (s) io.observe(s); });
    }
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  var clouds, voyageProgress = 1;
  function ramp(value, from, to) {
    const t = clamp((value-from)/(to-from),0,1);
    return t*t*(3-2*t);
  }
  /* -------------------------------------------------------
     HERO: clouds part on scroll, photo settles, copy lifts
     ------------------------------------------------------- */
  function initHero() {
    var hero = $('.hero');
    var canvas = $('.hero__clouds');
    var img = $('.hero__photo img');
    var copy = $('.hero__copy');
    if (!hero) return;

    if (reduced || !window.DagatClouds || !canvas) {
      if (canvas) canvas.style.display = 'none';
      return;
    }
    clouds = window.DagatClouds.create(canvas);
    if (!clouds) { canvas.style.display = 'none'; return; }
    clouds.resize();
    window.addEventListener('resize', debounce(function () { clouds.resize(); }, 150));

    // run the loop only while the hero is on screen and the tab is visible
    var heroVisible = true, skyVisible = true;
    function syncLoop() { if (skyVisible && heroVisible && !d.hidden) clouds.start(); else clouds.stop(); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; syncLoop(); }, { threshold: 0 }).observe(hero);
    }
    d.addEventListener('visibilitychange', syncLoop);
    syncLoop();

    if (finePointer) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        clouds.setPointer((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      });
    }

    if (!hasG) { clouds.setIntro(1); if (img) img.style.transform = 'none'; return; }

    // load-in: the clouds open to their resting place, then the headline rises
    var intro = { v: 0 };
    G.set(copy.children, { y: 40, opacity: 0 });
    G.to(intro, { v: 1, duration: 2.6, ease: 'power3.inOut', onUpdate: function () { clouds.setIntro(intro.v); } });
    G.to(copy.children, { y: 0, opacity: 1, duration: 1.3, ease: 'power3.out', stagger: 0.12, delay: 1.1 });

    // A single scroll position drives the camera, clouds, boat and picker.
    const chart = $('.islands');
    const caption = $('.hero__cap');
    const veil = $('.hero__veil');
    const labels = $$('.islands .sec-head, .islands h2, .guide, .archi__compass, .archi__note');
    const land = $$('.isle, .lanes');
    const port = $('.port');
    const marker = $('#towns');
    let travel, last = -1;
    root.classList.add('sailing');
    function paint() {
      const p = clamp(window.scrollY / travel, 0, 1);
      if (last === p) return;
      last = voyageProgress = p;
      const zoom = p / .71;
      const scale = 1.16 + 3.65 * Math.pow(Math.min(zoom,1), 1.8);
      // Hold the zoom on the reef below the mountain, even on a wide display.
      img.style.transform = 'translate3d(0,' + (-29 * (scale - 1.16)) + '%,0) scale(' + scale + ')';
      copy.style.opacity = 1-ramp(p,.015,.24);
      copy.style.translate = '0 ' + (-65*ramp(p,0,.28)) + 'px';
      caption.style.opacity = 1-ramp(p,0,.1);
      veil.style.opacity = 1-ramp(p,.08,.37);
      hero.style.opacity = 1-ramp(p,.39,.67);
      hero.style.visibility = p>=.67 ? 'hidden' : 'visible';
      hero.inert = p>.23;
      hero.setAttribute('aria-hidden',String(p>.23));
      chart.inert = p<.87;
      clouds.setProgress(Math.min(1,p*2.5));
      if (skyVisible !== (p<.31)) {
        skyVisible = p<.31;
        syncLoop();
      }
      const reveal = ramp(p,.755,.93);
      for (const el of land) el.style.opacity = reveal;
      for (const el of labels) {
        el.style.opacity = ramp(p,.71,.93);
        el.style.translate = '0 '+ (1-reveal)*20 +'px';
      }
      const detail = ramp(p,.79,1);
      port.style.opacity = detail;
      port.style.translate = '0 '+(1-detail)*34+'px';
    }
    function layout() {
      travel = Math.max(1,marker.offsetTop-headerH());
      last = -1;
      paint();
    }
    layout();
    window.addEventListener('scroll',paint,{passive:true});
    window.addEventListener('resize',debounce(layout,100));
    ST.addEventListener('refresh',layout);
  }
  // Sample the water surface once. Independent drift and changes in light
  // are composited by the browser without repainting the chart each frame.
  function initWater(map, boat) {
    const sea = $('.islands');
    const trail = $('.foam',map);
    const ctx = trail.getContext('2d');
    if (reduced || !ctx) return {resize(){}, follow(){}};
    const layers = $$('.swell',sea);
    function texture(layer, seed) {
      const c = layer.getContext('2d');
      if (!c) return;
      const w = layer.width = Math.min(880, Math.max(320, Math.round(sea.clientWidth*.7)));
      const h = layer.height = Math.min(980, Math.round(w*sea.clientHeight/sea.clientWidth));
      const field = new Float32Array(w*h);
      const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296);
      // Fractal height field, with longer crests than trough spacing.
      for (let step=64;step>=2;step/=2) {
        const sx=step*1.8, sy=step*.64;
        const cols=Math.ceil(w/sx)+2, rows=Math.ceil(h/sy)+2;
        const grid=Float32Array.from({length:cols*rows},random);
        const amplitude=Math.pow(step,.58);
        for (let y=0;y<h;y++) {
          const iy=Math.floor(y/sy), fy=y/sy-iy, v=fy*fy*(3-2*fy);
          for (let x=0;x<w;x++) {
            const ix=Math.floor(x/sx), fx=x/sx-ix, u=fx*fx*(3-2*fx);
            const n=iy*cols+ix;
            const a=grid[n]+(grid[n+1]-grid[n])*u;
            const b=grid[n+cols]+(grid[n+cols+1]-grid[n+cols])*u;
            field[y*w+x]+=amplitude*(a+(b-a)*v);
          }
        }
      }
      const pixels=c.createImageData(w,h);
      for(let i=w;i<field.length-w;i++) {
        const slope=(field[i+w]-field[i-w])*.6+(field[i+1]-field[i-1])*.28;
        const k=i*4;
        pixels.data[k]=slope>0?163:0;
        pixels.data[k+1]=slope>0?248:35;
        pixels.data[k+2]=slope>0?241:57;
        pixels.data[k+3]=Math.min(200,Math.abs(slope)*22+Math.max(0,slope-.85)**2*114);
      }
      c.putImageData(pixels,0,0);
    }
    function prepare() {
      texture(layers[0],17);
      if(window.requestIdleCallback) requestIdleCallback(()=>texture(layers[1],87));
      else setTimeout(()=>texture(layers[1],87),50);
    }
    if(window.requestIdleCallback) requestIdleCallback(prepare,{timeout:1200});
    else setTimeout(prepare,300);

    let raf=0, last=null, points=[], active=true, hiddenByHero=false;
    let size=1, areaW=0, areaH=0, until=0;
    const pad=52;
    function stop() {
      cancelAnimationFrame(raf);
      raf=0; last=null; points=[]; until=0;
      ctx.clearRect(-pad,-pad,areaW,areaH);
    }
    function resize() {
      stop();
      areaW=map.clientWidth+pad*2; areaH=map.clientHeight+pad*2;
      const ratio=Math.min(1.5,window.devicePixelRatio||1);
      trail.width=Math.round(areaW*ratio);
      trail.height=Math.round(areaH*ratio);
      ctx.setTransform(ratio,0,0,ratio,pad*ratio,pad*ratio);
      size=boat.offsetWidth/60;
    }
    function visibility() {
      const paused=!active || d.hidden || hiddenByHero;
      sea.classList.toggle('water-paused',paused);
      if(paused) stop();
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries=>{active=entries[0].isIntersecting;visibility();},{rootMargin:'-'+(headerH()+2)+'px 0px 0px 0px'}).observe(sea);
    }
    d.addEventListener('visibilitychange',visibility);

    // Store closely spaced samples in map coordinates so old foam stays
    // in the water when the boat turns or a new destination interrupts it.
    function frame(now) {
      raf=0;
      if(now<=until) {
        const pos=new DOMMatrixReadOnly(getComputedStyle(boat).transform);
        const x=pos.m41, y=pos.m42+size*4, scale=size*pos.a;
        if (!last) last={x,y};
        const dx=x-last.x,dy=y-last.y, length=Math.hypot(dx,dy);
        if(length>Math.max(110,areaW*.22)) last={x,y};
        else if(length>=1.8) {
          const count=Math.ceil(length/2.8);
          for(let i=1;i<=count;i++) {
            points.push({x:last.x+dx*i/count,y:last.y+dy*i/count,nx:-dy/length,ny:dx/length,
              at:now,scale,spread:.87+Math.random()*.26,jitter:Math.random()-.5});
          }
          last={x,y};
        }
      }
      ctx.clearRect(-pad,-pad,areaW,areaH);
      while(points.length && now-points[0].at>1150) points.shift();
      for(const q of points) {
        const age=(now-q.at)/1150, light=(1-age)**1.7;
        const r=q.scale*(3+age*28)*q.spread;
        ctx.fillStyle='#82f6e7';
        ctx.globalAlpha=.075*light;
        ctx.beginPath();ctx.arc(q.x,q.y,r*.9,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#eafffa';
        for (const side of [-1,1]) {
          const offset=side*r+q.jitter*(2+age*7);
          const px=q.x+q.nx*offset, py=q.y+q.ny*offset;
          ctx.globalAlpha=light*(.7+q.jitter*.42);
          ctx.beginPath();ctx.arc(px,py,(1.2+q.jitter)*q.scale+age*.85,0,Math.PI*2);ctx.fill();
        }
        ctx.globalAlpha=light*.47;
        ctx.beginPath();ctx.arc(q.x+q.nx*r*q.jitter,q.y+q.ny*r*q.jitter,1.25*q.scale,0,Math.PI*2);ctx.fill();
      }
      if(now<until || points.length) raf=requestAnimationFrame(frame);
      else last=null;
    }
    function follow(duration=65) {
      const covered=voyageProgress<.48;
      if(covered!==hiddenByHero){hiddenByHero=covered;visibility();}
      if(covered || !active || d.hidden) return;
      until=performance.now()+duration;
      if(!raf) raf=requestAnimationFrame(frame);
    }
    return {resize,follow};
  }

  // Oblique view of the hull, deck and rigging. Yaw changes the view
  // of each surface while the mast remains upright.
  function createVessel(boat) {
    const canvas = d.createElement('canvas');
    canvas.width=300; canvas.height=216;
    const c=canvas.getContext('2d');
    if(!c) return ()=>{};
    boat.replaceChildren(canvas);
    const tau = 2*Math.PI;
    return function draw(angle,heel=0) {
      const cs=Math.cos(angle), sn=Math.sin(angle);
      c.setTransform(3,0,0,3,150,155);
      c.clearRect(-50,-52,100,73);
      c.lineJoin='round'; c.lineCap='round';
      function point([x,y,z]) {
        return [x*cs-y*sn+heel*z, 5+.365*(x*sn+y*cs)-z];
      }
      function face(vertices,fill,stroke,line=1) {
        c.beginPath();
        vertices.forEach((v,i)=>{const p=point(v); if(i)c.lineTo(...p);else c.moveTo(...p);});
        if(fill){c.closePath();c.fillStyle=fill;c.fill();}
        if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
      }
      c.beginPath();
      c.ellipse(0,6,Math.hypot(45*cs,15*sn),Math.hypot(6*cs,13*sn),0,0,tau);
      c.fillStyle='rgba(0,35,43,.26)';c.fill();
      c.strokeStyle='rgba(193,255,245,.65)';c.lineWidth=1.2;c.stroke();
      const rim=[[46,0,11],[21,12,5],[-18,11,5],[-42,6,8],[-42,-6,8],[-18,-11,5],[21,-12,5]];
      const keel=rim.map(([x,y])=>[x*.78,y*.7,-3]);
      for(let i=0;i<rim.length;i++){
        const j=(i+1)%rim.length;
        const [x,y]=rim[i], [u,v]=rim[j];
        if((v-y)*sn-(u-x)*cs>=0)
          face([rim[i],rim[j],keel[j],keel[i]],i===3?'#633008':'#914416','#ffe6b4',.9);
      }
      face(rim,'#ffcd42','#fff3d6',1.4);
      face(rim.map(([x,y,z])=>[x*.78,y*.69,z+.1]),'#a85818');
      face([[-3,0,5],[-3,0,51]],null,'#351f12',2);
      // The boom is offset from the keel, keeping the striped sail
      // visible even when looking nearly fore or aft.
      const starboard=[[0,0,48],[29,13,42],[26,11,10],[0,0,12]];
      const jib=[[-6,0,42],[-31,9,10],[-6,0,11]];
      function mainSail(){
        face(starboard,'#eb5011','#fff8dc',1.25);
        for(const [v,color] of [[.28,'#ffe724'],[.64,'#058544']]){
          const edge=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
          const [a,b,f,g]=starboard;
          face([edge(a,g,v),edge(b,f,v),edge(b,f,v+.18),edge(a,g,v+.18)],color);
        }
      }
      function foresail(){face(jib,'#5da4fe','#fff8dc',1.2);}
      if(sn<0){mainSail();foresail();}else{foresail();mainSail();}
    };
  }

  function angleDelta(a,b) {
    return Math.atan2(Math.sin(b-a),Math.cos(b-a));
  }

  // Join waypoints with cubic curves sharing a tangent at each junction.
  // Sample in screen space so speed and turning radius survive aspect changes.
  function sailingCourse(points, heading, room=1) {
    const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
    const bearing=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
    const advance=([x,y],a,r)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
    const end=points.length-1;
    const first=points[0], next=points[1];
    const initial=bearing(first,next);
    const bend=angleDelta(heading,initial);
    const samples=[{p:first,angle:heading,time:0}];
    // Begin a tight change of course on a circular arc. Its outgoing
    // tangent continues into the first cubic without a stop or a snap.
    const turn=Math.sign(bend)*Math.max(0,Math.abs(bend)-.76);
    const radius=room*Math.min(20,length(first,next)*.12);
    const count=Math.ceil(Math.abs(turn)*14);
    for(let i=1;i<=count;i++){
      const a=heading+turn*i/count, r=radius*Math.sign(turn);
      const p=[first[0]+r*(Math.sin(a)-Math.sin(heading)),
               first[1]+r*(Math.cos(heading)-Math.cos(a))];
      samples.push({p,angle:a,time:Math.abs(a-heading)*210});
    }
    points[0]=samples.at(-1).p;
    const departure=heading+turn;
    const tangent=points.map((p,i)=>{
      if(i===0) return departure;
      if(i===end) {
        const approach=bearing(points[i-1],p);
        if(i>1) return approach;
        // Give even a short, nearly straight crossing a gentle sweep.
        const offset=angleDelta(departure,approach);
        return approach+(Math.abs(offset)<.25 ? .48 : Math.sign(offset)*.35);
      }
      const a=bearing(points[i-1],p);
      return a+angleDelta(a,bearing(p,points[i+1]))*.5;
    });
    for(let i=0;i<end;i++) {
      const a=points[i],b=points[i+1], span=length(a,b);
      const handle=j=>room*Math.min(span*.39, j>0 && j<end ?
        .54*Math.min(length(points[j-1],points[j]),length(points[j],points[j+1])) : 72);
      const u=advance(a,tangent[i],handle(i)),v=advance(b,tangent[i+1],-handle(i+1));
      const count=Math.max(18,Math.ceil(span/3));
      for(let n=1;n<=count;n++){
        const t=n/count,s=1-t;
        const p=a.map((x,k)=>s*s*s*x+3*s*s*t*u[k]+3*s*t*t*v[k]+t*t*t*b[k]);
        const velocity=a.map((x,k)=>s*s*(u[k]-x)+2*s*t*(v[k]-u[k])+t*t*(b[k]-v[k]));
        const last=samples.at(-1);
        const delta=angleDelta(last.angle,Math.atan2(velocity[1],velocity[0]));
        const elapsed=Math.hypot(length(last.p,p)*2.25,delta*205);
        samples.push({p,angle:last.angle+delta,time:last.time+elapsed});
      }
    }
    return samples;
  }

  function initArchipelago() {
    const map = $('.archi__map'), boat = $('.boat'), port = $('.port');
    const water = initWater(map,boat);
    const islands = $$('.isle', map), cards = $$('.town', port);
    $('.archi').classList.add('is-live');
    // Water alongside each illustrated island, in percent of the chart.
    const docks = [[23,54],[49,14],[25,36],[28,25],[53,55],[10,70],[64,79],[24,91],[73,12],[72,37],[28,10]];
    // Junctions in open water. Both the chart and the boat use these lanes.
    const nodes = docks.concat([[54,39],[39,69],[79,71],[74,27],[36,86],[27,43],[30,13]]);
    const links = [[0,5],[0,12],[0,16],[1,11],[1,17],[2,3],[2,16],[3,17],[4,11],[4,12],[4,6],[5,7],[6,13],[7,15],[8,14],[9,14],[9,11],[10,17],[11,16],[12,15],[9,13],[11,14]];
    $('.lanes path').setAttribute('d',links.map(([i,j])=>'M'+nodes[i]+' L'+nodes[j]).join(' '));
    function route(x,y,goal) {
      const cost = nodes.map(()=>Infinity), prev=[], pending = new Set(nodes.keys());
      const dist = ([a,b],[c,d])=>Math.hypot((a-c)*width/100,(b-d)*height/100);
      const start = nodes.reduce((best,p,i)=>dist([x,y],p)<dist([x,y],nodes[best])?i:best,0);
      // Start from the live position, with both ends of the nearest
      // channel available when the user redirects a moving vessel.
      cost[start]=dist([x,y],nodes[start]);
      for (const [a,b] of links) {
        const span=dist(nodes[a],nodes[b]);
        const da=dist([x,y],nodes[a]), db=dist([x,y],nodes[b]);
        if(da+db<span*1.12) {cost[a]=da;cost[b]=db;}
      }
      while (pending.size) {
        const i = [...pending].reduce((a,b)=>cost[a]<cost[b]?a:b);
        if (i===goal) break;
        pending.delete(i);
        for (const [a,b] of links) {
          if (a!==i && b!==i) continue;
          const j=a===i?b:a, via=cost[i]+dist(nodes[i],nodes[j]);
          if (via<cost[j]) {cost[j]=via;prev[j]=i;}
        }
      }
      const path = [];
      for(let n=goal;n!=null;n=prev[n]) path.unshift(nodes[n]);
      if(dist([x,y],path[0])<2) path.shift();
      path.unshift([x,y]);
      return path;
    }
    let current = 0, chosen = false, trip, width, height, entryY, previous = -1;
    let heading=Math.PI, shores=[];
    const drawBoat=createVessel(boat);
    function steer(angle,heel=0) {
      heading=angle;
      drawBoat(angle,heel);
    }
    steer(heading);
    function sail(x,y,goal) {
      const [tx,ty]=docks[goal];
      const path=route(x,y,goal).map(([a,b])=>[a*width/100,b*height/100]);
      if(reduced || path.length<2) {
        boat.style.transform=at(tx,ty);
        if(path.length>1) steer(Math.atan2((ty-y)*height,(tx-x)*width));
        return;
      }
      // Tighten the bend only where the normal turn would cut across land.
      let course;
      for (const room of [1,.65,.35,.16]) {
        course=sailingCourse(path.slice(),heading,room);
        if(!course.some(({p:[a,b]})=>shores.some(([cx,cy,rx,ry])=>
          ((a-cx)/rx)**2+((b-cy)/ry)**2<1))) break;
      }
      const total=course.at(-1).time;
      const duration=total+380;
      let request, index=1, start=performance.now();
      function tick(now) {
        const elapsed=clamp(now-start,0,duration);
        // Smooth acceleration and a longer glide into the mooring.
        const accel=270, brake=490, left=duration-elapsed;
        const time=elapsed<accel ? elapsed*elapsed/(2*accel) :
          left<brake ? total-left*left/(2*brake) : elapsed-accel/2;
        while(index<course.length-1 && course[index].time<time) index++;
        const a=course[index-1],b=course[index];
        const dt=b.time-a.time;
        const f=dt?clamp((time-a.time)/dt,0,1):1;
        const px=a.p[0]+(b.p[0]-a.p[0])*f;
        const py=a.p[1]+(b.p[1]-a.p[1])*f;
        const heel=clamp((b.angle-a.angle)*15/Math.max(.1,dt),-.06,.06);
        boat.style.transform='translate3d('+px+'px,'+py+'px,0)';
        steer(a.angle+(b.angle-a.angle)*f,heel*Math.min(1,elapsed/accel,left/brake));
        if(elapsed<duration) request=requestAnimationFrame(tick);
        else {trip=null;boat.style.transform=at(tx,ty);}
      }
      trip={goal,cancel(){cancelAnimationFrame(request);}};
      request=requestAnimationFrame(tick);
      water.follow(duration+70);
    }
    function at(x,y) { return 'translate3d('+x*width/100+'px,'+y*height/100+'px,0)'; }
    function approach() {
      const p = voyageProgress;
      if (previous === p) return;
      previous = p;
      water.follow();
      boat.style.opacity = ramp(p,.49,.63);
      if (chosen) {
        if (p >= .84 && !boat.hasAttribute('data-returning')) return;
        if (trip) { trip.cancel(); trip = null; }
        boat.toggleAttribute('data-returning',p < .84);
        const [dx,dy] = docks[current];
        const u = ramp(p,.49,.84);
        const origin = dx<50 ? 76 : 24;
        steer(Math.atan2((dy-entryY+5*Math.PI*Math.cos(u*Math.PI))*height,(dx-origin)*width));
        boat.style.transform = at(origin+(dx-origin)*u,entryY+(dy-entryY)*u+5*Math.sin(u*Math.PI))+' scale('+(1+.72*(1-u))+')';
        return;
      }
      const t = ramp(p,.49,.93);
      // Start over open water and pass north of Bongao.
      const x = 23 + 54*(1-t);
      const y = entryY + (39-entryY)*ramp(t,0,.6) + 15*ramp(t,.72,1);
      boat.style.transform = at(x,y)+' scale('+(1+.72*(1-t))+')';
      const slope=(v,a,b)=>{const r=clamp((v-a)/(b-a),0,1);return 6*r*(1-r)/(b-a);};
      steer(Math.atan2(((39-entryY)*slope(t,0,.6)+15*slope(t,.72,1))*height,-54*width));
    }
    function measure() {
      const box = map.getBoundingClientRect();
      width = box.width; height = box.height;
      water.resize();
      const clearance=boat.offsetWidth*.32;
      shores=islands.map(island=>{
        const land=$('.isle__land',island);
        return [island.offsetLeft,island.offsetTop-island.offsetHeight/2+land.offsetTop+land.offsetHeight/2,
          land.offsetWidth*.55+clearance,land.offsetHeight*.55+clearance];
      });
      previous = -1;
      const mapTop = box.top - $('.scene').getBoundingClientRect().top;
      entryY = (innerHeight * .63 - mapTop) * 100 / height;
      if (trip) { trip.cancel(); trip=null; }
      if (chosen) boat.style.transform = at(...docks[current]);
      approach();
    }
    function select(index, user) {
      current = (index+islands.length)%islands.length;
      const slug = islands[current].dataset.town;
      islands.forEach((button,i) => {
        button.classList.toggle('is-active',i===current);
        button.setAttribute('aria-pressed',String(i===current));
      });
      cards.forEach(card => {
        const active = card.dataset.town===slug;
        card.classList.toggle('is-active',active);
        card.setAttribute('aria-hidden',String(!active));
      });
      $('[data-counter]').textContent = String(current+1).padStart(2,'0')+' / 11';
      $('[data-name]').textContent = $('.town.is-active .town__name').textContent;
      if (!user) return;
      if (chosen && trip && trip.goal===current) return;
      chosen = true;
      const from = new DOMMatrix(getComputedStyle(boat).transform);
      if (trip) { trip.cancel(); trip=null; }
      const x = from.m41*100/width, y = from.m42*100/height;
      sail(x,y,current);
    }
    islands.forEach((button,i)=>{
      button.addEventListener('click',()=>select(i,true));
      button.addEventListener('keydown',e=>{
        const next = {ArrowLeft:i-1,ArrowUp:i-1,ArrowRight:i+1,ArrowDown:i+1,Home:0,End:islands.length-1}[e.key];
        if (next===undefined) return;
        e.preventDefault();select(next,true);islands[current].focus({preventScroll:true});
      });
    });
    $('[data-prev]').onclick=()=>select(current-1,true);
    $('[data-next]').onclick=()=>select(current+1,true);
    let down;
    port.onpointerdown=e=>{if(!e.target.closest('button')){down=e.clientX; port.setPointerCapture(e.pointerId);}};
    port.onpointercancel=()=>{down=null;};
    port.onpointerup=e=>{
      if(down!=null && Math.abs(down-e.clientX)>42) select(current+Math.sign(down-e.clientX),true);
      down=null;
    };
    port.ondragstart=()=>false;
    measure(); select(0,false);
    window.addEventListener('resize',debounce(measure,120));
    if(hasG) ST.addEventListener('refresh',measure);
    if(!reduced) window.addEventListener('scroll',approach,{passive:true});
  }

  /* -------------------------------------------------------
     7. Statement: line reveal + word-by-word ink fill
     ------------------------------------------------------- */
  function initStatement() {
    var el = $('[data-statement]');
    if (!el || !motion || !hasSplit) return;
    var split = new window.SplitText(el, { type: 'lines,words', mask: 'lines', wordsClass: 'w', linesClass: 'ln' });
    var words = split.words;
    G.from(split.lines, {
      yPercent: 100, duration: 1.1, ease: 'expo.out', stagger: 0.08,
      scrollTrigger: { trigger: el, start: 'top 82%' }
    });
    // Children of lines are words; animate inner y via line masks
    var lit = -1;
    ST.create({
      trigger: el, start: 'top 70%', end: 'bottom 40%', scrub: true,
      onUpdate: function (self) {
        var k = Math.round(self.progress * words.length);
        if (k === lit) return;
        lit = k;
        for (var i = 0; i < words.length; i++) words[i].classList.toggle('is-lit', i < k);
      }
    });
  }

  /* -------------------------------------------------------
     8. Counters
     ------------------------------------------------------- */
  function initCounters() {
    if (!motion) return;
    $$('[data-count]').forEach(function (el) {
      var to = parseFloat(el.getAttribute('data-count'));
      var from = el.hasAttribute('data-plain') ? Math.round(to * 0.96) : 0;
      var sep = el.hasAttribute('data-sep');
      var o = { v: from };
      ST.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: function () {
          G.fromTo(o, { v: from }, {
            v: to, duration: 1.8, ease: 'power3.out',
            onUpdate: function () {
              var v = Math.round(o.v);
              el.textContent = sep ? v.toLocaleString('en-US') : String(v);
            }
          });
        }
      });
    });
  }

  /* -------------------------------------------------------
     9. Tabs helper (leaders + agenda)
     ------------------------------------------------------- */
  function tabs(list, onSelect) {
    var tabsEls = $$('[role="tab"]', list);
    function select(i, opts) {
      tabsEls.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      if (opts && opts.focus) tabsEls[i].focus();
      onSelect(i, opts || {});
    }
    tabsEls.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, { user: true }); });
      t.addEventListener('keydown', function (e) {
        var k = tabsEls.indexOf(d.activeElement);
        var n = tabsEls.length, j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (k + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (k - 1 + n) % n;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        if (j !== null) { e.preventDefault(); select(j, { focus: true, user: true }); }
      });
    });
    return { select: select, tabs: tabsEls };
  }

  /* -------------------------------------------------------
     10. Leaders: tabs, wipe switch, pointer depth
     ------------------------------------------------------- */
  function initLeaders() {
    var list = $('.leaders__tabs');
    var panels = $$('.leader');
    if (!list || panels.length < 2) return;
    var cur = 0;
    panels.forEach(function (p, i) { p.hidden = i !== 0; });
    tabs(list, function (i) {
      if (i === cur) return;
      var out = panels[cur], inn = panels[i];
      cur = i;
      if (!motion) { out.hidden = true; inn.hidden = false; return; }
      G.killTweensOf([out, inn]);
      G.to(out, { autoAlpha: 0, duration: 0.35, ease: 'power2.in', onComplete: function () { out.hidden = true; G.set(out, { clearProps: 'opacity,visibility' }); } });
      inn.hidden = false;
      var cut = $('.leader__cut', inn), giant = $('.leader__giant', inn), info = $$('.leader__info > *', inn);
      G.set(inn, { autoAlpha: 1 });
      G.fromTo(cut, { clipPath: 'inset(100% 0% 0% 0%)', y: 60 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1.2, ease: 'expo.out', delay: 0.25 });
      G.fromTo(giant, { xPercent: 8, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.4, ease: 'expo.out', delay: 0.2 });
      G.fromTo(info, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.06, delay: 0.35 });
    });

    if (!motion) return;
    var stage = $('[data-leaders]');
    // Scroll entrance
    G.from($$('.leader.is-active .leader__cut, .leader:not([hidden]) .leader__cut'), {
      yPercent: 18, opacity: 0, duration: 1.4, ease: 'expo.out',
      scrollTrigger: { trigger: stage, start: 'top 75%' }
    });
    G.fromTo('.leader__giant', { yPercent: 14 }, { yPercent: -14, ease: 'none', scrollTrigger: { trigger: '.leaders', start: 'top bottom', end: 'bottom top', scrub: true } });

    if (!finePointer) return;
    var items = $$('[data-depth]', stage).map(function (el) {
      return { el: el, k: parseFloat(el.getAttribute('data-depth')), qx: G.quickTo(el, 'x', { duration: 0.9, ease: 'power3.out' }), qr: G.quickTo(el, 'rotationY', { duration: 0.9, ease: 'power3.out' }) };
    });
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      items.forEach(function (it) { it.qx(nx * it.k * 28); it.qr(it.k > 0 ? nx * 4 : 0); });
    });
    stage.addEventListener('pointerleave', function () { items.forEach(function (it) { it.qx(0); it.qr(0); }); });
  }

  /* -------------------------------------------------------
     11. Filters (SP faces + services)
     ------------------------------------------------------- */
  function initFilters() {
    $$('[data-filter]').forEach(function (group) {
      var key = group.getAttribute('data-filter');
      var items = key === 'council' ? $$('[data-faces] > li') : $$('[data-svc] > li');
      var chips = $$('.chip', group);
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          var f = chip.getAttribute('data-f');
          chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
          var shown = [];
          items.forEach(function (it) {
            var on = f === 'all' || it.getAttribute('data-g') === f;
            it.classList.toggle('is-out', !on);
            if (on) shown.push(it);
          });
          if (motion) G.fromTo(shown, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', stagger: 0.035, overwrite: true });
          if (hasG) ST.refresh();
        });
      });
    });
  }

  /* -------------------------------------------------------
     12. Works: accordion + cursor-following preview
     ------------------------------------------------------- */
  function initWorks() {
    var list = $('[data-worklist]');
    if (!list) return;
    $$('.work', list).forEach(function (w) {
      var btn = $('.work__row', w), body = $('.work__body', w);
      body.hidden = true;
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        if (!motion) { body.hidden = !open; if (hasG) ST.refresh(); return; }
        G.killTweensOf(body);
        if (open) {
          body.hidden = false;
          G.fromTo(body, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.8, ease: 'expo.out', onComplete: function () { G.set(body, { clearProps: 'height' }); ST.refresh(); } });
          G.fromTo($('.work__fig', body), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'expo.out', delay: 0.05 });
        } else {
          G.to(body, { height: 0, opacity: 0, duration: 0.5, ease: 'power3.inOut', onComplete: function () { body.hidden = true; G.set(body, { clearProps: 'height,opacity' }); ST.refresh(); } });
        }
      });
    });

    var prev = $('[data-cursor-preview]');
    var img = $('[data-cursor-img]');
    if (!prev || !finePointer || !motion) return;
    var qx = G.quickTo(prev, 'x', { duration: 0.6, ease: 'power3.out' });
    var qy = G.quickTo(prev, 'y', { duration: 0.6, ease: 'power3.out' });
    var qr = G.quickTo(prev, 'rotation', { duration: 0.8, ease: 'power3.out' });
    var lastX = 0, shown = false;
    function show(src, band) {
      if (!src) { hide(); return; }
      if (img.getAttribute('src') !== src) {
        img.src = src;
        G.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 0.9, ease: 'expo.out' });
      }
      prev.classList.toggle('is-band', !!band);
      if (!shown) { shown = true; G.to(prev, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' }); }
    }
    function hide() { shown = false; G.to(prev, { autoAlpha: 0, scale: 0.7, duration: 0.4, ease: 'power3.out', overwrite: 'auto' }); }
    G.set(prev, { xPercent: -50, yPercent: -50, scale: 0.7 });
    $$('.work', list).forEach(function (w) {
      var row = $('.work__row', w);
      row.addEventListener('pointerenter', function () {
        if (row.getAttribute('aria-expanded') === 'true') { hide(); return; }
        show(w.getAttribute('data-preview'), w.getAttribute('data-preview-crop') === 'band');
      });
      row.addEventListener('pointerleave', hide);
      row.addEventListener('click', function () { hide(); });
    });
    list.addEventListener('pointermove', function (e) {
      qx(Math.min(window.innerWidth - prev.offsetWidth * 0.5 - 16, e.clientX + prev.offsetWidth * 0.62)); qy(e.clientY);
      qr(Math.max(-8, Math.min(8, (e.clientX - lastX) * 0.4)));
      lastX = e.clientX;
    });
    window.addEventListener('scroll', function () { if (shown) hide(); }, { passive: true });
  }

  /* -------------------------------------------------------
     13. Agenda: GOBMANGSALI acrostic (pinned on desktop)
     ------------------------------------------------------- */
  function initAgenda() {
    var sec = $('[data-agenda]');
    var acro = $('[data-acro]');
    if (!sec || !acro) return;
    var panels = $$('.agp', sec);
    var bar = $('[data-agenda-bar]');
    var cur = 0, st = null;
    panels.forEach(function (p, i) { p.hidden = i !== 0; });

    function show(i) {
      if (i === cur && !panels[i].hidden) return;
      panels[cur].hidden = true;
      panels[i].hidden = false;
      cur = i;
      bar.parentNode.style.setProperty('--p', ((i + 1) / panels.length).toFixed(3));
      bar.style.setProperty('--p', ((i + 1) / panels.length).toFixed(3));
      if (motion) {
        G.fromTo($$('.agp__n, .agp__t, .agp__q', panels[i]), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.06, overwrite: true });
      }
    }
    bar.style.setProperty('--p', (1 / panels.length).toFixed(3));

    var t = tabs(acro, function (i, opts) {
      if (st && opts.user) {
        var y = st.start + ((i + 0.5) / panels.length) * (st.end - st.start);
        scrollToY(y);
      }
      show(i);
    });

    if (!hasG) return;
    var mm = G.matchMedia();
    mm.add('(min-width: 981px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)', function () {
      st = ST.create({
        trigger: sec,
        start: 'top top',
        end: function () { return '+=' + Math.round(window.innerHeight * 0.34 * panels.length); },
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          var i = Math.min(panels.length - 1, Math.floor(self.progress * panels.length));
          if (i !== cur) {
            t.tabs.forEach(function (tb, k) { tb.setAttribute('aria-selected', String(k === i)); tb.tabIndex = k === i ? 0 : -1; });
            show(i);
          }
        }
      });
      G.fromTo($$('.acro__l'), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.04, scrollTrigger: { trigger: sec, start: 'top 70%' } });
      return function () { st = null; };
    });
  }
  /* -------------------------------------------------------
     15. Gazette book: rotates on scroll, opens on hover/tap
     ------------------------------------------------------- */
  function initBook() {
    var book = $('[data-book]');
    if (!book) return;
    var pinned = false;
    function set(open) {
      book.classList.toggle('is-open', open);
      book.setAttribute('aria-pressed', String(open));
      book.setAttribute('aria-label', open ? 'Close the Tawi-Tawi Gazette' : 'Open the Tawi-Tawi Gazette');
    }
    book.addEventListener('click', function () {
      // Hover already opened it: a click pins it open. Otherwise toggle.
      if (book.classList.contains('is-open') && !pinned && finePointer && book.matches(':hover')) { pinned = true; return; }
      var open = !book.classList.contains('is-open');
      pinned = open;
      set(open);
    });
    if (finePointer) {
      book.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !pinned) set(true); });
      book.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !pinned) set(false); });
    }
    if (!motion) return;
    G.fromTo(book, { '--ry': '52deg', '--rx': '16deg' }, {
      '--ry': '16deg', '--rx': '2deg', ease: 'none',
      scrollTrigger: { trigger: '.policies', start: 'top bottom', end: 'center center', scrub: 0.8 }
    });
    G.from('.book-stage', { y: 80, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.policies', start: 'top 75%' } });
  }

  /* -------------------------------------------------------
     16. Section reveals, parallax, marquee
     ------------------------------------------------------- */
  function initReveals() {
    if (!motion) return;

    // Display headings: masked line rise
    $$('.display, .agenda__title, .contact__t, .culture__t').forEach(function (h) {
      if (hasSplit) {
        var s = new window.SplitText(h, { type: 'lines', mask: 'lines' });
        G.from(s.lines, { yPercent: 105, duration: 1.2, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: h, start: 'top 86%' } });
      } else {
        G.from(h, { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 86%' } });
      }
    });

    // Generic staggered groups
    [['.facts .fact', '.facts'], ['.faces .face', '.faces'], ['.worklist .work', '.worklist'], ['.svc .svc__i', '.svc'], ['.news__feat .story', '.news__feat'], ['.newslist li', '.newslist'], ['.linkblock li', '.linkblock'], ['.contact__grid > div', '.contact__grid'], ['.footer__wrap > *', '.footer__wrap']].forEach(function (g) {
      var items = $$(g[0]);
      if (!items.length) return;
      G.from(items, { y: 36, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: g[1], start: 'top 85%' } });
    });

    // Award cards: clip reveal
    $$('.award').forEach(function (a, i) {
      G.fromTo(a, { clipPath: 'inset(12% 0% 0% 0%)', y: 40, opacity: 0 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', delay: (i % 3) * 0.06, scrollTrigger: { trigger: a, start: 'top 90%' } });
    });

    // Culture: parallax + scroll-driven marquee
    G.fromTo('[data-parallax]', { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '.culture', start: 'top bottom', end: 'bottom top', scrub: true } });
    G.fromTo('[data-marquee]', { xPercent: 0 }, { xPercent: -38, ease: 'none', scrollTrigger: { trigger: '.culture', start: 'top bottom', end: 'bottom top', scrub: true } });

    // Contact image and footer wordmark
    G.from('.contact__img img', { scale: 1.25, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: true } });
    G.from('.footer__word', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.footer__word', start: 'top 95%' } });

  }

  /* -------------------------------------------------------
     Boot
     ------------------------------------------------------- */
  initStatus();
  initScroll();
  initHero();
  initHeader();
  initLeaders();
  initFilters();
  initWorks();
  initAgenda();
  initArchipelago();
  initBook();

  fontsReady(2200).then(function () {

    initStatement();
    initCounters();
    initReveals();
    if (hasG) ST.refresh();
  });

  window.addEventListener('resize', debounce(function () {
    if (hasG) ST.refresh();
  }, 200));
  window.addEventListener('load', function () { if (hasG) ST.refresh(); });
})();


