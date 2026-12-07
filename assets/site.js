const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const story = document.querySelector('.story');
const storyCard = document.querySelector('.visual-card');
const steps = [...document.querySelectorAll('[data-step]')];
const links = [...document.querySelectorAll('[data-story-link]')];
const toggle = document.querySelector('[data-display-toggle]');
const scenes = [...document.querySelectorAll('[data-stage]')].map(view => ({
  view, render: null, visible: false, pointer: {x: 0,y: 0}, entered: null,
}));
let chapter = 0;
let progress = 0;
let displayOff = false;
let queued = false;
let renderId = null;
let lastFrame = 0;
let opening = null;

const clamp = value => Math.max(0, Math.min(1, value));
const lerp = (a,b,t) => a+(b-a)*t;

function updateChapter(index) {
  chapter = index;
  storyCard.dataset.chapter = String(chapter);
  links.forEach((link,i) => {
    if (i===chapter) link.setAttribute('aria-current','step');
    else link.removeAttribute('aria-current');
  });
  const scene = scenes.find(item=>item.view.dataset.stage==='story');
  toggle.hidden = reduced.matches || !scene.render || chapter!==0;
}

function measure() {
  queued = false;
  const vh=window.innerHeight;
  const scrollHeight=Math.max(1,root.scrollHeight-vh);
  root.style.setProperty('--scroll',clamp(window.scrollY/scrollHeight));
  const storyTop=story.getBoundingClientRect().top;
  story.style.setProperty('--story-ink',reduced.matches?1:clamp((vh*.86-storyTop)/(vh*.48)));
  const mobile=matchMedia('(max-width: 700px)').matches;
  const focus=vh*(mobile?.73:.51);
  let index=0;
  for(let n=1;n<steps.length;n++){
    if(steps[n].getBoundingClientRect().top<focus)index=n;
  }
  if(index!==chapter||!links[index].hasAttribute('aria-current'))updateChapter(index);
  const step=steps[index].getBoundingClientRect();
  progress=clamp((focus-step.top)/Math.max(1,step.height));
  storyCard.style.setProperty('--chapter',clamp((index+progress)/steps.length));
}

function requestMeasure() {
  if (queued) return;
  queued=true;
  requestAnimationFrame(measure);
}

function wake() {
  if (renderId===null && !reduced.matches && scenes.some(item=>item.visible&&item.render)) {
    renderId=requestAnimationFrame(run);
  }
}

function run(now) {
  renderId=null;
  const active=scenes.filter(item=>item.visible&&item.render);
  if (!active.length||reduced.matches||document.hidden) return;
  if(now-lastFrame>=28){
    lastFrame=now;
    for(const scene of active) {
      if(scene.entered===null)scene.entered=now;
      const isHero=scene.view.dataset.stage==='hero';
      scene.render({
        time: Math.max(0,(now-scene.entered)/1000),
        chapter: isHero?0:chapter,
        indexProgress: isHero?0:progress,
        scroll: isHero?clamp(window.scrollY/window.innerHeight):lerp(-.22,.25,progress),
        pointer: scene.pointer,
        displayOff: !isHero&&displayOff&&chapter===0,
      });
      scene.view.classList.add('ready');
    }
  }
  wake();
}

function load(scene) {
  if (reduced.matches || scene.render || scene.failed) return;
  opening ??= import('./product-stage.js?v=2');
  opening.then(({createProductStage})=>{
    if(reduced.matches||scene.render||scene.failed)return;
    try {
      const stage=createProductStage(scene.view);
      scene.render=stage.render;
      updateChapter(chapter);
      wake();
    } catch (error) {
      scene.failed=true;
      console.info('Castereo is using a still preview.',error.message);
    }
  }).catch(error=>{
    scene.failed=true;
    console.info('Castereo is using a still preview.',error.message);
  });
}

const visibility = new IntersectionObserver(entries=>{
  for(const entry of entries){
    const scene=scenes.find(item=>item.view===entry.target);
    scene.visible=entry.isIntersecting;
    if(scene.visible)load(scene);
  }
  wake();
});
const reveal = new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    entry.target.classList.add('visible');
    reveal.unobserve(entry.target);
  }
},{rootMargin:'0px 0px -7% 0px',threshold:.05});

function motionPreference() {
  root.classList.toggle('motion',!reduced.matches);
  for (const scene of scenes) {
    if(reduced.matches)scene.view.classList.remove('ready');
    else if(scene.visible)load(scene);
  }
  updateChapter(chapter);
  requestMeasure();
  wake();
}
for (const scene of scenes){
  visibility.observe(scene.view);
  scene.view.addEventListener('pointermove',event=>{
    if (event.pointerType!=='mouse') return;
    const r=scene.view.getBoundingClientRect();
    scene.pointer.x=clamp((event.clientX-r.left)/r.width)*2-1;
    scene.pointer.y=clamp((event.clientY-r.top)/r.height)*2-1;
  });
  scene.view.addEventListener('pointerleave',()=>{scene.pointer.x=0;scene.pointer.y=0;});
  scene.view.querySelector('canvas').addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    scene.render=null;
    scene.failed=true;
    scene.view.classList.remove('ready');
    updateChapter(chapter);
  });
}
document.querySelectorAll('[data-reveal]').forEach(node=>reveal.observe(node));
toggle.addEventListener('click',()=>{
  displayOff=!displayOff;
  toggle.setAttribute('aria-pressed',String(displayOff));
  toggle.textContent=displayOff?toggle.dataset.on:toggle.dataset.off;
  wake();
});
window.addEventListener('scroll',requestMeasure,{passive:true});
window.addEventListener('resize',requestMeasure,{passive:true});
document.addEventListener('visibilitychange',wake);
reduced.addEventListener('change',motionPreference);
motionPreference();
measure();
