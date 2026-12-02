// Step-by-step fighter select (arcade, tag and story): match type → each fighter → costume popup →
// lock in → both players confirm → arena popup → "Begin Battle?". Esc / B steps back one lock at a time.
// Loaded after the main inline script; uses its globals (selected, pick, modeCostumes, renderRoster, startGame...).
(()=>{
const select=$('select');
const css=document.createElement('style');
css.textContent=`
#select .flow-prompt{margin:0;font-weight:900;color:var(--gold);font-size:clamp(.8rem,2.2vmin,1.2rem);letter-spacing:.04em;text-transform:uppercase}
#select .flow-prompt.p2{color:#7fe3ff}
#select.flow-on #storySeasonChoice,#select.flow-on #opponentChoice,#select.flow-on #difficulty,#select.flow-on #fight{display:none!important}
#select .select-picks button{pointer-events:none}
.flow-modal{position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:#05070dcc;padding:16px}
.flow-dialog{width:min(900px,100%);max-height:88vh;overflow:auto;background:var(--panel);border:1px solid var(--gold);
  border-radius:10px;padding:clamp(12px,3vw,24px);text-align:center;box-shadow:0 20px 60px #000a}
.flow-dialog h2{margin:0 0 .4rem}
.flow-dialog .hint{margin:.7rem 0 0}
.flow-label{margin:.5rem 0 .2rem;color:#c5c5d2;font-size:.85rem;text-transform:uppercase;letter-spacing:.06em}
.flow-options{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:.4rem 0}
#select .flow-options button{min-width:8.5rem;padding:.7rem 1rem;font-size:1rem}
#select .flow-options.small button{min-width:6rem;padding:.45rem .8rem;font-size:.9rem}
.flow-summary{display:grid;gap:4px;margin:.3rem 0 .7rem}
.flow-summary .p2{color:#a8ecff}
.flow-status{display:flex;gap:10px;justify-content:center;margin:.5rem 0}
.flow-status span{padding:.35rem .8rem;border-radius:5px;border:1px solid var(--edge)}
.flow-status .ok{border-color:#7ddf9a;color:#a8f0bd}
.flow-arenas{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:.5rem}
#select .flow-arenas button{display:grid;gap:4px;padding:4px;font-size:.8rem;align-content:start}
.flow-arenas img,.flow-arenas .random-arena{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:4px;
  display:grid;place-items:center;background:#242838;font-size:2rem;color:var(--gold)}
#select .flow-modal .wardrobe{display:block;border:0;padding:0;margin:0}
#select .flow-modal .wardrobe legend{display:none}
#select .flow-modal .wardrobe-choices{grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
#select .flow-modal .wardrobe-card{flex-direction:column;text-align:center;padding:6px;min-height:0}
#select .flow-modal .wardrobe-card canvas{width:100%;height:auto;max-height:170px}
#select .flow-modal .wardrobe-card strong{font-size:.9rem}
#select .flow-modal #cpuCostumeChoice{justify-content:center;margin-bottom:8px}`;
document.head.append(css);

const prompt=Object.assign(document.createElement('p'),{id:'flowPrompt',className:'flow-prompt'});
prompt.setAttribute('role','status');
$('selectTitle').after(prompt);
document.querySelector('.select-picks').inert=true;

const modal=document.createElement('div');
modal.className='flow-modal';
modal.hidden=true;
modal.dataset.navModal='';
modal.innerHTML='<div class="flow-dialog" role="dialog" aria-modal="true" aria-labelledby="flowTitle">'+
  '<h2 id="flowTitle"></h2><div id="flowBody"></div><div id="flowWardrobe" hidden></div>'+
  '<div class="flow-options small"><button type="button" id="flowBack">◀ Back</button></div><p class="hint" id="flowHint"></p></div>';
select.append(modal);
$('flowBack').onclick=()=>back();
// Touch and mouse players have no Esc key: an Undo button steps back from the roster too.
const undo=Object.assign(document.createElement('button'),{type:'button',id:'flowUndo',textContent:'◀ Undo'});
undo.onclick=()=>back();
$('selectBack').before(undo);
$('flowWardrobe').append($('wardrobe'));

const flow={active:false,steps:[],index:0,locked:new Set(),randomPick:new Set(),ready:new Set()};
const step=()=>flow.steps[flow.index];
const isStory=()=>gameMode==='story';
const cpuSeats=()=>cpuSeatsForMode(isStory());
const versus=()=>!isStory()&&$('mode').value==='human';

function controller(slot){return !isStory()&&!cpuSeats()[slot%2]?slot%2:0}
function slotLabel(slot){
  const seat=slot%2, cpu=cpuSeats();
  const who=isStory()?'P1':cpu[seat]?(cpu[0]&&cpu[1]?'CPU '+(seat+1):'CPU'):'P'+(seat+1);
  return gameMode==='tag'?who+' · Fighter '+(slot<2?1:2):who;
}
function fighterName(slot){
  const index=selected[slot];
  return index===null?'Random':fighterDisplayName(roster[index]);
}
function costumeName(slot){
  const index=selected[slot];
  if(index===null||flow.randomPick.has(slot)||automaticCostume(slot)) return 'Random Costume';
  return costumeOptions(roster[index].id)[assignedCostume(slot,selected)]?.name??'';
}
function text(tag,value,className){
  const element=document.createElement(tag);
  element.textContent=value;
  if(className) element.className=className;
  return element;
}
function button(label,onclick,primary){
  const element=text('button',label,primary?'primary':'');
  element.type='button';
  element.onclick=onclick;
  return element;
}
function openModal(title,children,hint,{wardrobe=false}={}){
  $('flowTitle').textContent=title;
  $('flowBody').replaceChildren(...children);
  $('flowWardrobe').hidden=!wardrobe;
  $('flowHint').textContent=hint;
  $('flowBack').parentElement.hidden=false;
  modal.hidden=false;
  $('flowBody').parentElement.scrollTop=0;
}
function closeModal(){modal.hidden=true;$('flowWardrobe').hidden=true}
function focus(element){
  if(!element) return;
  element.focus({preventScroll:true});
  element.scrollIntoView({block:'nearest',inline:'nearest'});
}
function setPrompt(message,p2=false){prompt.textContent=message;prompt.classList.toggle('p2',p2)}
function showDifficulty(){
  setPrompt('Choose the difficulty');
  const row=document.createElement('div');
  row.className='flow-options';
  let current;
  ['Easy','Normal','Hard'].forEach((name,index)=>{
    const choice=button(name,()=>{$('ai').selectedIndex=index;next()},$('ai').selectedIndex===index);
    if($('ai').selectedIndex===index) current=choice;
    row.append(choice);
  });
  const context=isStory()?'Season '+storySeason+(seasonStories[storySeason]?.title?' · '+seasonStories[storySeason].title:''):
    {cpu:'P1 vs CPU',spectate:'CPU vs CPU'}[$('mode').value];
  openModal('Difficulty',[text('p',context),row],'Enter / A: confirm · Esc / B: back');
  focus(current);
}
function summary(){
  const list=document.createElement('div');
  list.className='flow-summary';
  for(const slot of slotOrder()){
    list.append(text('div',slotLabel(slot)+': '+fighterName(slot)+' · '+costumeName(slot),controller(slot)===1?'p2':''));
  }
  if(isStory()||!versus()) list.append(text('div','Difficulty: '+$('ai').value));
  if(!isStory()) list.append(text('div','Arena: '+(chosenArena===null?'Random':arenaCatalog[chosenArena][1])));
  return list;
}
function slotOrder(){return gameMode==='tag'?[0,2,1,3]:isStory()?[0]:[0,1]}
function buildSteps(){
  // Difficulty only matters when a CPU fights, so P1 vs P2 skips it.
  const steps=[{type:'setup'}];
  if(isStory()||!versus()) steps.push({type:'difficulty'});
  for(const slot of slotOrder()) steps.push({type:'pick',slot},{type:'costume',slot});
  if(!isStory()) steps.push({type:'ready'},{type:'arena'});
  steps.push({type:'begin'});
  return steps;
}
function resetSlot(slot){
  selected[slot]=null;
  modeCostumes[gameMode][slot]=null;
  flow.locked.delete(slot);
  flow.randomPick.delete(slot);
}
function go(index){
  // Entering a step undoes every lock from that step onward.
  flow.steps.forEach((entry,i)=>{if(i>=index&&entry.type==='pick') resetSlot(entry.slot)});
  if(index<=flow.steps.findIndex(entry=>entry.type==='ready')||index===0) flow.ready.clear();
  if(index===0) chosenArena=null;
  flow.index=index;
  closeModal();
  const current=step();
  if(current.slot!==undefined) pick=current.slot;
  undo.hidden=current.type!=='pick';
  renderRoster();
  ({setup:showSetup,difficulty:showDifficulty,pick:showPick,costume:showCostume,ready:showReady,arena:showArena,begin:showBegin})[current.type](current);
}
function next(){go(flow.index+1)}
function indexOf(type,slot){return flow.steps.findIndex(entry=>entry.type===type&&(slot===undefined||entry.slot===slot))}
function lastPickIndex(before){
  for(let i=before-1;i>=0;i--) if(flow.steps[i].type==='pick') return i;
  return -1;
}
function back(){
  if(!flow.active||screen!=='select') return false;
  const current=step();
  if(current.type==='setup'){flow.active=false;closeModal();show('menu');return true}
  if(current.type==='costume'){go(flow.index-1);return true}
  if(current.type==='pick'){const previous=lastPickIndex(flow.index);go(previous<0?flow.index-1:previous);return true}
  if(current.type==='difficulty'){go(0);return true}
  if(current.type==='arena'){go(indexOf('ready'));return true}
  if(current.type==='begin'&&!isStory()){go(indexOf('arena'));return true}
  if(current.type==='begin'&&isStory()){go(lastPickIndex(flow.index));return true}
  go(lastPickIndex(flow.index));
  return true;
}

function showSetup(){
  setPrompt('');
  const options=document.createElement('div');
  options.className='flow-options';
  let current;
  if(isStory()){
    for(const season of storySeasonNumbers){
      const title=seasonStories[season]?.title;
      const choice=button('Season '+season+(title?' · '+title:''),()=>{
        storySeason=season;
        updateCampaignButtons();
        flow.steps=buildSteps();
        next();
      },season===storySeason);
      if(season===storySeason) current=choice;
      options.append(choice);
    }
    openModal('Story Mode · Choose a season',[options],'Enter / A: choose · Esc / B: main menu');
  } else {
    for(const [value,label] of [['human','P1 vs P2'],['cpu','P1 vs CPU'],['spectate','CPU vs CPU']]){
      const choice=button(label,()=>{
        $('mode').value=value;
        $('mode').dispatchEvent(new Event('change'));
        flow.steps=buildSteps();
        next();
      },value===$('mode').value);
      if(value===$('mode').value) current=choice;
      options.append(choice);
    }
    openModal((gameMode==='tag'?'Tag Team':'Arcade Mode')+' · Match type',[options],
      'Enter / A: choose · Esc / B: main menu');
  }
  focus(current);
}
function showPick({slot}){
  const who=controller(slot), label=slotLabel(slot);
  const owner=cpuSeats()[slot%2]&&!isStory()?'P'+(who+1)+' picks for '+label:label;
  setPrompt(owner+' · choose a fighter (Esc: undo)',who===1);
  focus(fighterButton(selected[slot])??$('randomFighter'));
}
function fighterButton(index){
  if(index===null) return $('randomFighter');
  return [...$('roster').querySelectorAll('.fighter')].find(el=>el.textContent.trim()===roster[index].name&&!el.disabled)??null;
}
function showCostume({slot}){
  const who=controller(slot);
  setPrompt(slotLabel(slot)+' · choose a costume',who===1);
  openModal(slotLabel(slot)+' · '+fighterName(slot)+' · Costume',[],'Enter / A: lock in · Esc / B: pick another fighter',{wardrobe:true});
  const cards=$('wardrobe');
  focus(cards.querySelector('#cpuCostumeAuto[aria-pressed="true"]:not([hidden])')??
    cards.querySelector('.wardrobe-card[aria-pressed="true"]:not(:disabled)')??
    [...cards.querySelectorAll('.wardrobe-card,#cpuCostumeAuto')].find(el=>!el.disabled&&!el.closest('[hidden]')));
}
function required(){return versus()?[0,1]:[0]}
function showReady(){
  setPrompt('Confirm your picks');
  const status=document.createElement('div');
  status.className='flow-status';
  const paint=()=>status.replaceChildren(...required().map(player=>
    text('span','P'+(player+1)+(flow.ready.has(player)?' ✓ Ready':' · waiting'),flow.ready.has(player)?'ok':'')));
  paint();
  const confirm=button(versus()?'Confirm':'Confirm picks',()=>{
    const player=window.arcadeConfirmPlayer??required().find(seat=>!flow.ready.has(seat));
    if(player===undefined||!required().includes(player)) return;
    flow.ready.add(player);
    paint();
    if(required().every(seat=>flow.ready.has(seat))) next();
  },true);
  confirm.dataset.playerConfirm='';
  openModal(versus()?'Both players confirm':'Ready?',[summary(),status,confirm],
    versus()?'P1: Space / J / pad 1 A · P2: Enter / 1 / pad 2 A · Esc / B: change the last pick':
      'Enter / A: confirm · Esc / B: change the last pick');
  focus(confirm);
}
function showArena(){
  setPrompt('Choose the arena');
  const grid=document.createElement('div');
  grid.className='flow-arenas';
  const random=button('',()=>{chosenArena=null;next()});
  random.append(text('span','?','random-arena'),text('span','Random Arena'));
  grid.append(random);
  let current=random;
  for(const index of normalArenas){
    const [asset,name]=arenaCatalog[index];
    const card=button('',()=>{chosenArena=index;next()});
    const image=document.createElement('img');
    image.alt='';
    image.loading='lazy';
    image.src=stages[index]?.src??arenaImage(asset);
    card.append(image,text('span',name));
    if(index===chosenArena) current=card;
    grid.append(card);
  }
  openModal('Select arena',[grid],'The same arena is used for every round · Enter / A: choose · Esc / B: back');
  focus(current);
}
function resolveRandomPicks(){
  for(const slot of slotOrder()){
    if(selected[slot]!==null) continue;
    const mate=gameMode==='tag'?selected[slot^2]:undefined;
    const pool=playableFighters.filter(index=>index!==mate);
    selected[slot]=pool[Math.floor(Math.random()*pool.length)];
    if(isStory()||!cpuSeats()[slot%2]) modeCostumes[gameMode][slot]=randomCostume(roster[selected[slot]].id,new Set());
  }
}
function showBegin(){
  const story=isStory();
  setPrompt(story?'Begin story?':'Begin battle?');
  const yes=button('Yes',()=>{
    if($('fight').disabled){yes.textContent='Loading fighters…';return}
    flow.active=false;
    closeModal();
    resolveRandomPicks();
    startGame();
  },true);
  const no=button('No',back);
  const row=document.createElement('div');
  row.className='flow-options';
  row.append(yes,no);
  const body=[summary(),row];
  if(story) body.unshift(text('p','Season '+storySeason+(seasonStories[storySeason]?.title?' · '+seasonStories[storySeason].title:'')));
  openModal(story?'Begin Story?':'Begin Battle?',body,'Enter / A: yes · Esc / B: back');
  $('flowBack').parentElement.hidden=true;
  focus(yes);
}

// Locking in: a fighter click moves to the costume popup, a costume click locks the slot.
$('roster').addEventListener('click',event=>{
  const current=step();
  if(!flow.active||current?.type!=='pick'||!event.target.closest('button.fighter')) return;
  if(selected[current.slot]===null){
    flow.randomPick.add(current.slot);
    flow.locked.add(current.slot);
    go(flow.index+2);
  } else next();
});
$('wardrobe').addEventListener('click',event=>{
  const current=step();
  if(!flow.active||current?.type!=='costume'||!event.target.closest('.wardrobe-card,#cpuCostumeAuto')) return;
  flow.locked.add(current.slot);
  next();
});

const baseRender=renderRoster;
renderRoster=function(){
  baseRender();
  if(!flow.active) return;
  // Tag Team also gets a Random choice; a team cannot field the same fighter twice.
  if(gameMode==='tag'&&!$('randomFighter')){
    const random=text('button','','fighter');
    random.id='randomFighter';
    random.setAttribute('aria-pressed',selected[pick]===null);
    random.append(text('span','?','random-portrait'),text('span','Random'));
    random.onclick=()=>{selected[pick]=null;modeCostumes[gameMode][pick]=null;renderRoster()};
    $('heroesRoster').append(random);
  }
  if(gameMode==='tag'){
    const mate=selected[pick^2];
    if(flow.locked.has(pick^2)&&mate!==null){
      for(const card of $('roster').querySelectorAll('.fighter')){
        if(card.textContent.trim()===roster[mate].name) card.disabled=true;
      }
    }
  }
  for(const slot of [0,1,2,3]){
    const tab=$('pick'+slot);
    if(tab.hidden) continue;
    const mark=flow.locked.has(slot)?'✓ ':step()?.slot===slot?'▶ ':'';
    const parts=tab.textContent.split(' · ');
    parts[0]=slotLabel(slot);
    tab.textContent=mark+parts.join(' · ');
  }
};

const baseOpen=openSelection;
openSelection=function(mode){
  baseOpen(mode);
  flow.active=true;
  select.classList.add('flow-on');
  flow.steps=buildSteps();
  flow.locked.clear();
  flow.randomPick.clear();
  flow.ready.clear();
  selected.fill(null);
  modeCostumes[mode].fill(null);
  go(0);
};
window.selectFlow={
  back,
  active:()=>flow.active&&screen==='select',
  label(){
    const current=flow.active&&screen==='select'?step():null;
    if(!current||current.slot===undefined) return '';
    return 'P'+(controller(current.slot)+1);
  }
};
})();
