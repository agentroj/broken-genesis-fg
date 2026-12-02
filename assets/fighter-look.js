// Keep look-alike fighters apart and portraits in proportion without editing the art files.

// Recolor one fighter of each look-alike pair at load time. Only saturated pixels inside the
// hue band change, so skin, hair highlights and metal trim keep their original colors.
// Bands wrap around 360 (from > to means the band crosses red).
const fighterTints = {
  // Fallan's violet robes and flame turn royal blue; Enigma keeps the violet.
  fallan:{forms:['fallan'],from:238,to:322,minSaturation:.12,shift:-42},
  // Bryan's crimson coat lining and shirt turn steel blue; Roj keeps the red.
  bryan:{forms:['bryan'],from:332,to:14,minSaturation:.32,maxLightness:.62,hue:206},
  // Vankov's crimson coat lines turn amber; Tyrone keeps the crimson.
  vankov:{forms:['vankov','vankov-mega'],from:330,to:16,minSaturation:.34,shift:30}
};

// Character edits saved from the Database page (tools/database). Each fighter may set accent,
// color, tint (null removes the built-in recolor), stats {speed,power,reach,maxHp,artHeight},
// projectile {shape,color}, effects [super 1 effect, super 2 effect], costumeScales {slot:size}
// and poseScales {'pose/form' or 'fighter/costume/pose':size} for single animation poses.
// Written by the Database server; keep it on one line.
const fighterLookEdits = {"alma":{"poseScales":{"walk-pass/alma":1.0,"walk-back/alma":0.932,"guard/alma":0.895,"jump/alma":0.803,"fall/alma":0.959,"hit/alma":0.827,"lk/alma":0.616,"mk/alma":0.932,"hk/alma":0.976,"low/alma":0.694,"heavy/alma":0.847,"cast/alma":0.973,"super/alma":0.912,"win/alma":1.01,"loss/alma":0.684}},"barvo":{"poseScales":{"walk-pass/barvo":1.0,"walk-back/barvo":0.979,"guard/barvo":1.02,"jump/barvo":0.844,"fall/barvo":0.98,"hit/barvo":0.91,"lk/barvo":0.649,"mk/barvo":0.955,"hk/barvo":0.972,"low/barvo":0.653,"heavy/barvo":0.76,"cast/barvo":1.007,"super/barvo":0.858,"win/barvo":1.003,"loss/barvo":0.701}},"bonghwa":{"poseScales":{"walk-pass/bonghwa":1.0,"walk-back/bonghwa":0.952,"guard/bonghwa":0.918,"jump/bonghwa":0.697,"fall/bonghwa":0.925,"hit/bonghwa":0.871,"lk/bonghwa":0.602,"mk/bonghwa":0.915,"hk/bonghwa":0.973,"low/bonghwa":0.588,"heavy/bonghwa":0.76,"cast/bonghwa":0.963,"super/bonghwa":0.84,"win/bonghwa":1.01,"loss/bonghwa":0.629}},"bryan":{"accent":"#c9d2e0","color":"#384357","stats":{"speed":3.4,"power":1,"reach":116,"maxHp":100,"artHeight":206},"tint":{"from":332,"to":14,"shift":-40,"minSaturation":0.32,"maxLightness":0.62,"hue":206},"effects":["","driver"],"poseScales":{"loss/bryan":0.7}},"cezar":{"poseScales":{"walk-pass/cezar":1.0,"walk-back/cezar":0.925,"guard/cezar":0.959,"jump/cezar":0.788,"fall/cezar":0.98,"hit/cezar":0.829,"lk/cezar":0.634,"mk/cezar":0.945,"hk/cezar":0.952,"low/cezar":0.562,"heavy/cezar":0.76,"cast/cezar":0.986,"super/cezar":0.904,"win/cezar":1.041,"loss/cezar":0.668}},"devi":{"poseScales":{"walk-pass/devi":1.0,"walk-back/devi":0.923,"jump/devi":0.779,"fall/devi":0.97,"hit/devi":0.893,"lk/devi":0.548,"mk/devi":0.936,"hk/devi":0.936,"low/devi":0.579,"heavy/devi":0.76,"cast/devi":0.953,"super/devi":0.893,"win/devi":1.017,"loss/devi":0.652}},"dice":{"accent":"#9b8cff","color":"#24263d","stats":{"speed":3.7,"power":1,"reach":128,"maxHp":100,"artHeight":206},"projectile":{"shape":"shadow","color":"#ba8aff"},"effects":["","shadowWeb"],"poseScales":{"loss/dice":0.64,"walk-front/dice":0.98,"walk-back/dice":1.02,"guard/dice":0.83}},"galema":{"poseScales":{"idle/galema":1.004,"walk-front/galema":0.968,"walk-pass/galema":1.0,"walk-back/galema":0.973,"guard/galema":0.966,"jump/galema":0.868,"fall/galema":0.98,"hit/galema":0.888,"lk/galema":0.603,"mk/galema":0.973,"hk/galema":0.963,"low/galema":0.614,"strike/galema":0.86,"heavy/galema":0.814,"release/galema":0.82,"cast/galema":1.014,"super/galema":0.98,"win/galema":1.024,"loss/galema":0.614}},"geronimo":{"poseScales":{"walk-pass/geronimo":1.0,"walk-back/geronimo":0.943,"guard/geronimo":0.919,"jump/geronimo":0.761,"fall/geronimo":0.933,"hit/geronimo":0.896,"lk/geronimo":0.593,"mk/geronimo":0.956,"hk/geronimo":0.943,"low/geronimo":0.55,"heavy/geronimo":0.761,"cast/geronimo":0.99,"super/geronimo":0.84,"win/geronimo":1.003,"loss/geronimo":0.626}},"inigo":{"poseScales":{"walk-pass/inigo":1.01,"walk-back/inigo":1.0,"guard/inigo":0.966,"jump/inigo":0.808,"fall/inigo":0.963,"hit/inigo":0.889,"lk/inigo":0.636,"mk/inigo":0.98,"hk/inigo":0.99,"low/inigo":0.667,"heavy/inigo":0.801,"cast/inigo":0.963,"super/inigo":0.916,"win/inigo":0.99,"loss/inigo":0.714}},"joe-ram":{"poseScales":{"walk-pass/joe-ram":1.0,"walk-back/joe-ram":0.935,"guard/joe-ram":0.931,"jump/joe-ram":0.818,"fall/joe-ram":0.935,"hit/joe-ram":0.876,"lk/joe-ram":0.636,"mk/joe-ram":0.955,"hk/joe-ram":0.983,"low/joe-ram":0.612,"heavy/joe-ram":0.804,"cast/joe-ram":0.993,"super/joe-ram":0.84,"win/joe-ram":1.01,"loss/joe-ram":0.629}},"jonneil":{"accent":"#d7c08b","color":"#5c7b62","stats":{"speed":2.9,"power":1.35,"reach":110,"maxHp":100,"artHeight":206},"effects":["","burst"],"poseScales":{"loss/jonneil":0.57,"hk/jonneil":0.86,"lk/jonneil":0.73,"mk/jonneil":0.87}},"kel":{"poseScales":{"walk-pass/kel":1.0,"walk-back/kel":0.938,"guard/kel":0.958,"jump/kel":0.799,"fall/kel":0.965,"hit/kel":0.893,"lk/kel":0.599,"mk/kel":0.924,"hk/kel":0.938,"low/kel":0.592,"heavy/kel":0.761,"cast/kel":0.976,"super/kel":0.84,"win/kel":1.021,"loss/kel":0.685}},"kive":{"poseScales":{"walk-pass/kive":1.0,"walk-back/kive":0.96,"guard/kive":0.95,"jump/kive":0.766,"fall/kive":0.98,"hit/kive":0.861,"lk/kive":0.73,"mk/kive":0.964,"hk/kive":0.99,"low/kive":0.644,"heavy/kive":0.809,"cast/kive":0.95,"super/kive":0.941,"win/kive":1.0,"loss/kive":0.627}},"nel":{"poseScales":{"super/nel":0.988,"win/nel":1.0,"loss/nel":0.675,"idle/nel":1.003,"walk-front/nel":0.946,"walk-pass/nel":1.0,"walk-back/nel":0.949,"guard/nel":0.949,"jump/nel":0.794,"fall/nel":0.936,"hit/nel":0.892,"lk/nel":0.615,"mk/nel":0.919,"hk/nel":0.922,"low/nel":0.777,"strike/nel":0.889,"heavy/nel":0.76,"release/nel":0.939,"cast/nel":1.034}},"ranelle":{"accent":"#d8e2c5","color":"#9c7447","stats":{"speed":3.5,"power":1.05,"reach":120,"maxHp":100,"artHeight":206},"projectile":{"shape":"bullet","color":"#ffe29a"},"effects":["","burst"],"poseScales":{"loss/ranelle":0.63,"lk/ranelle":0.63}},"roma":{"poseScales":{"walk-pass/roma":1.0,"walk-back/roma":0.977,"guard/roma":0.993,"jump/roma":0.748,"fall/roma":0.93,"hit/roma":0.914,"lk/roma":0.598,"mk/roma":1.0,"hk/roma":0.93,"low/roma":0.611,"heavy/roma":0.76,"cast/roma":1.007,"super/roma":0.844,"win/roma":1.0,"loss/roma":0.654}},"shemaiah":{"poseScales":{"walk-pass/shemaiah":1.017,"walk-back/shemaiah":0.976,"guard/shemaiah":0.935,"jump/shemaiah":0.757,"fall/shemaiah":0.976,"hit/shemaiah":0.87,"lk/shemaiah":0.606,"mk/shemaiah":0.973,"hk/shemaiah":0.955,"low/shemaiah":0.637,"heavy/shemaiah":0.818,"cast/shemaiah":1.003,"super/shemaiah":0.86,"win/shemaiah":1.0,"loss/shemaiah":0.705}},"stips":{"poseScales":{"walk-pass/stips":1.0,"walk-back/stips":0.959,"guard/stips":0.962,"jump/stips":0.825,"fall/stips":0.98,"hit/stips":0.904,"lk/stips":0.595,"mk/stips":0.973,"hk/stips":0.966,"low/stips":0.55,"heavy/stips":0.79,"cast/stips":0.966,"super/stips":0.876,"win/stips":1.014,"loss/stips":0.711}},"sugi":{"poseScales":{"idle/sugi":1.007,"walk-front/sugi":0.968,"walk-pass/sugi":1.0,"walk-back/sugi":0.961,"guard/sugi":0.968,"jump/sugi":0.797,"fall/sugi":0.932,"hit/sugi":0.9,"lk/sugi":0.662,"mk/sugi":1.0,"hk/sugi":1.007,"low/sugi":0.669,"strike/sugi":0.968,"heavy/sugi":0.851,"release/sugi":0.957,"cast/sugi":1.007,"super/sugi":0.862,"win/sugi":1.0,"loss/sugi":0.722}},"xander":{"poseScales":{"walk-pass/xander":1.003,"walk-back/xander":0.959,"guard/xander":0.946,"jump/xander":0.895,"fall/xander":0.915,"hit/xander":0.831,"lk/xander":0.492,"mk/xander":0.922,"hk/xander":0.908,"low/xander":0.55,"heavy/xander":0.76,"cast/xander":0.905,"super/xander":0.84,"win/xander":1.0,"loss/xander":0.617}},"yogi":{"poseScales":{"walk-pass/yogi":1.011,"walk-back/yogi":0.943,"guard/yogi":0.947,"jump/yogi":0.83,"fall/yogi":0.943,"hit/yogi":0.823,"lk/yogi":0.578,"mk/yogi":0.947,"hk/yogi":0.933,"low/yogi":0.635,"heavy/yogi":0.76,"cast/yogi":0.965,"super/yogi":0.922,"win/yogi":1.0,"loss/yogi":0.638}},"yokan":{"accent":"#d8e6ff","color":"#7a4b62","stats":{"speed":3.2,"power":1.25,"reach":132,"maxHp":100,"artHeight":206},"effects":["","rift"],"poseScales":{"win/yokan":1.2,"loss/yokan":0.64}}};

function inHueBand(hue,from,to) {
  return from<=to?hue>=from&&hue<=to:hue>=from||hue<=to;
}

function tintSprite(sprite,tint) {
  if(!sprite||sprite.tinted) return;
  const pen=sprite.image.getContext('2d',{willReadFrequently:true});
  const frame=pen.getImageData(sprite.x,sprite.y,sprite.w,sprite.h), pixels=frame.data;
  // Keep the untouched pixels so the QA page can preview other tints.
  sprite.original=new ImageData(new Uint8ClampedArray(pixels),sprite.w,sprite.h);
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<8) continue;
    const r=pixels[i]/255, g=pixels[i+1]/255, b=pixels[i+2]/255;
    const max=Math.max(r,g,b), min=Math.min(r,g,b), delta=max-min;
    if(!delta) continue;
    const lightness=(max+min)/2;
    const saturation=delta/(1-Math.abs(2*lightness-1));
    if(saturation<tint.minSaturation||lightness>(tint.maxLightness??1)) continue;
    let hue=max===r?((g-b)/delta)%6:max===g?(b-r)/delta+2:(r-g)/delta+4;
    hue=(hue*60+360)%360;
    if(!inHueBand(hue,tint.from,tint.to)) continue;
    hue=((tint.hue??hue+tint.shift)%360+360)%360;
    const chroma=(1-Math.abs(2*lightness-1))*saturation;
    const x=chroma*(1-Math.abs((hue/60)%2-1)), m=lightness-chroma/2;
    const [nr,ng,nb]=hue<60?[chroma,x,0]:hue<120?[x,chroma,0]:hue<180?[0,chroma,x]:
      hue<240?[0,x,chroma]:hue<300?[x,0,chroma]:[chroma,0,x];
    pixels[i]=Math.round((nr+m)*255);
    pixels[i+1]=Math.round((ng+m)*255);
    pixels[i+2]=Math.round((nb+m)*255);
  }
  pen.putImageData(frame,sprite.x,sprite.y);
  sprite.tinted=true;
}

// Run once after the roster, action and punch art have loaded and before mirror palettes are built.
function applyFighterTints(rosterSprites) {
  for(const [id,edit] of Object.entries(fighterLookEdits)){
    const entry=roster.find(fighter=>fighter.id===id);
    if(entry&&edit.accent) entry.accent=edit.accent;
    if(entry&&edit.color) entry.color=edit.color;
    if(entry&&edit.stats) Object.assign(entry,edit.stats);
    if(edit.projectile&&projectilesByFighter[id]) Object.assign(projectilesByFighter[id],edit.projectile);
    edit.effects?.forEach((effect,slot)=>{
      const skill=slot===0?signatureSupers[id]:secondSupers[id];
      if(effect&&skill) skill.effect=effect;
    });
    for(const [key,scale] of Object.entries(edit.poseScales??{})){
      const frame=actionFrames.get(key);
      if(frame) frame.poseScale=scale;
    }
    if(edit.tint===null) delete fighterTints[id];
    else if(edit.tint) fighterTints[id]={...fighterTints[id],...edit.tint,forms:fighterTints[id]?.forms??[id]};
  }
  for(const [id,tint] of Object.entries(fighterTints)){
    const index=roster.findIndex(entry=>entry.id===id);
    if(index>=0) tintSprite(rosterSprites[index],tint);
    for(const [key,sprite] of actionFrames){
      if(key.split('/').some(part=>tint.forms.includes(part))) tintSprite(sprite,tint);
    }
    for(const [key,sprite] of punchFrames){
      if(tint.forms.some(form=>key===form||key.startsWith(form+'-')&&illustratedPunchSets.has(form))) tintSprite(sprite,tint);
    }
  }
}

// Portraits fit their frame, so scale them by the same artHeight ratio the battle uses.
// Fighters drawn taller than the default (bosses, Lynne, Ivanna) keep filling the frame.
function portraitScale(id) {
  const entry=roster.find(fighter=>fighter.id===id);
  return Math.min(1,(entry?.artHeight??206)/206);
}

// Copy a sprite onto its own canvas so a new character can be recolored without touching the original.
function cloneArt(sprite) {
  const image=document.createElement('canvas');
  image.width=sprite.w;image.height=sprite.h;
  image.getContext('2d',{willReadFrequently:true}).drawImage(sprite.image,sprite.x,sprite.y,sprite.w,sprite.h,0,0,sprite.w,sprite.h);
  return {...sprite,image,x:0,y:0,tinted:false,original:undefined};
}

// New characters built on an existing fighter's art reuse every action pose of that fighter.
function aliasCustomActionFrames() {
  for(const {id,art} of roster){
    if(!art) continue;
    for(const [key,sprite] of [...actionFrames]){
      if(key.endsWith('/'+art)) actionFrames.set(key.slice(0,-art.length)+id,cloneArt(sprite));
    }
  }
}

// Costumes of new characters are colour variants drawn with a canvas filter.
const customCostumes=new Map(customFighters.map(fighter=>[fighter.id,fighter.costumes??[]]));
function customCostumeFilter(fighter) {
  const costume=customCostumes.get(fighter.id)?.[fighter.costume??0];
  if(!costume||(!costume.hue&&(costume.saturate??1)===1&&(costume.brightness??1)===1)) return null;
  return `hue-rotate(${costume.hue??0}deg) saturate(${costume.saturate??1}) brightness(${costume.brightness??1})`;
}

// Each costume can be drawn a little larger or smaller (Database page: costume size).
function costumeScale(fighter) {
  const slot=fighter.costume??0;
  const custom=customCostumes.get(fighter.id)?.[slot]?.scale;
  return custom??fighterLookEdits[fighter.id]?.costumeScales?.[slot]??1;
}

// Characters made from uploaded art can have an uploaded PNG for any pose
// (assets/custom/<id>/<pose>.png). Poses without one are animated from the standing art.
const customPoseNames=['idle','walk-front','walk-pass','walk-back','guard','jump','fall','hit','lk','mk','hk','strike','low','heavy','release','cast','super','win','loss'];
function loadCustomPoses() {
  return Promise.all(customFighters.flatMap(fighter=>(fighter.poses??[]).map(pose=>
    loadImage('assets/custom/'+fighter.id+'/'+pose+'.png?rev='+(fighter.rev??0)).then(image=>{
      const sprite=standaloneSprite(image);
      groundedSprite(sprite,pose==='lk'?.075:.16);
      actionFrames.set(pose+'/'+fighter.id,sprite);
    }).catch(()=>{}))));
}
