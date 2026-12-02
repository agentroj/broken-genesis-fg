// Arcade-style menu input: keyboard and gamepad navigation for every screen, a pause menu,
// per-screen cursor memory. The fighter select flow itself lives in select-flow.js; this file tells it
// which player pressed confirm (P1 vs P2 must both confirm their picks).
// Loaded after the main inline script so it can use its globals (screen, show, prefs, pick, ...).
(()=>{
const FOCUSABLE='button,select,input:not([type=hidden]),[tabindex]:not([tabindex="-1"])';
const html=document.documentElement;
const memory=new Map();
let lastMover=0;
// A select or slider being edited (confirm to start, arrows change it, confirm/back to finish).
const editing=[null,null];

// ---------- styles and cursor frames ----------
const style=document.createElement('style');
style.textContent=`
.arcade-cursor{position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;border-radius:9px;
  border:3px solid #ffd27d;box-shadow:0 0 0 2px #211508,0 0 18px 3px #ffbf4fb3;
  transition:transform .09s ease-out,width .09s ease-out,height .09s ease-out;animation:arcadeCursorPulse .8s ease-in-out infinite alternate}
.arcade-cursor.p2{border-color:#7fe3ff;box-shadow:0 0 0 2px #04202b,0 0 18px 3px #59d6ffb3;border-style:dashed}
.arcade-cursor b{position:absolute;top:-.95rem;left:-3px;font:900 .7rem/1 system-ui,sans-serif;padding:2px 5px;border-radius:4px;
  background:#ffd27d;color:#211508;letter-spacing:.04em}
.arcade-cursor.p2 b{left:auto;right:-3px;background:#7fe3ff;color:#04202b}
@keyframes arcadeCursorPulse{to{box-shadow:0 0 0 2px #211508,0 0 28px 7px #ffbf4fd9}}
.arcade-cursor.p2{animation:none}
.arcade-cursor.editing{border-width:4px;border-style:double}
@media(prefers-reduced-motion:reduce){.arcade-cursor{animation:none;transition:none}}
html.arcade-nav :focus-visible{outline-color:transparent}
.pause-menu h2{margin:0 0 .4rem}
.touch-device:not(.arcade-nav) .pause-menu .hint{display:none}
.arcade-hint{margin:.6rem 0}`;
document.head.append(style);
function makeCursor(label,extra){
  const frame=document.createElement('div');
  frame.className='arcade-cursor'+(extra?' '+extra:'');
  frame.setAttribute('aria-hidden','true');
  frame.hidden=true;
  frame.append(Object.assign(document.createElement('b'),{textContent:label}));
  document.body.append(frame);
  return frame;
}
const cursors=[makeCursor('')];

// ---------- pause menu ----------
const pauseMenu=document.createElement('div');
pauseMenu.id='pauseMenu';pauseMenu.className='result pause-menu';pauseMenu.hidden=true;
pauseMenu.setAttribute('role','dialog');pauseMenu.setAttribute('aria-label','Paused');
pauseMenu.innerHTML='<h2>Paused</h2><div class="row"><button class="primary" id="pauseResume" type="button">Resume</button>'+
  '<button id="pauseSelect" type="button">Fighter Select</button><button id="pauseQuit" type="button">Main Menu</button></div>'+
  '<p class="hint">Esc / Start: resume</p>';
$('result').after(pauseMenu);
const pauseButton=Object.assign(document.createElement('button'),{id:'pauseGame',type:'button',textContent:'Pause'});
$('leave').before(pauseButton);
function fighting(){return screen==='battle'&&$('result').hidden&&!arcadePaused}
function setPaused(on){
  if(on&&!fighting()) return;
  if(!on&&!arcadePaused) return;
  arcadePaused=on;
  pauseMenu.hidden=!on;
  pauseButton.textContent=on?'Resume':'Pause';
  clearGameInput();
  if(on) $('pauseResume').focus({preventScroll:true});
  else if(pauseMenu.contains(document.activeElement)||document.activeElement===pauseButton) document.activeElement.blur();
}
pauseButton.onclick=()=>setPaused(!arcadePaused);
$('pauseResume').onclick=()=>setPaused(false);
$('pauseSelect').onclick=()=>openSelection(gameMode);
$('pauseQuit').onclick=()=>show('menu');

// Help screen hint
const hint=document.createElement('p');
hint.className='hint arcade-hint';
hint.textContent='Menus: arrows / WASD move · Enter, Space or Light Punch select (on a dropdown or slider: select, then ◀ ▶ to change) · Esc or Backspace back · Esc pauses a fight. '+
  'Gamepad: D-pad or stick move · A select · B back · Start pauses. Fight pad: X/Y/RB punches, A/B/RT kicks, LB projectile, LT switch. '+
  'Player vs Player: the cursor tag shows whose pick it is; to confirm picks P1 presses Space/J (pad 1 A) and P2 presses Enter/1 (pad 2 A).';
$('helpControls').before(hint);

// ---------- focus helpers ----------
function usable(el){
  return el&&el.isConnected&&!el.disabled&&!el.closest('[hidden],#touch,[inert]')&&el.getClientRects().length>0&&
    getComputedStyle(el).visibility!=='hidden';
}
function focusables(root){return root?[...root.querySelectorAll(FOCUSABLE)].filter(usable):[]}
function navRoot(){
  if(screen==='battle'){
    if(arcadePaused) return pauseMenu;
    return $('result').hidden?null:$('result');
  }
  // A popup (costume, arena, confirm...) takes over navigation while it is open.
  return $(screen).querySelector('[data-nav-modal]:not([hidden])')??$(screen);
}
function keyOf(el){
  if(!el) return null;
  if(el.id) return '#'+el.id;
  const label=el.getAttribute('aria-label');
  if(label) return 'a:'+label;
  for(const name of ['loreSeason','loreView']) if(el.dataset[name]) return 'd:'+name+'='+el.dataset[name];
  return 't:'+(el.parentElement?.closest('[id]')?.id||'')+'|'+el.textContent.trim();
}
function findByKey(root,key){return key?focusables(root).find(el=>keyOf(el)===key)??null:null}
function twoPlayerSelect(){return screen==='select'&&gameMode!=='story'&&$('mode').value==='human'}
function fighterButton(index){
  if(index===null) return usable($('randomFighter'))?$('randomFighter'):null;
  const name=roster[index]?.name;
  return [...$('roster').querySelectorAll('.fighter')].find(el=>usable(el)&&el.textContent.trim()===name)??null;
}
function defaultFocus(root,player=0){
  if(root===$('select')){
    const own=fighterButton(selected[player===1?1:0]);
    if(own) return own;
    return $('roster').querySelector('[aria-pressed="true"]')??focusables(root)[0]??null;
  }
  return focusables(root).find(el=>el.classList.contains('primary'))??focusables(root)[0]??null;
}
function p1Element(){
  const root=navRoot(), active=document.activeElement;
  return root&&root.contains(active)&&usable(active)?active:null;
}
function scrollParent(el){
  for(let node=el?.parentElement;node&&node!==document.body;node=node.parentElement){
    const {overflowY}=getComputedStyle(node);
    if(/(auto|scroll)/.test(overflowY)&&node.scrollHeight>node.clientHeight+2) return node;
  }
  return document.scrollingElement;
}
function reveal(el){el.scrollIntoView({block:'nearest',inline:'nearest'})}
function setCursor(player,el){
  if(!el) return;
  el.focus({preventScroll:true});
  reveal(el);
}

// Nearest focusable in a direction, weighting distance across the movement axis more heavily.
function nearest(from,items,dir){
  const a=from.getBoundingClientRect(), ax=a.left+a.width/2, ay=a.top+a.height/2;
  const horizontal=dir==='left'||dir==='right', sign=dir==='left'||dir==='up'?-1:1;
  let best=null, bestScore=Infinity;
  for(const el of items){
    if(el===from) continue;
    const b=el.getBoundingClientRect(), bx=b.left+b.width/2, by=b.top+b.height/2;
    const along=(horizontal?bx-ax:by-ay)*sign;
    if(along<=4) continue;
    const overlap=horizontal?Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top):Math.min(a.right,b.right)-Math.max(a.left,b.left);
    const across=overlap>0?0:Math.abs(horizontal?by-ay:bx-ax);
    const gap=Math.max(0,horizontal?(sign>0?b.left-a.right:a.left-b.right):(sign>0?b.top-a.bottom:a.top-b.bottom));
    // Items sharing the row (or column) always beat ones that need a diagonal step.
    const score=(overlap>0?0:1e5)+gap+along*.25+across*2.5;
    if(score<bestScore){bestScore=score;best=el}
  }
  return best;
}
function cycleSelect(select,step){
  const options=[...select.options];
  if(!options.length) return;
  let index=select.selectedIndex;
  for(let tries=0;tries<options.length;tries++){
    index=(index+step+options.length)%options.length;
    if(!options[index].disabled&&!options[index].hidden) break;
  }
  if(index===select.selectedIndex) return;
  select.selectedIndex=index;
  select.dispatchEvent(new Event('input',{bubbles:true}));
  select.dispatchEvent(new Event('change',{bubbles:true}));
}
function nudgeRange(input,step){
  const unit=Number(input.step)||1, span=(Number(input.max)||100)-(Number(input.min)||0);
  input.value=Number(input.value)+step*Math.max(unit,Math.round(span/20));
  input.dispatchEvent(new Event('input',{bubbles:true}));
  input.dispatchEvent(new Event('change',{bubbles:true}));
}
function move(player,dir){
  const root=navRoot();
  if(!root) return;
  lastMover=player;
  const current=p1Element();
  if(!current){setCursor(player,findByKey(root,memory.get(screen))??defaultFocus(root,player));return}
  if(editing[0]===current){
    const step=dir==='left'||dir==='up'?-1:1;
    if(current.tagName==='SELECT') cycleSelect(current,step);
    else nudgeRange(current,step);
    return;
  }
  editing[0]=null;
  const next=nearest(current,focusables(root),dir);
  if(dir==='up'||dir==='down'){
    // Long text (story, lore, help) scrolls a page at a time before the cursor jumps past it.
    const box=scrollParent(current), view=innerHeight;
    const b=next?.getBoundingClientRect(), a=current.getBoundingClientRect();
    const far=b&&(dir==='down'?b.top>view&&b.top-a.bottom>view*.7:b.bottom<0&&a.top-b.bottom>view*.7);
    const canScroll=dir==='down'?box.scrollTop+box.clientHeight<box.scrollHeight-2:box.scrollTop>0;
    if((far||!next)&&canScroll){box.scrollBy({top:(dir==='down'?1:-1)*view*.6,behavior:'smooth'});return}
  }
  if(next){setCursor(player,next);beep()}
}
function confirm(player){
  const root=navRoot();
  if(!root) return;
  lastMover=player;
  const el=p1Element();
  if(!el){setCursor(player,findByKey(root,memory.get(screen))??defaultFocus(root,player));return}
  if(el.tagName==='SELECT'||el.type==='range'){editing[0]=editing[0]===el?null:el;return}
  editing[0]=null;
  // The select flow's "both players confirm" step reads which player pressed.
  window.arcadeConfirmPlayer=player;
  try{el.click()}finally{window.arcadeConfirmPlayer=undefined}
}
function back(player=0){
  const current=p1Element();
  if(editing[0]&&editing[0]===current){editing[0]=null;return}
  editing[0]=null;
  if(waitingForKey){waitingForKey=null;renderBindings();return}
  if(screen==='battle'){
    if(arcadePaused) setPaused(false);
    else if(!$('result').hidden) $('changeFighters').click();
    else setPaused(true);
    return;
  }
  if(screen==='select'&&window.selectFlow?.back()) return;
  const id={settings:'settingsBack',help:'helpBack',storyLibrary:'storyLibraryBack',select:'selectBack',storyPage:'storyBack'}[screen];
  if(id&&usable($(id))) $(id).click();
}
function setNav(on){html.classList.toggle('arcade-nav',on)}
// Short arcade "tick" when the cursor moves; follows the Effects volume.
let lastBeep=0;
function beep(){
  if(!audio||audio.state!=='running'||prefs.effects===0) return;
  const now=audio.currentTime;
  if(now-lastBeep<.035) return;
  lastBeep=now;
  const tone=audio.createOscillator(), level=audio.createGain();
  tone.type='square';
  tone.frequency.setValueAtTime(1180,now);
  tone.frequency.exponentialRampToValueAtTime(880,now+.045);
  level.gain.setValueAtTime(.0001,now);
  level.gain.exponentialRampToValueAtTime(.09,now+.004);
  level.gain.exponentialRampToValueAtTime(.0001,now+.06);
  tone.connect(level).connect(effectsGain);
  tone.start(now);
  tone.stop(now+.07);
}

// ---------- remember the cursor per screen ----------
addEventListener('focusin',event=>{
  const section=event.target.closest?.('main>.screen');
  if(section&&section.id!=='battle'&&section.id!=='storyPage') memory.set(section.id,keyOf(event.target));
});
const baseShow=show;
show=function(next){
  const remembered=memory.get(next);
  arcadePaused=false;
  pauseMenu.hidden=true;
  pauseButton.textContent='Pause';
  baseShow(next);
  if(next==='battle'||next==='storyPage') return;
  const root=$(next);
  const target=findByKey(root,remembered)??(next==='select'?defaultFocus(root,0):null);
  if(target) target.focus({preventScroll:true});
};

// ---------- keyboard ----------
const directions={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'};
function bindingDirection(map,code){
  return code===map.left?'left':code===map.right?'right':code===map.jump?'up':code===map.guard?'down':null;
}
let swallowSpace=false;
addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||waitingForKey) return;
  const code=event.code;
  if(screen==='battle'&&$('result').hidden&&!arcadePaused){
    if(code==='Escape'||code==='Backspace'||code==='Pause'){
      event.preventDefault();
      setNav(true);
      if(!event.repeat) setPaused(true);
    }
    return;
  }
  const [p1,p2]=prefs.bindings;
  let player=0, dir=null, action=null;
  if(twoPlayerSelect()){
    const second=bindingDirection(p2,code);
    if(second){player=1;dir=second}
    else dir=bindingDirection(p1,code)??directions[code]??null;
    if(code===p2.lp||code==='NumpadEnter'){player=1;action='confirm'}
    else if(code===p1.lp||code==='Space') action='confirm';
    else if(code==='Enter'){player=1;action='confirm'}
  } else {
    dir=directions[code]??bindingDirection(p1,code)??bindingDirection(p2,code);
    if(['Enter','NumpadEnter','Space',p1.lp,p2.lp].includes(code)) action='confirm';
  }
  if(code==='Escape'||code==='Backspace') action='back';
  if(!dir&&!action) return;
  if(event.target.tagName==='INPUT'&&event.target.type!=='range') return;
  event.preventDefault();
  setNav(true);
  if(dir){move(player,dir);return}
  if(event.repeat) return;
  if(code==='Space') swallowSpace=true;
  if(action==='confirm') confirm(player);
  else back(player);
});
addEventListener('keyup',event=>{
  if(event.code==='Space'&&swallowSpace){swallowSpace=false;event.preventDefault()}
});
addEventListener('pointerdown',event=>{if(event.isTrusted) setNav(false)},true);

// ---------- gamepad ----------
const padStates=new Map();
const fightButtons={lp:2,mp:3,hp:5,lk:0,mk:1,hk:7,throw:4,tag:6};
function readPad(pad){
  const pressed=index=>{const button=pad.buttons[index];return Boolean(button&&(button.pressed||button.value>.5))};
  const x=pad.axes[0]||0, y=pad.axes[1]||0;
  const stick={left:pressed(14)||x<-.5,right:pressed(15)||x>.5,up:pressed(12)||y<-.5,down:pressed(13)||y>.5};
  const dir=stick.left?'left':stick.right?'right':stick.up?'up':stick.down?'down':null;
  return {pressed,stick,dir,buttons:pad.buttons.map((_,index)=>pressed(index))};
}
function releaseFight(state){
  for(const code of state.fightCodes) held.delete(code);
  state.fightCodes.clear();
}
function padFight(state,input,seat,now){
  const map=prefs.bindings[seat];
  const accept=acceptsFightInput()&&!match.cpuSeats[seat];
  const want={left:input.stick.left,right:input.stick.right,jump:input.stick.up,guard:input.stick.down};
  for(const [action,button] of Object.entries(fightButtons)) want[action]=input.pressed(button);
  for(const [action,on] of Object.entries(want)){
    const code=map[action], was=state.fightPrev[action];
    state.fightPrev[action]=on;
    if(on&&accept){
      if(!was){
        tapped.add(code);
        if(action==='left'||action==='right') registerDirectionTap(seat,action==='left'?-1:1,now,'gamepad');
        if(action==='jump') registerJumpTap(seat,now,'gamepad');
      }
      held.add(code);
      state.fightCodes.add(code);
    } else if(state.fightCodes.has(code)){
      held.delete(code);
      state.fightCodes.delete(code);
    }
  }
}
function pollPads(now){
  let pads=[];
  try{pads=[...(navigator.getGamepads?.()??[])].filter(pad=>pad&&pad.connected!==false)}catch{}
  const humanSeats=match?.cpuSeats?[0,1].filter(seat=>!match.cpuSeats[seat]):[0];
  pads.forEach((pad,order)=>{
    let state=padStates.get(pad.index);
    if(!state){state={prev:[],dir:null,nextAt:0,fightPrev:{},fightCodes:new Set()};padStates.set(pad.index,state)}
    const input=readPad(pad);
    const edge=index=>input.buttons[index]&&!state.prev[index];
    const anyEdge=input.buttons.some((on,index)=>on&&!state.prev[index]);
    if(fighting()){
      const seat=humanSeats[order];
      if(seat!==undefined) padFight(state,input,seat,now);
      if(edge(9)){setNav(true);setPaused(true)}
      state.dir=input.dir;
    } else {
      releaseFight(state);
      state.fightPrev={};
      const player=twoPlayerSelect()&&order>=1?1:0;
      if(input.dir||anyEdge) setNav(true);
      if(waitingForKey){
        if(edge(1)||edge(8)) back();
      } else {
        if(input.dir&&input.dir!==state.dir){move(player,input.dir);state.nextAt=now+380}
        else if(input.dir&&now>=state.nextAt){move(player,input.dir);state.nextAt=now+110}
        if(edge(0)) confirm(player);
        else if(edge(9)) arcadePaused?setPaused(false):confirm(player);
        else if(edge(1)||edge(8)) back(player);
      }
      state.dir=input.dir;
    }
    state.prev=input.buttons;
  });
}
addEventListener('gamepadconnected',()=>setNav(true));
addEventListener('gamepaddisconnected',event=>{
  const state=padStates.get(event.gamepad.index);
  if(state) releaseFight(state);
  padStates.delete(event.gamepad.index);
});

// ---------- draw cursors ----------
function place(frame,el,pad){
  if(!el||!html.classList.contains('arcade-nav')){frame.hidden=true;return}
  const rect=el.getBoundingClientRect();
  if(!rect.width||!rect.height){frame.hidden=true;return}
  const host=document.fullscreenElement??document.body;
  if(frame.parentNode!==host) host.append(frame);
  frame.hidden=false;
  const edit=editing[0]===el;
  const label=window.selectFlow?.active()?window.selectFlow.label():'';
  frame.classList.toggle('editing',edit);
  frame.classList.toggle('p2',label==='P2');
  frame.firstChild.textContent=(label?label+' ':'')+(edit?'◀ ▶':'');
  frame.firstChild.hidden=!label&&!edit;
  frame.style.transform=`translate(${rect.left-pad}px,${rect.top-pad}px)`;
  frame.style.width=rect.width+pad*2+'px';
  frame.style.height=rect.height+pad*2+'px';
}
function tick(now){
  try{
    pollPads(now);
    // Re-renders (rebinding, roster refresh) can drop focus; put the cursor back on the remembered item.
    const root=navRoot();
    if(root&&html.classList.contains('arcade-nav')&&(document.activeElement===document.body||!document.activeElement)){
      (findByKey(root,memory.get(screen))??defaultFocus(root))?.focus({preventScroll:true});
    }
    place(cursors[0],p1Element(),5);
  }catch(error){console.error(error)}
  requestAnimationFrame(tick);
}
setNav(!touchDetected);
if(!p1Element()) defaultFocus(navRoot())?.focus({preventScroll:true});
requestAnimationFrame(tick);
window.arcadeInput={move,confirm,back,setPaused,poll:pollPads};
})();
