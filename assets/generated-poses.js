// Extra animation poses and pose fixes (animation audit, December 2026).
// generatedPoses: jump, fall and hit poses built from each fighter's own guard and walk drawings
// for fighters that had none (images in assets/poses/<form>/<pose>.webp). Drawn art always wins:
// a generated pose is only used when the fighter has no drawn pose of that name.
const generatedPoses = {"mohammad":{"jump":{"source":"guard","heightRatio":0.896},"fall":{"source":"guard","heightRatio":0.932},"hit":{"source":"walk","heightRatio":0.997}},"robin":{"jump":{"source":"guard","heightRatio":0.905},"fall":{"source":"guard","heightRatio":0.929},"hit":{"source":"walk","heightRatio":0.991}},"fallan":{"jump":{"source":"guard","heightRatio":0.859},"fall":{"source":"guard","heightRatio":0.958},"hit":{"source":"walk","heightRatio":1.05}},"dice":{"jump":{"source":"guard","heightRatio":0.853},"fall":{"source":"guard","heightRatio":0.964},"hit":{"source":"walk","heightRatio":0.973}},"miguel":{"jump":{"source":"guard","heightRatio":0.873},"fall":{"source":"guard","heightRatio":0.947},"hit":{"source":"walk","heightRatio":0.994}},"chastity":{"jump":{"source":"guard","heightRatio":0.868},"fall":{"source":"guard","heightRatio":0.964},"hit":{"source":"walk","heightRatio":0.991}},"ranelle":{"jump":{"source":"guard","heightRatio":0.846},"fall":{"source":"guard","heightRatio":0.955},"hit":{"source":"walk","heightRatio":0.962}},"alberto":{"jump":{"source":"guard","heightRatio":0.875},"fall":{"source":"guard","heightRatio":0.957},"hit":{"source":"walk","heightRatio":0.994}},"denni":{"jump":{"source":"guard","heightRatio":0.878},"fall":{"source":"guard","heightRatio":0.954},"hit":{"source":"walk","heightRatio":0.985}},"fred":{"jump":{"source":"guard","heightRatio":0.865},"fall":{"source":"guard","heightRatio":0.965},"hit":{"source":"walk","heightRatio":0.994}},"ivanov":{"jump":{"source":"guard","heightRatio":0.856},"fall":{"source":"guard","heightRatio":0.967},"hit":{"source":"walk","heightRatio":0.988}},"gensys":{"jump":{"source":"guard","heightRatio":0.857},"fall":{"source":"guard","heightRatio":0.969},"hit":{"source":"walk","heightRatio":0.978}},"aljo":{"jump":{"source":"guard","heightRatio":0.866},"fall":{"source":"guard","heightRatio":0.952},"hit":{"source":"walk","heightRatio":0.991}},"lovejoy":{"jump":{"source":"guard","heightRatio":0.85},"fall":{"source":"guard","heightRatio":0.975},"hit":{"source":"walk","heightRatio":0.96}},"asmodeus":{"jump":{"source":"guard","heightRatio":0.853},"fall":{"source":"guard","heightRatio":0.965},"hit":{"source":"walk","heightRatio":0.994}},"enigma":{"jump":{"source":"guard","heightRatio":0.848},"fall":{"source":"guard","heightRatio":0.975},"hit":{"source":"walk","heightRatio":1}},"pandemic":{"jump":{"source":"guard","heightRatio":0.86},"fall":{"source":"guard","heightRatio":0.973},"hit":{"source":"walk","heightRatio":0.985}},"tyrone-demon":{"jump":{"source":"guard","heightRatio":0.871},"fall":{"source":"guard","heightRatio":0.96},"hit":{"source":"walk","heightRatio":1}},"enigma-rift":{"jump":{"source":"guard","heightRatio":0.862},"fall":{"source":"guard","heightRatio":0.947},"hit":{"source":"walk","heightRatio":1.007}},"lynne":{"jump":{"source":"guard","heightRatio":0.865},"fall":{"source":"guard","heightRatio":0.961},"hit":{"source":"walk","heightRatio":0.983}},"hope":{"jump":{"source":"guard","heightRatio":0.878},"fall":{"source":"guard","heightRatio":0.972},"hit":{"source":"walk","heightRatio":1}},"clephus":{"jump":{"source":"guard","heightRatio":0.857},"fall":{"source":"guard","heightRatio":0.95},"hit":{"source":"walk","heightRatio":0.994}},"tyrone":{"jump":{"source":"guard","heightRatio":0.876},"fall":{"source":"guard","heightRatio":0.956},"hit":{"source":"walk","heightRatio":1.012}},"carlson":{"jump":{"source":"guard","heightRatio":0.87},"fall":{"source":"guard","heightRatio":0.967},"hit":{"source":"walk","heightRatio":0.994}},"jonneil":{"jump":{"source":"guard","heightRatio":0.862},"fall":{"source":"guard","heightRatio":0.929},"hit":{"source":"walk","heightRatio":0.993}},"farrol":{"jump":{"source":"guard","heightRatio":0.867},"fall":{"source":"guard","heightRatio":0.938},"hit":{"source":"walk","heightRatio":0.993}},"karl":{"jump":{"source":"guard","heightRatio":0.875},"fall":{"source":"guard","heightRatio":0.926},"hit":{"source":"walk","heightRatio":1.008}},"bennedic":{"jump":{"source":"guard","heightRatio":0.855},"fall":{"source":"guard","heightRatio":0.937},"hit":{"source":"walk","heightRatio":0.99}},"bryan":{"jump":{"source":"guard","heightRatio":0.898},"fall":{"source":"guard","heightRatio":0.913},"hit":{"source":"walk","heightRatio":0.988}},"yokan":{"jump":{"source":"guard","heightRatio":0.983},"fall":{"source":"guard","heightRatio":0.892},"hit":{"source":"walk","heightRatio":1.113}},"roj":{"jump":{"source":"guard","heightRatio":0.898},"fall":{"source":"guard","heightRatio":0.946},"hit":{"source":"walk","heightRatio":0.994}},"bennedic-beast":{"jump":{"source":"guard","heightRatio":0.882},"fall":{"source":"guard","heightRatio":0.964},"hit":{"source":"walk","heightRatio":1.037}},"gensys-giant":{"jump":{"source":"guard","heightRatio":0.864},"fall":{"source":"guard","heightRatio":0.969},"hit":{"source":"walk","heightRatio":0.997}}};

// Pose sizes corrected so the body matches the standing pose (share of the fighter's height).
const poseCorrections = {
  'walk-back/vankov':1.0,'walk-front/vankov':.92,'guard/vankov':.88,'hit/vankov':.92,
  'guard/ivanna':.88,'jump/ivanna':.88,
  'juster/0/jump':.88,'jester/0/jump':.88,'berico/0/jump':.88,'oliquino/0/jump':.88
};
// Fighters whose walk drawings lean far forward: anchor walking poses on the hips, not the feet,
// so the body stays put while the legs move.
const torsoAnchoredForms = ['ivanna','shtrgoi','vankov','precious','clark'];

function loadGeneratedPoses() {
  return Promise.all(Object.entries(generatedPoses).flatMap(([form,poses])=>Object.entries(poses).map(([pose,info])=>
    loadImage('assets/poses/'+form+'/'+pose+'.webp?rev=1').then(image=>{
      if(actionFrames.has(pose+'/'+form)) return;
      const sprite=standaloneSprite(image);
      groundedSprite(sprite,.16);
      sprite.generated={source:info.source,heightRatio:info.heightRatio};
      actionFrames.set(pose+'/'+form,sprite);
    }).catch(()=>{}))));
}

// Median x of the opaque pixels across a band of rows (0..1 of the sprite height).
function torsoCenter(sprite,from=.18,to=.5) {
  const pen=sprite.image.getContext?.('2d',{willReadFrequently:true});
  if(!pen) return null;
  const top=Math.floor(sprite.h*from), rows=Math.max(1,Math.floor(sprite.h*(to-from)));
  const data=pen.getImageData(sprite.x,sprite.y+top,sprite.w,rows).data, centers=[];
  for(let y=0;y<rows;y++){
    let sum=0,count=0;
    for(let x=0;x<sprite.w;x++) if(data[(y*sprite.w+x)*4+3]>60){sum+=x;count++;}
    if(count) centers.push(sum/count);
  }
  centers.sort((a,b)=>a-b);
  return centers.length?centers[centers.length>>1]:null;
}

// Run once after all pose art is loaded, before Database edits and tints.
function applyPoseFixes() {
  for(const [form,poses] of Object.entries(generatedPoses)){
    for(const pose of Object.keys(poses)){
      const sprite=actionFrames.get(pose+'/'+form);
      if(!sprite?.generated) continue;
      // Keep the generated pose at the same art scale as the drawing it was built from.
      const sourcePose=sprite.generated.source==='guard'?'guard':'walk-front';
      const source=actionFrames.get(sourcePose+'/'+form)??actionFrames.get('walk-back/'+form);
      const sourceScale=source?.poseScale??(sourcePose==='guard'?guardPoseScale(form):poseHeightScale(form,'walk-front',.96));
      // A tucked jump is naturally shorter; keep it from shrinking below the cast's usual size.
      sprite.poseScale=Math.max({jump:.76,fall:.84}[pose]??0,sourceScale*sprite.generated.heightRatio);
    }
  }
  for(const [key,scale] of Object.entries(poseCorrections)){
    const sprite=actionFrames.get(key);
    if(sprite) sprite.poseScale=scale;
  }
  for(const form of torsoAnchoredForms){
    for(const pose of ['idle','walk-front','walk-back']){
      const sprite=actionFrames.get(pose+'/'+form), center=sprite&&torsoCenter(sprite,.38,.6);
      if(center!==null&&center!==undefined) sprite.groundOffset=sprite.w/2-center;
    }
  }
}
