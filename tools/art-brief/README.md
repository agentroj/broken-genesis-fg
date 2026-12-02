# Broken Genesis pose art brief

49 fighters need **203 drawings** to replace stand-in poses, plus optional ones that make walks and hand attacks smoother.
Every original drawing in the game is already used; these are the gaps.

Generated from the game on 2026-12-01.

## How to deliver each drawing

- **Transparent PNG**, one pose per file, whole body in frame, nothing cropped.
- **Side view, facing right** (toward the opponent), the same way as the walk and kick drawings on the reference sheet.
- **Feet on the bottom edge** of the image (for jump and fall, the lowest foot on the bottom edge). Little empty space around the body.
- **Same character, same outfit, same style** as the fighter's reference sheet in `reference/<fighter>.jpg`: same colors, proportions and line weight.
- Any size works. About 600 to 900 px tall is plenty; the game scales it to the fighter's height.

## How to put a drawing in the game

1. Open the Database page (`python3 tools/database/server.py`, then http://127.0.0.1:8096/tools/database/).
2. Go to **Characters**, pick the fighter. Under **Animation poses**, slots marked *needs drawing* or *stand-in, needs drawing* are the gaps.
3. Click the slot, then **Upload drawing (PNG)**. The preview shows it next to the standing pose at true scale; use the size slider if it looks too big or small.
4. Click **Save**. The file goes to `assets/art/<fighter>/<pose>.png` and the game uses it from then on. **Remove drawing** brings back the previous pose.

An uploaded drawing replaces the stand-in, and also any original drawing with the same pose name. It applies to the default outfit; costume outfits keep their own art. For Juster, Jester, Berico, Oliquino and Lour, whose poses come from an outfit sheet, an upload only fills poses that sheet doesn't have.

## What each pose is

| Pose | What to draw |
|---|---|
| `idle` | Side view standing at rest in a relaxed fighting stance, weight on both feet. This replaces the front-facing portrait while standing still. |
| `walk-front` | Mid-stride walking forward: front leg reaching ahead, back heel lifting. |
| `walk-pass` | In-between step: legs passing each other under the body, body at its highest point. Makes a four-drawing walk. |
| `walk-back` | Mid-stride walking backward: back leg reaching behind, guard kept up. |
| `guard` | Blocking: arms or weapon raised in front of the body, knees bent, braced. |
| `jump` | Rising jump: knees tucked up, arms gathered, both feet off the ground. |
| `fall` | Coming down from a jump: legs extending toward the floor, arms out for balance. |
| `hit` | Taking a hit: head and chest snapped back, one arm flung out, off balance. |
| `lk` | Light kick: quick kick at shin height, supporting leg straight. |
| `mk` | Medium kick: kick at waist height, body turned side-on. |
| `hk` | Heavy kick: high kick at head height, full extension. |
| `low` | Low attack: crouched strike close to the floor (weapon, hand or sweep). |
| `strike` | Light or medium hand attack at full reach (punch, palm or short weapon swing). |
| `heavy` | Heavy hand attack: wide powerful swing or punch, weight fully forward. |
| `release` | Throwing or casting their projectile: arm extended at the moment of release. |
| `super` | Super move: the most dramatic pose of their signature attack. |
| `win` | Victory pose after winning a round. |
| `loss` | Defeated pose: kneeling or slumped, exhausted. |

## Prompt template for an image tool

If you make the art with an image generator, attach the fighter's reference sheet and use:

```text
<NAME>, <description>. Full body, side view facing right, <pose description>. Same character design, outfit and colors as the reference image. 2D fighting game character art, painterly anime style, transparent background, no text.
```

## Fighters

### Bryan (`bryan`)

Strategist. Technical reads and precise timing.

Reference: [`reference/bryan.jpg`](reference/bryan.jpg)

- **Needed:** `jump`, `fall`, `hit`, `low`
- **Optional:** `walk-pass`, `super` (super currently uses the weapon drawings)

### Jonneil (`jonneil`)

Grappler. Close combat and heavy throws.

Reference: [`reference/jonneil.jpg`](reference/jonneil.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`

### Ranelle (`ranelle`)

Soldier. Disciplined footwork and range. Projectile: Gun shot.

Reference: [`reference/ranelle.jpg`](reference/ranelle.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Yokan (`yokan`)

Swordsman. Wounded blade fighter with resolve.

Reference: [`reference/yokan.jpg`](reference/yokan.jpg)

- **Needed:** `jump`, `fall`, `hit`, `low`
- **Optional:** `walk-pass`, `super` (super currently uses the weapon drawings)

### Dice (`dice`)

Shadowcraft. Living shadows and tricky angles. Projectile: Shadow.

Reference: [`reference/dice.jpg`](reference/dice.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Roj (`roj`)

Swordsman. Measured duelist with lost memories. Projectile: Holy Light.

Reference: [`reference/roj.jpg`](reference/roj.jpg)

- **Needed:** `jump`, `fall`, `hit`, `low`
- **Optional:** `walk-pass`, `super` (super currently uses the weapon drawings)

### Hope (`hope`)

Thief. Fast hands and evasive movement. Projectile: Shuriken.

Reference: [`reference/hope.jpg`](reference/hope.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Miguel (`miguel`)

Ranger. Patient ranged pressure. Projectile: Arrow.

Reference: [`reference/miguel.jpg`](reference/miguel.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Bennedic (`bennedic`)

Cursed. Warrior power with a dangerous edge.

Reference: [`reference/bennedic.jpg`](reference/bennedic.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`

### Fallan (`fallan`)

Sorcerer. Arcane control and punishing bursts. Projectile: Elements.

Reference: [`reference/fallan.jpg`](reference/fallan.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Lynne (`lynne`)

Gambler. Unpredictable rhythm and sharp feints. Projectile: Cards.

Reference: [`reference/lynne.jpg`](reference/lynne.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Clephus (`clephus`)

Dark element. Sigma’s leader controls the battlefield with dark energy. Projectile: Dark Pulse.

Reference: [`reference/clephus.jpg`](reference/clephus.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Karl (`karl`)

Speed and claws. A ruthless speed fighter with metal claws.

Reference: [`reference/karl.jpg`](reference/karl.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Farrol (`farrol`)

Brawler. An aggressive brawler with punishing heavy strikes.

Reference: [`reference/farrol.jpg`](reference/farrol.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`

### Mohammad (`mohammad`)

Mysterious monk. A hooded Sigma monk who channels arcane seals through his staff. Projectile: Rune Bolt.

Reference: [`reference/mohammad.jpg`](reference/mohammad.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Denni (`denni`)

Heavy equipment. A brilliant mechanic with a hydraulic gauntlet and heavy tools. Projectile: Piston Shot.

Reference: [`reference/denni.jpg`](reference/denni.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Chastity (`chastity`)

Holy boomerang. Roj’s wife, also known as Apple. She controls space with a returning holy boomerang. Projectile: Holy Boomerang.

Reference: [`reference/chastity.jpg`](reference/chastity.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Alberto (`alberto`)

Mercenary. Ranelle’s cousin mixes close combat with carbine fire. Projectile: Carbine Shot.

Reference: [`reference/alberto.jpg`](reference/alberto.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Aljo (`aljo`)

Oracle and tactician. The leader of the Hunters’ Society fights by reading openings and marking the terrain. Projectile: Signal Mark.

Reference: [`reference/aljo.jpg`](reference/aljo.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Robin (`robin`)

Sage. A sage who attacks through geometric wards and portals. Projectile: Portal Shard.

Reference: [`reference/robin.jpg`](reference/robin.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Carlson (`carlson`)

Rodeo whip. A rodeo fighter who catches opponents at the end of his whip.

Reference: [`reference/carlson.jpg`](reference/carlson.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Fred (`fred`)

Engineer in powered armor. A machine expert using an open-frame power suit, a palm laser, and powered strikes. Projectile: Palm Laser.

Reference: [`reference/fred.jpg`](reference/fred.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Lovejoy (`lovejoy`)

Combat technologist. An IT specialist who fights with a field terminal and fast footwork. Projectile: Glitch Packet.

Reference: [`reference/lovejoy.jpg`](reference/lovejoy.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Asmodeus (`asmodeus`)

Prince of hell. The Prince of Hell fights with infernal fire and crushing gauntlets. Projectile: Hellfire.

Reference: [`reference/asmodeus.jpg`](reference/asmodeus.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Gensys (`gensys`)

Rogue machine intelligence. A hostile artificial intelligence that directs a swarm of magnetic armor plates. Projectile: Emitter Laser.

Reference: [`reference/gensys.jpg`](reference/gensys.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Enigma (`enigma`)

Void sovereign. Season 2’s antagonist attacks through rifts in the battlefield. Projectile: Rift Orb.

Reference: [`reference/enigma.jpg`](reference/enigma.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`

### Pandemic (`pandemic`)

Symbiote fighter. A woman bonded to a chitinous symbiote who fights with hooked tendrils and amber spores. Projectile: Spore Shot.

Reference: [`reference/pandemic.jpg`](reference/pandemic.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Ivanov (`ivanov`)

Synthetic phaser. A synthetic fighter who phases through ordinary projectiles while dashing and throws an energy halo. Projectile: Phase Halo.

Reference: [`reference/ivanov.jpg`](reference/ivanov.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`, `strike`, `heavy`

### Honey (`honey`)

Animist. Calls on small spirits to ward, distract, and counterattack. Projectile: Familiar Wisp.

Reference: [`reference/honey.jpg`](reference/honey.jpg)

- **Needed:** `idle`, `fall`, `low`
- **Optional:** `walk-pass`

### Maritess (`maritess`)

Ice mage. Uses frost and her crystal staff to hold opponents at a distance. Projectile: Frost Shard.

Reference: [`reference/maritess.jpg`](reference/maritess.jpg)

- **Needed:** `idle`, `fall`, `low`
- **Optional:** `walk-pass`

### Arianne (`arianne`)

Fire mage. Pushes forward with wide flames and quick pressure. Projectile: Ember Lance.

Reference: [`reference/arianne.jpg`](reference/arianne.jpg)

- **Needed:** `idle`, `fall`, `low`
- **Optional:** `walk-pass`

### Kz (`kz`)

Water mage. Redirects pressure with swift footwork and waves of water. Projectile: Tide Ribbon.

Reference: [`reference/kz.jpg`](reference/kz.jpg)

- **Needed:** `idle`, `fall`, `low`
- **Optional:** `walk-pass`

### Michelle (`michelle`)

Rock mage. Raises stone and counters at close range with a heavy gauntlet. Projectile: Basalt Shot.

Reference: [`reference/michelle.jpg`](reference/michelle.jpg)

- **Needed:** `idle`, `fall`, `low`
- **Optional:** `walk-pass`

### Gary (`gary`)

Cyber expert. Tracks clone signals, fights with rapid strikes, and scrambles transmissions. Projectile: Signal Burst.

Reference: [`reference/gary.jpg`](reference/gary.jpg)

- **Needed:** `idle`, `fall`, `low`
- **Optional:** `walk-pass`

### Fernan (`fernan`)

Swordsman. A disciplined duelist who punishes missed attacks with a curved sword.

Reference: [`reference/fernan.jpg`](reference/fernan.jpg)

- **Needed:** `idle`, `fall`, `low`
- **Optional:** `walk-pass`

### Listher (`brayan`)

Nephilim minstrel and brawler. The bulky half-angel, half-human leader of the Archangels’ Initiative.

Reference: [`reference/brayan.jpg`](reference/brayan.jpg)

- **Needed:** `idle`, `fall`, `low`
- **Optional:** `walk-pass`

### Thazar (`thazar`)

Cult leader. The Cult’s leader prepares shadow rites and searches for a Genesis vessel. Projectile: Vessel Mark.

Reference: [`reference/thazar.jpg`](reference/thazar.jpg)

- **Needed:** `idle`, `fall`, `low`
- **Optional:** `walk-pass`

### Azazel (`azazel`)

King of hell. The resurrected King of Hell, playable and the final boss of Ifrit. Projectile: Hell Crown.

Reference: [`reference/azazel.jpg`](reference/azazel.jpg)

- **Needed:** `idle`, `fall`, `low`
- **Optional:** `walk-pass`

### Tyrone (`tyrone`)

Morpher. Season 1’s antagonist transforms into a demon for five seconds. Projectile: Abyss Bolt.

Reference: [`reference/tyrone.jpg`](reference/tyrone.jpg)

- **Needed:** `idle`, `jump`, `fall`, `hit`, `low`, `super`
- **Optional:** `walk-pass`

### Lour (`lour`)

Healer. A traveling healer who fights with a staff and restores health with Restorative Light. Projectile: Dawnlight Orb.

Reference: [`reference/lour.jpg`](reference/lour.jpg) (drawn in an outfit sheet; new drawings must match that outfit)

- **Needed:** `walk-front`, `walk-back`, `jump`, `fall`, `mk`, `hk`, `low` (medium and heavy kick currently reuse one kick drawing)
- **Optional:** `walk-pass`, `heavy`

### Ivanna (`ivanna`)

Phase duelist. Ivan II of Shiva. She phases between positions and sends twin halo pulses down the lane. Projectile: Phase Needle.

Reference: [`reference/ivanna.jpg`](reference/ivanna.jpg)

- **Needed:** `fall`
- **Optional:** `walk-pass`

### Shtrgoi (`shtrgoi`)

Clan morpher. The rival who guards the secret of Bennedic’s lineage. Claw strikes set up crimson shadow attacks. Projectile: Blood Echo.

Reference: [`reference/shtrgoi.jpg`](reference/shtrgoi.jpg)

- **Needed:** `fall`
- **Optional:** `walk-pass`

### Vankov (`vankov`)

Machine architect. Father of all Ivans. He turns their link against them and fights at range with his relay arm. Projectile: Command Pulse.

Reference: [`reference/vankov.jpg`](reference/vankov.jpg)

- **Needed:** `fall`
- **Optional:** `walk-pass`

### Precious (`precious`)

Wind mage. The Sol Sisters’ newest recruit. She uses wind to control distance and open routes for survivors. Projectile: Crosswind Blade.

Reference: [`reference/precious.jpg`](reference/precious.jpg)

- **Needed:** `fall`
- **Optional:** `walk-pass`

### Clark (`clark`)

Orb tactician. Known as the Orb. He moves with his field orb and marks openings for the New Hunters’ Society. Projectile: Orb Mark.

Reference: [`reference/clark.jpg`](reference/clark.jpg)

- **Needed:** `fall`
- **Optional:** `walk-pass`

### Juster (`juster`)

Red court brawler. Tyrone’s sinister red clown fights close, then drives rivals back with bursts of cinder. Projectile: Cinder Juggle.

Reference: [`reference/juster.jpg`](reference/juster.jpg) (drawn in an outfit sheet; new drawings must match that outfit)

- **Needed:** `fall`
- **Optional:** `walk-pass`

### Jester (`jester`)

Blue court trickster. Tyrone’s sinister blue clown fights with quick kicks, feints, and icy bells. Projectile: Silver Bell.

Reference: [`reference/jester.jpg`](reference/jester.jpg) (drawn in an outfit sheet; new drawings must match that outfit)

- **Needed:** `fall`
- **Optional:** `walk-pass`

### Berico (`berico`)

Genesis spawn bruiser. A demonic cult leader and one half of the Couple. A heavy striker who can wrench open a Genesis breach. Projectile: Breach Wave.

Reference: [`reference/berico.jpg`](reference/berico.jpg) (drawn in an outfit sheet; new drawings must match that outfit)

- **Needed:** `fall`
- **Optional:** `walk-pass`

### Oliquino (`oliquino`)

Genesis spawn seer. A demonic cult leader and one half of the Couple. She tracks lost signals and binds a rival with Genesis energy. Projectile: Thread Mark.

Reference: [`reference/oliquino.jpg`](reference/oliquino.jpg) (drawn in an outfit sheet; new drawings must match that outfit)

- **Needed:** `fall`
- **Optional:** `walk-pass`
