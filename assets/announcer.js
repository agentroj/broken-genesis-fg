// Round countdown (3, 2, 1, FIGHT!) and a spoken announcer using the browser's speech engine.

const countdownSeconds = 3;
const roundCallMs = 1300;
const fightBannerMs = 750;
let fightBannerAt = -Infinity;
let announcerVoice = null;

function pickAnnouncerVoice() {
  const voices=globalThis.speechSynthesis?.getVoices?.()??[];
  const english=voices.filter(voice=>/^en[-_]/i.test(voice.lang));
  // Prefer bright, punchy voices; the pitch and rate below push them into hype-announcer range.
  const preferred=['Google US English','Samantha','Microsoft Aria','Microsoft Jenny','Karen','Tessa','Moira',
    'Google UK English Female','Daniel','Microsoft Guy'];
  announcerVoice=preferred.map(name=>english.find(voice=>voice.name.includes(name))).find(Boolean)??english[0]??null;
}
if(globalThis.speechSynthesis){
  pickAnnouncerVoice();
  speechSynthesis.addEventListener?.('voiceschanged',pickAnnouncerVoice);
}

function announce(text,{rate=1.18,pitch=1.45,interrupt=true}={}) {
  const synth=globalThis.speechSynthesis;
  if(!synth||typeof SpeechSynthesisUtterance!=='function'||prefs.effects===0) return;
  if(interrupt) synth.cancel();
  const line=new SpeechSynthesisUtterance(text);
  if(announcerVoice) line.voice=announcerVoice;
  line.lang=announcerVoice?.lang??'en-US';
  line.rate=rate;
  line.pitch=pitch;
  line.volume=Math.min(1,.35+prefs.effects/100);
  synth.speak(line);
}

const spokenNumbers=['one','two','three','four','five','six','seven','eight','nine'];
// The final round is only the one whose winner takes the match: the scores are level
// (1:1, 2:2...) going into the last scheduled round. At 1:0 a loss just forces another round.
function isFinalRound() {
  if(!match||match.round<2||match.round<match.total) return false;
  const [p1,p2]=match.score;
  return p1===p2;
}
function roundTitle() {
  return isFinalRound()?'FINAL ROUND':'ROUND '+(match?.round??1);
}
function roundCall() {
  return isFinalRound()?'Final round!':'Round '+(spokenNumbers[(match?.round??1)-1]??match.round)+'!';
}

// Call the round, count down from three, then start the fight.
function startCountdown(onDone) {
  let spoken=null;
  interlude={duration:roundCallMs+countdownSeconds*1000,elapsed:0,countdown:true,
    onTick(elapsed){
      const step=elapsed<roundCallMs?'round':countdownSeconds-Math.floor((elapsed-roundCallMs)/1000);
      if(step===spoken||step===0) return;
      spoken=step;
      if(step==='round') announce(roundCall(),{rate:1.12,pitch:1.5});
      else announce(['One!','Two!','Three!'][step-1],{rate:1.25,pitch:1.55});
    },
    onDone(){
      fightBannerAt=battleVisualTime;
      announce('Fight!',{rate:1.3,pitch:1.7});
      sfx('impact');
      shake=Math.max(shake,4);
      onDone();
    }};
}

function drawBannerText(text,scale,alpha,fill,glow,size=150) {
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.translate(480,250);
  ctx.scale(scale,scale);
  ctx.font='900 '+size+'px "Cinzel Decorative", Georgia, serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineJoin='round';
  ctx.shadowColor=glow;ctx.shadowBlur=28;
  ctx.lineWidth=12;ctx.strokeStyle='#120a08';ctx.strokeText(text,0,0);
  ctx.shadowBlur=0;
  const gradient=ctx.createLinearGradient(0,-size*.5,0,size*.5);
  fill.forEach((color,i)=>gradient.addColorStop(i/(fill.length-1),color));
  ctx.fillStyle=gradient;ctx.fillText(text,0,0);
  ctx.lineWidth=2;ctx.strokeStyle='#fff6d855';ctx.strokeText(text,0,0);
  ctx.restore();
}

function drawCountdown() {
  if(interlude?.countdown){
    const motion=!reducedMotion.matches;
    ctx.save();
    ctx.fillStyle='#05040a55';ctx.fillRect(0,0,960,540);
    ctx.restore();
    if(interlude.elapsed<roundCallMs){
      const t=interlude.elapsed/roundCallMs;
      const scale=motion?.85+Math.min(1,t*6)*.15:1;
      drawBannerText(roundTitle(),scale,t>.82?1-(t-.82)/.18:1,['#ffffff','#ffe08a','#e3902e'],'#ffb347',96);
      return;
    }
    const elapsed=interlude.elapsed-roundCallMs;
    const number=Math.max(1,countdownSeconds-Math.floor(elapsed/1000));
    const phase=(elapsed%1000)/1000;
    const scale=motion?1+Math.max(0,.55-phase*2.2):1;
    const alpha=phase>.8?1-(phase-.8)*5:1;
    ctx.save();
    ctx.font='700 26px Rajdhani, system-ui, sans-serif';
    ctx.textAlign='center';ctx.fillStyle='#ffe4a1';ctx.shadowColor='#000';ctx.shadowBlur=8;
    ctx.fillText(roundTitle(),480,138);
    ctx.restore();
    drawBannerText(String(number),scale,Math.max(0,alpha),['#fff4c9','#ffcf5c','#d9792a'],'#ff9b3d');
    return;
  }
  const since=battleVisualTime-fightBannerAt;
  if(since>=0&&since<fightBannerMs){
    const t=since/fightBannerMs;
    const scale=reducedMotion.matches?1:.8+Math.min(1,t*5)*.3;
    drawBannerText('FIGHT!',scale,t>.7?1-(t-.7)/.3:1,['#ffffff','#ffb347','#e2361b'],'#ff4a1c',132);
  }
}
