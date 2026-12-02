// Fighter voices. Attack shouts, pain grunts and knockout cries are recorded voice clips
// (CC0, credited in audio-credits.html), with a personal pitch and tone colour per fighter.
// Super moves are shouted by name with the speech engine.

// kind: male | female | monster | robot | elder.  f0: speaking pitch in Hz.
// growl: rasp amount 0..1.  bend: how much the pitch swoops on a shout.
const voiceProfiles = {
  bryan:{kind:'male',f0:130}, jonneil:{kind:'male',f0:112,growl:.15}, ranelle:{kind:'male',f0:124},
  yokan:{kind:'male',f0:118,growl:.1}, dice:{kind:'male',f0:142}, roj:{kind:'male',f0:126},
  hope:{kind:'male',f0:152}, miguel:{kind:'male',f0:134}, bennedic:{kind:'male',f0:108,growl:.2},
  fallan:{kind:'male',f0:124}, lynne:{kind:'female',f0:228}, clephus:{kind:'male',f0:116},
  karl:{kind:'male',f0:156,growl:.15,bend:1.3}, farrol:{kind:'male',f0:98,growl:.25}, mohammad:{kind:'elder',f0:104},
  denni:{kind:'male',f0:94,growl:.2}, chastity:{kind:'female',f0:246}, alberto:{kind:'male',f0:130},
  aljo:{kind:'male',f0:120}, robin:{kind:'male',f0:118}, carlson:{kind:'male',f0:128,bend:1.2},
  fred:{kind:'male',f0:110,growl:.1}, ivanov:{kind:'robot',f0:140}, lovejoy:{kind:'female',f0:250},
  asmodeus:{kind:'male',f0:96,growl:.45}, gensys:{kind:'robot',f0:118}, enigma:{kind:'monster',f0:92,growl:.5,robot:.4},
  pandemic:{kind:'female',f0:212,growl:.35}, tyrone:{kind:'male',f0:106,growl:.15}, honey:{kind:'female',f0:292,bend:1.3},
  maritess:{kind:'female',f0:222}, arianne:{kind:'female',f0:226,bend:1.15}, kz:{kind:'female',f0:240},
  michelle:{kind:'female',f0:198,growl:.15}, gary:{kind:'male',f0:150}, fernan:{kind:'male',f0:114},
  'roj-demon':{kind:'monster',f0:96,growl:.55}, brayan:{kind:'male',f0:90,growl:.25}, thazar:{kind:'elder',f0:106,growl:.2},
  azazel:{kind:'monster',f0:72,growl:.8}, lour:{kind:'female',f0:230}, ivanna:{kind:'female',f0:236,robot:.25},
  shtrgoi:{kind:'monster',f0:82,growl:.7}, vankov:{kind:'elder',f0:100,growl:.2}, precious:{kind:'female',f0:256},
  clark:{kind:'male',f0:124}, juster:{kind:'male',f0:140,bend:1.5}, jester:{kind:'male',f0:168,bend:1.6},
  berico:{kind:'male',f0:98,growl:.35}, oliquino:{kind:'female',f0:214,growl:.1},
  semmenelin:{kind:'monster',f0:55,growl:1}
};
// Transformed forms sound bigger and rougher than the base fighter.
const formVoices = {
  'tyrone-demon':{kind:'monster',f0:78,growl:.75}, 'bennedic-beast':{kind:'monster',f0:80,growl:.85},
  'enigma-rift':{kind:'monster',f0:80,growl:.6,robot:.5}, 'azazel-beast':{kind:'monster',f0:58,growl:1},
  'gensys-giant':{kind:'robot',f0:84}, 'vankov-mega':{kind:'robot',f0:76}
};


// Recorded clips in assets/audio/voices, grouped by voice actor and by kind of sound.
const voiceClips = {
  'female-1':{attack:3,pain:3}, 'female-2':{attack:3,pain:3}, 'female-3':{attack:3,pain:3}, female:{ko:4},
  'male-1':{attack:5}, 'male-2':{attack:3}, 'male-3':{attack:4}, 'male-4':{attack:3}, male:{pain:5,ko:6},
  monster:{attack:5,pain:2}
};
const voiceBuffers = new Map();
const lastVoiceAt = new WeakMap();
const lastClip = new Map();
const speechVoices = {male:null,female:null};

function voiceProfile(fighter) {
  const form=typeof battleForm==='function'?battleForm(fighter):fighter.id;
  const base=formVoices[form]??voiceProfiles[form]??voiceProfiles[fighter.id]??{kind:'male',f0:125};
  // In a mirror match the second fighter speaks a little higher so the two are easy to tell apart.
  return fighter.alternate?{...base,f0:base.f0*1.08}:base;
}

// Each fighter keeps one voice actor plus a personal pitch and tone colour.
// Actors are dealt out in roster order so each one voices a similar number of fighters. Within an
// actor, fighters are sorted by speaking pitch and spread across a pitch range, and each gets a
// different tone colour, so no two fighters sharing an actor sound the same.
// Voice edits saved from the Database page (tools/database): actor, rate, low, mid, midF, high, tremble,
// level, plus lines {attack|pain|ko|super:{same keys, and speechPitch/speechRate for the live speech fallback}}.
// Written by the QA server; keep it on one line.
const voiceEdits = {};
const voiceActors = new Map();
const voiceStyles = new Map();
const voiceTones = [
  {low:5,mid:-1,high:-3},            // warm, chesty
  {low:-3,mid:3,high:5},             // bright, cutting
  {low:-4,mid:6,midF:1250,high:-1},  // nasal
  {low:0,mid:0,high:0},              // natural
  {low:7,mid:-3,high:-5},            // big and dark
  {low:-6,mid:2,midF:2200,high:3},   // thin, wiry
  {low:3,mid:4,midF:3000,high:1}     // gravelly bite
];
const pitchRange = {male:[.84,1.16], female:[.94,1.06], monster:[.74,.98]};
function assignVoices() {
  if(voiceActors.size||typeof roster==='undefined') return;
  const counts={male:0,female:0}, groups={};
  const join=(actor,id,profile)=>(groups[actor]??=[]).push({id,f0:profile.f0,kind:profile.kind});
  for(const entry of roster){
    const profile=voiceProfiles[entry.id]??{kind:'male',f0:125};
    if(profile.kind==='monster'){voiceActors.set(entry.id,'monster');join('monster',entry.id,profile);continue;}
    const female=profile.kind==='female';
    const actor=female?'female-'+(counts.female++%3+1):'male-'+(counts.male++%4+1);
    voiceActors.set(entry.id,actor);join(actor,entry.id,profile);
  }
  for(const [form,profile] of Object.entries(formVoices)) if(profile.kind==='monster') join('monster',form,profile);
  let toneOffset=0;
  for(const [actor,members] of Object.entries(groups)){
    const [lowest,highest]=pitchRange[actor.startsWith('female')?'female':actor==='monster'?'monster':'male'];
    members.sort((a,b)=>a.f0-b.f0);
    members.forEach((member,i)=>{
      const rate=members.length<2?1:lowest+(highest-lowest)*i/(members.length-1);
      // Neighbours in pitch get tones far apart in the list; women keep their natural tone.
      const tone=actor.startsWith('female')?voiceTones[3]:voiceTones[(i*3+toneOffset)%voiceTones.length];
      voiceStyles.set(member.id,{rate,tone,elder:member.kind==='elder'});
    });
    toneOffset+=2;
  }
}
function voiceActor(fighter,profile) {
  assignVoices();
  const edit=voiceEdits[fighter.id];
  if(edit?.actor) return edit.actor;
  if(profile.kind==='monster') return 'monster';
  return voiceActors.get(fighter.id)??(profile.kind==='female'?'female-1':'male-1');
}
function voiceStyle(fighter,line=null) {
  assignVoices();
  const form=typeof battleForm==='function'?battleForm(fighter):fighter.id;
  let style=voiceStyles.get(form)??voiceStyles.get(fighter.id)??{rate:1,tone:voiceTones[3]};
  const edit=voiceEdits[voiceEdits[form]?form:fighter.id];
  // The fighter's own settings first, then the settings for this one line on top.
  for(const layer of [edit,line&&edit?.lines?.[line]]){
    if(!layer) continue;
    const tone={...style.tone};
    for(const key of ['low','mid','midF','high']) if(layer[key]!==undefined) tone[key]=layer[key];
    style={...style,tone,rate:layer.rate??style.rate,tremble:layer.tremble??style.tremble,level:layer.level??style.level,
      speechPitch:layer.speechPitch??style.speechPitch,speechRate:layer.speechRate??style.speechRate};
  }
  // Transformed forms without a voice of their own sound deeper than the base fighter.
  if(form!==fighter.id&&!voiceStyles.has(form)&&!voiceEdits[form]) return {...style,rate:style.rate*.9};
  return style;
}

function clipName(actor,kind) {
  // Monsters fall back to the male knockout cries.
  if(actor==='monster'&&kind==='ko') actor='male';
  const group=voiceClips[actor]?.[kind]?actor:actor.startsWith('female')?'female':actor.startsWith('male')?'male':actor;
  const count=voiceClips[group]?.[kind];
  if(!count) return null;
  const key=group+'-'+kind, previous=lastClip.get(key)??0;
  const next=count===1?1:(previous+Math.floor(Math.random()*(count-1)))%count+1;
  lastClip.set(key,next);
  return key+'-'+next;
}

// Spoken super names rendered to audio files (Database page). {fighter:{1:{voice,rate,text,rev},2:{...}}}
// Written by the Database server; keep it on one line.
const superClips = {"alberto":{"1":{"voice":"Aman","rate":210,"text":"Crossfire","rev":1795762603},"2":{"voice":"Aman","rate":210,"text":"Mercenary’s Charge","rev":1795762604}},"aljo":{"1":{"voice":"Reed (English (UK))","rate":210,"text":"Oracle Protocol","rev":1795762604},"2":{"voice":"Reed (English (UK))","rate":210,"text":"Checkmate","rev":1795762605}},"arianne":{"1":{"voice":"Shelley (English (US))","rate":210,"text":"Ember March","rev":1795762615},"2":{"voice":"Shelley (English (US))","rate":210,"text":"Solflare","rev":1795762616}},"asmodeus":{"1":{"voice":"Eddy (English (US))","rate":210,"text":"Crown of Cinders","rev":1795762608},"2":{"voice":"Eddy (English (US))","rate":210,"text":"Judgment of the Prince","rev":1795762609}},"azazel":{"1":{"voice":"Daniel","rate":175,"text":"Hellfire Throne","rev":1795762624},"2":{"voice":"Daniel","rate":175,"text":"King’s Inferno","rev":1795762625}},"bennedic":{"1":{"voice":"Rocko (English (UK))","rate":210,"text":"Unleash the Beast","rev":1795762594},"2":{"voice":"Rocko (English (UK))","rate":210,"text":"Cursed Rend","rev":1795762594}},"berico":{"1":{"voice":"Reed (English (UK))","rate":210,"text":"Breach Fault","rev":1795762634},"2":{"voice":"Reed (English (UK))","rate":210,"text":"Sundering Charge","rev":1795762635}},"brayan":{"1":{"voice":"Rocko (English (UK))","rate":210,"text":"Archangel’s Measure","rev":1795762622},"2":{"voice":"Rocko (English (UK))","rate":210,"text":"Choirbreaker","rev":1795762623}},"bryan":{"1":{"voice":"Daniel","rate":200,"text":"Vanguard Spear","rev":1796089166},"2":{"voice":"Daniel","rate":185,"text":"Spearfall","rev":1796089167}},"carlson":{"1":{"voice":"Rocko (English (UK))","rate":210,"text":"Last Rodeo","rev":1795762606},"2":{"voice":"Rocko (English (UK))","rate":210,"text":"High Noon","rev":1795762606}},"chastity":{"1":{"voice":"Karen","rate":210,"text":"Halo of Return","rev":1795762601},"2":{"voice":"Karen","rate":210,"text":"Divine Sigil","rev":1795762602}},"clark":{"1":{"voice":"Rocko (English (US))","rate":210,"text":"Orbital Lock","rev":1795762631},"2":{"voice":"Rocko (English (US))","rate":210,"text":"Orb Barrage","rev":1795762632}},"clephus":{"1":{"voice":"Eddy (English (US))","rate":210,"text":"Sigma Dominion","rev":1795762597},"2":{"voice":"Eddy (English (US))","rate":210,"text":"Nightfall Edict","rev":1795762597}},"denni":{"1":{"voice":"Rishi","rate":210,"text":"Piston Overdrive","rev":1795762600},"2":{"voice":"Rishi","rate":210,"text":"Turbine Breaker","rev":1795762601}},"dice":{"1":{"voice":"Rishi","rate":210,"text":"Shadow Ambush","rev":1795762590},"2":{"voice":"Rishi","rate":210,"text":"Web of Shadows","rev":1795762590}},"enigma":{"1":{"voice":"Rocko (English (US))","rate":175,"text":"Event Horizon","rev":1795762610},"2":{"voice":"Rocko (English (US))","rate":175,"text":"Legeon","rev":1795762610}},"fallan":{"1":{"voice":"Daniel","rate":210,"text":"Apollo’s Answer","rev":1795762595},"2":{"voice":"Daniel","rate":210,"text":"Elemental Eclipse","rev":1795762595}},"farrol":{"1":{"voice":"Rocko (English (US))","rate":210,"text":"Groundbreaker","rev":1795762598},"2":{"voice":"Rocko (English (US))","rate":210,"text":"Seismic Uppercut","rev":1795762599}},"fernan":{"1":{"voice":"Reed (English (UK))","rate":210,"text":"Crescent Draw","rev":1795762620},"2":{"voice":"Reed (English (UK))","rate":210,"text":"Last Watch","rev":1795762620}},"fred":{"1":{"voice":"Daniel","rate":210,"text":"Overclock","rev":1795762607},"2":{"voice":"Daniel","rate":210,"text":"Orb of Clarity","rev":1795762607}},"gary":{"1":{"voice":"Aman","rate":210,"text":"Dead Channel","rev":1795762619},"2":{"voice":"Aman","rate":210,"text":"Root Access","rev":1795762619}},"gensys":{"1":{"voice":"Reed (English (US))","rate":210,"text":"Plate Swarm","rev":1795762609},"2":{"voice":"Reed (English (US))","rate":210,"text":"Harvest Protocol","rev":1795762610}},"honey":{"1":{"voice":"Flo (English (US))","rate":210,"text":"Spirit Ring","rev":1795762614},"2":{"voice":"Flo (English (US))","rate":210,"text":"Wisp Parade","rev":1795762614}},"hope":{"1":{"voice":"Reed (English (UK))","rate":210,"text":"Stolen Nebula","rev":1795762592},"2":{"voice":"Reed (English (UK))","rate":210,"text":"Thief’s Starfall","rev":1795762593}},"ivanna":{"1":{"voice":"Sandy (English (UK))","rate":210,"text":"Shiva Override","rev":1795762627},"2":{"voice":"Sandy (English (UK))","rate":210,"text":"Twin Phase","rev":1795762628}},"ivanov":{"1":{"voice":"Rishi","rate":210,"text":"Phase Collapse","rev":1795762613},"2":{"voice":"Rishi","rate":210,"text":"Echo of Enigma","rev":1795762613}},"jester":{"1":{"voice":"Aman","rate":210,"text":"Blue Bell Toll","rev":1795762633},"2":{"voice":"Aman","rate":210,"text":"Cold Open","rev":1795762634}},"jonneil":{"1":{"voice":"Eddy (English (US))","rate":210,"text":"Thousand Fists of Khan","rev":1795762587},"2":{"voice":"Eddy (English (US))","rate":210,"text":"Khan’s Riddle","rev":1795762588}},"juster":{"1":{"voice":"Rishi","rate":210,"text":"Crimson Curtain","rev":1795762632},"2":{"voice":"Rishi","rate":210,"text":"Final Encore","rev":1795762633}},"karl":{"1":{"voice":"Reed (English (US))","rate":210,"text":"Razor Rush","rev":1795762598},"2":{"voice":"Reed (English (US))","rate":210,"text":"Genesis Fracture","rev":1795762598}},"kz":{"1":{"voice":"Tara","rate":210,"text":"Turning Tide","rev":1795762616},"2":{"voice":"Tara","rate":210,"text":"Undertow","rev":1795762617}},"lour":{"1":{"voice":"Shelley (English (UK))","rate":210,"text":"Divine Will","rev":1795762627},"2":{"voice":"Shelley (English (UK))","rate":210,"text":"Restorative Light","rev":1795762627}},"lovejoy":{"1":{"voice":"Moira","rate":210,"text":"Zero-Day","rev":1795762608},"2":{"voice":"Moira","rate":210,"text":"Hard Reset","rev":1795762608}},"lynne":{"1":{"voice":"Samantha","rate":210,"text":"Final Deal","rev":1795762596},"2":{"voice":"Samantha","rate":210,"text":"Royal Flush","rev":1795762596}},"maritess":{"1":{"voice":"Sandy (English (US))","rate":210,"text":"Frost Shrine","rev":1795762614},"2":{"voice":"Sandy (English (US))","rate":210,"text":"Whiteout","rev":1795762615}},"michelle":{"1":{"voice":"Flo (English (UK))","rate":210,"text":"Fault Line","rev":1795762618},"2":{"voice":"Flo (English (UK))","rate":210,"text":"Mountain’s Fist","rev":1795762618}},"miguel":{"1":{"voice":"Eddy (English (UK))","rate":210,"text":"Ranger Strike","rev":1795762593},"2":{"voice":"Eddy (English (UK))","rate":210,"text":"Arrowstorm","rev":1795762594}},"mohammad":{"1":{"voice":"Grandpa (English (US))","rate":185,"text":"Seal of the Breach","rev":1795762599},"2":{"voice":"Grandpa (English (US))","rate":185,"text":"Warding Storm","rev":1795762600}},"oliquino":{"1":{"voice":"Karen","rate":210,"text":"Lost Thread","rev":1795762635},"2":{"voice":"Karen","rate":210,"text":"Distant Lullaby","rev":1795762636}},"pandemic":{"1":{"voice":"Tessa","rate":210,"text":"Hive Bloom","rev":1795762611},"2":{"voice":"Tessa","rate":210,"text":"Shell Eruption","rev":1795762612}},"precious":{"1":{"voice":"Samantha","rate":210,"text":"Eye of the Gale","rev":1795762630},"2":{"voice":"Samantha","rate":210,"text":"Skyward Gust","rev":1795762631}},"ranelle":{"1":{"voice":"Reed (English (US))","rate":210,"text":"Skyblender Strike","rev":1795762588},"2":{"voice":"Reed (English (US))","rate":210,"text":"Thunder Salvo","rev":1795762588}},"robin":{"1":{"voice":"Eddy (English (UK))","rate":210,"text":"Sevenfold Gate","rev":1795762605},"2":{"voice":"Eddy (English (UK))","rate":210,"text":"Sage’s Prism","rev":1795762605}},"roj":{"1":{"voice":"Aman","rate":210,"text":"Dawnbreaker","rev":1795762591},"2":{"voice":"Aman","rate":210,"text":"Cathedral Light","rev":1795762592}},"roj-demon":{"1":{"voice":"Eddy (English (UK))","rate":175,"text":"Black Refrain","rev":1795762621},"2":{"voice":"Eddy (English (UK))","rate":175,"text":"Ashen Requiem","rev":1795762622}},"shtrgoi":{"1":{"voice":"Reed (English (US))","rate":175,"text":"Bloodline","rev":1795762628},"2":{"voice":"Reed (English (US))","rate":175,"text":"First Hunt","rev":1795762629}},"thazar":{"1":{"voice":"Grandpa (English (US))","rate":185,"text":"Vessel Rite","rev":1795762623},"2":{"voice":"Grandpa (English (US))","rate":185,"text":"Final Offering","rev":1795762624}},"tyrone":{"1":{"voice":"Eddy (English (US))","rate":210,"text":"Gate of Hades","rev":1795762626},"2":{"voice":"Eddy (English (US))","rate":210,"text":"Thirteen Pillars","rev":1795762626}},"vankov":{"1":{"voice":"Grandpa (English (US))","rate":185,"text":"Father’s Call","rev":1795762629},"2":{"voice":"Grandpa (English (US))","rate":185,"text":"Sync Lock","rev":1795762630}},"yokan":{"1":{"voice":"Rocko (English (US))","rate":210,"text":"Frozen Heart","rev":1795762589},"2":{"voice":"Rocko (English (US))","rate":210,"text":"Glacial Divide","rev":1795762589}}};
function superClipName(id,slot) {
  const clip=superClips[id]?.[slot];
  return clip?'supers/'+id+'-'+slot+'|'+(clip.rev??0):null;
}
function loadVoiceClip(name) {
  if(!voiceBuffers.has(name)){
    const [file,rev]=name.split('|');
    voiceBuffers.set(name,fetch('assets/audio/voices/'+file+'.m4a'+(rev?'?rev='+rev:''))
      .then(response=>{if(!response.ok) throw new Error(name);return response.arrayBuffer();})
      .then(data=>audio.decodeAudioData(data)).catch(()=>null));
  }
  return voiceBuffers.get(name);
}
function preloadVoiceClips() {
  if(!audio) return;
  for(const [group,kinds] of Object.entries(voiceClips))
    for(const [kind,count] of Object.entries(kinds))
      for(let i=1;i<=count;i++) loadVoiceClip(group+'-'+kind+'-'+i);
  for(const [id,slots] of Object.entries(superClips)) for(const slot of Object.keys(slots)) loadVoiceClip(superClipName(id,slot));
}

function voiceReady() {
  return audio&&audio.state==='running'&&effectsGain&&prefs.effects>0;
}

function playVoice(fighter,kind,{level=1,rateScale=1,line=kind,clip=null}={}) {
  if(!voiceReady()) return;
  const profile=voiceProfile(fighter);
  const name=clip??clipName(voiceActor(fighter,profile),kind);
  if(!name) return;
  const requested=audio.currentTime;
  loadVoiceClip(name).then(buffer=>{
    // Skip a clip that finished loading too late to match the action.
    if(!buffer||audio.currentTime-requested>(clip?.4:.15)) return;
    playVoiceBuffer(fighter,buffer,{level,rateScale,line});
  });
}
// Play a decoded clip with the fighter's pitch, tone colour, tremble and loudness for this line.
function playVoiceBuffer(fighter,buffer,{level=1,rateScale=1,line=null}={}) {
  if(!voiceReady()) return;
  const style=voiceStyle(fighter,line);
  // In a mirror match the second fighter speaks a little higher so the two are easy to tell apart.
  const rate=style.rate*(fighter.alternate?1.06:1);
  {
    const source=audio.createBufferSource();
    source.buffer=buffer;
    source.playbackRate.value=rate*rateScale*(.99+Math.random()*.02);
    let chain=source;
    // Personal tone colour: chest, a mid band and treble.
    const {low,mid,midF=1800,high}=style.tone;
    for(const [type,frequency,gainDb] of [['lowshelf',220,low],['peaking',midF,mid],['highshelf',4200,high]]){
      if(!gainDb) continue;
      const filter=audio.createBiquadFilter();
      filter.type=type;filter.frequency.value=frequency;filter.gain.value=gainDb;
      if(type==='peaking') filter.Q.value=1.1;
      chain=chain.connect(filter);
    }
    const gain=audio.createGain();
    gain.gain.value=.7*level*(style.level??(style.tone.low>4?.85:1));
    chain=chain.connect(gain);
    // Elders get a slight waver.
    const tremble=style.tremble??(style.elder?.12:0);
    if(tremble>0){
      const wobble=audio.createOscillator(), depth=audio.createGain();
      wobble.frequency.value=6.5;depth.gain.value=tremble*gain.gain.value;
      wobble.connect(depth).connect(gain.gain);
      wobble.start();wobble.stop(audio.currentTime+buffer.duration/source.playbackRate.value+.1);
    }
    const pan=audio.createStereoPanner?.();
    if(pan){pan.pan.value=Math.max(-.7,Math.min(.7,(fighter.x-480)/480));chain=chain.connect(pan);}
    chain.connect(effectsGain);
    source.start();
  }
}

function canVoice(fighter,gap) {
  const last=lastVoiceAt.get(fighter)??-Infinity;
  if(tick-last<gap) return false;
  lastVoiceAt.set(fighter,tick);
  return true;
}

// Light jabs shout less often so rapid strings don't get noisy.
const attackShoutChance = {lp:.15,lk:.15,mp:.35,mk:.35,hp:.7,hk:.7,throw:.5};
function voiceAttack(fighter,move) {
  if(Math.random()>(attackShoutChance[move.type]??.35)||!canVoice(fighter,24)) return;
  const light=move.type==='lp'||move.type==='lk';
  const medium=move.type==='mp'||move.type==='mk';
  playVoice(fighter,'attack',{level:light?.75:medium?.9:1});
}

function voicePain(fighter,amount,type) {
  const heavy=type==='super'||amount>=12;
  if(!heavy&&Math.random()<.4) return;
  if(!canVoice(fighter,heavy?6:22)) return;
  playVoice(fighter,'pain',{level:heavy?1:.8});
}

function voiceKO(fighter) {
  lastVoiceAt.set(fighter,tick);
  playVoice(fighter,'ko',{level:1.2});
}

// Super names use only natural-sounding system voices. Each grunt actor is paired with one
// speaking voice, so a fighter's battle cry and super name come from the same "person".
const naturalSpeech = {
  male:['Daniel','Google UK English Male','Rishi','Microsoft Guy','Microsoft Ryan','Microsoft Christopher','Microsoft David','Microsoft Mark','Arthur','Oliver'],
  female:['Samantha','Karen','Moira','Tessa','Google UK English Female','Google US English','Microsoft Aria','Microsoft Jenny','Microsoft Sonia','Microsoft Zira','Serena','Fiona']
};
// Which natural voice (by position in the lists above, after filtering) each grunt actor uses,
// and how that actor's voice sits: higher or lower than the voice's normal pitch.
const actorSpeech = {
  'male-1':{gender:'male',slot:0,pitch:1.04}, 'male-2':{gender:'male',slot:1,pitch:1.04},
  'male-3':{gender:'male',slot:2,pitch:1}, 'male-4':{gender:'male',slot:1,pitch:.88},
  'female-1':{gender:'female',slot:0,pitch:1.1}, 'female-2':{gender:'female',slot:1,pitch:1.08},
  'female-3':{gender:'female',slot:2,pitch:1.05}, monster:{gender:'male',slot:0,pitch:.72}
};
function pickSpeechVoices() {
  const voices=(globalThis.speechSynthesis?.getVoices?.()??[]).filter(voice=>/^en[-_]/i.test(voice.lang));
  for(const gender of ['male','female']){
    speechVoices[gender]=naturalSpeech[gender]
      .map(name=>voices.find(voice=>voice.name===name||voice.name.startsWith(name+' ')))
      .filter(Boolean);
  }
  speechVoices.any=voices;
}
if(globalThis.speechSynthesis){
  pickSpeechVoices();
  speechSynthesis.addEventListener?.('voiceschanged',pickSpeechVoices);
}
function fighterSpeech(fighter,profile) {
  const actor=voiceActor(fighter,profile), plan=actorSpeech[actor]??actorSpeech['male-1'];
  const pool=speechVoices[plan.gender]?.length?speechVoices[plan.gender]:speechVoices.any??[];
  const voice=pool.length?pool[plan.slot%pool.length]:null;
  // Small personal shift from the fighter's speaking pitch, plus a lift for a shouted delivery.
    const personal=Math.max(-.25,Math.min(.25,(voiceStyle(fighter).rate-1)*1.4));
  const elder=profile.kind==='elder'?-.1:0;
  const style=voiceStyle(fighter,'super');
  const pitch=style.speechPitch??Math.max(.6,Math.min(1.4,plan.pitch+personal+elder+.06));
  const rate=style.speechRate??(profile.kind==='monster'||profile.kind==='elder'?1.05:1.22);
  return {voice,pitch,rate};
}

// The fighter shouts the super's name while casting it, in their own voice.
function voiceSuper(fighter,name,slot=1) {
  lastVoiceAt.set(fighter,tick);
  const profile=voiceProfile(fighter);
  // A rendered super-name clip is used like any other voice clip.
  const form=typeof battleForm==='function'?battleForm(fighter):fighter.id;
  const clip=superClipName(form,slot)??superClipName(fighter.id,slot)??(slot===3?superClipName(fighter.id,1):null);
  if(clip){playVoice(fighter,'attack',{level:1.1,line:'super',clip});return;}
  playVoice(fighter,'attack',{level:1,line:'super'});
  const synth=globalThis.speechSynthesis;
  if(!synth||typeof SpeechSynthesisUtterance!=='function'||prefs.effects===0) return;
  const {voice,pitch,rate}=fighterSpeech(fighter,profile);
  // A trailing exclamation makes the speech engine deliver the name as a shout.
  const line=new SpeechSynthesisUtterance(name.replace(/[.!]*$/,'!'));
  if(voice){line.voice=voice;line.lang=voice.lang;}
  line.pitch=pitch;
  line.rate=rate;
  line.volume=1;
  synth.cancel();
  synth.speak(line);
}
