# Pressure System — Change Log

An original weather-mischief game for Android phones and tablets. **You are the sky over Bayside**, a tiny Gulf Coast town. You zap, freeze, soak, gust and pollinate the townsfolk for cartoon discomfort. Nobody is ever hurt for long, and nobody dies.

All characters, art, sounds and music are original.

- **Package:** `com.pressuresystem.game`.
- **Source:** this repository (web game in `assets\`, Android shell in `src\`). GitHub: https://github.com/akuma888/pressure-system (private).
- **Build and install:** `tools\build_game.ps1 -Device ip:port,ip:port`.
- **APK:** `build\PressureSystem.apk`, also copied to Downloads.
- **Icon:** `tools\make_game_icon.ps1`.
- **Music:** `tools\make_game_music.ps1` (day, night and storm themes).
- **Browser preview:** `node tools\preview_game.js`, then open http://localhost:8766.

| Version | Date | Status |
|---|---|---|
| 0.5.1 | 2026-11-19 | **Installed on the phone and the tablet.** More to do on Seaside Lane. In the browser preview, all 9 new pranks worked and 4 minutes of simulated play there ran with no errors. Not yet played on the devices |
| 0.5.0 | 2026-11-18 | Installed on the phone and the tablet. Seaside Lane and 11 random events. In the browser preview, every event ran start to finish, all 23 new pranks were triggered, and 9 minutes of simulated play with events ran with no errors. Not yet played on the devices |
| 0.4.0 | 2026-11-18 | Installed on the phone and the tablet. The interactive town: in the browser preview, all 22 new pranks worked and 12 minutes of simulated heavy play ran with no errors. Not yet played on the tablet |
| 0.3.1 | 2026-11-18 | Installed on the phone and the tablet. Mosquitoes and Rainbows added, and the mayor's speeches and Pepper fixed. 35 minutes of simulated play with every tool ran with no errors. Not yet played on the devices |
| 0.3.0 | 2026-11-18 | Installed on the phone and the tablet. In the browser preview, all 13 new pranks, the shop, moods and defenses, the panels and screen saver mode worked. Not yet played on the devices, and the screen saver has not been tried on the tablet |
| 0.2.0 | 2026-11-18 | Installed on the phone and the tablet. In the browser preview, the dry-puddle hint, the charged puddle and all 9 new chain reactions worked, and Twister unlocked at 10. Not yet played on the devices |
| 0.1.0 | 2026-11-18 | Installed on the phone and the Galaxy Tab A 10.1 tablet. In the browser preview, all 6 tools, all 15 chain reactions, a challenge, rubber boots, the protest and Sunshine worked. Not yet played on the devices |

---

## 0.5.1 — 2026-11-19
**More to do on Seaside Lane**

**Biscuit the dog**
- **Zap his doghouse** and he charges out and chases the lane folks around ("NICE DOGGY! NICE DOGGY!"), then trots home to sleep.
- **Rain on his doghouse** and he shakes himself dry all over whoever is near.

**Gerald the garden gnome**
- **Gust** tips him over, and Opal hurries over to stand him back up ("THERE YOU GO, GERALD.").
- **Zap** brings him to life: he waddles around, then freezes. Opal: "DID THAT GNOME JUST... MOVE?!"

**Opal's rocking chair:** gust her while she's rocking and she goes right off the back ("WHOA, NELLIE!").

**Chimneys** on every cottage
- They smoke on evenings and in winter.
- Zap one for a puff of soot that blackens everyone near that cottage.

**Kiddie pool** (new): the twins splash in it.
- Freeze it into a tiny rink, and they slip around on it.
- Heat Wave dries it up.
- Rain, or a little time, refills it.

**Weathervane** (new, on the pink cottage)
- It points with the wind, and real wind in Milton turns it.
- Gust sends it spinning, and a Zap gets a glowing direct hit.

**New pranks** (the Almanac is now 81): Beware of Dog, Wet Dog, Gnome Tipping, It Moved!, Off Her Rocker, Chimney Sweep, Tiny Rink, Dry Spell, Direct Hit.

## 0.5.0 — 2026-11-18
**Seaside Lane:** a third area of town, past the marina. Tap **LANE ▶** from the park; a wooden footbridge crosses the lagoon.
- **The place:**
  - Three beach cottages with picket fences.
  - A porch rocking chair and a mailbox.
  - A swing set and a lawn sprinkler.
  - Biscuit the dog asleep in his doghouse, a garden gnome, and Opal's flower bed.
- **The laundry line moved here** from Shoreline Park. Laundry Day works the same way.
- **New residents**, who stay on their side of the lagoon:
  - **Grandma Opal:** rocks on her porch, checks the mail and tends her flowers.
  - **The twins Milo and Mae:** play on the swings and run through the sprinkler.
- **New pranks:**
  - Special Delivery: zap the mailbox and the letters burst out.
  - Loop-de-Loop: gust a twin on the swings.
  - Frozen Sprinkler.
  - Zapping or gusting the doghouse wakes Biscuit.

**Random events:** every 3 to 6 minutes something happens in Bayside.
- Chet announces it, a banner counts down the time left, and a new **EVENTS** panel lists every event and which ones you've seen.
- Only one event happens at a time, and some are seasonal or only at night.
- The screen saver shows them too, and its camera follows the event.

| Event | When | Pranks |
|---|---|---|
| Fireworks festival | Evenings | A crowd gathers on the beach. **Grand Finale:** zap the sky. **Damp Squib:** rain on the show. |
| Halloween celebration | October | The kids trick-or-treat in costumes, and the middle cottage becomes a haunted house. **Spooky Fog:** fog the lane. **Unmasked:** gust the sheet off a little ghost. |
| Christmas parade | December | A marching band, Santa's sleigh and a giant snowman balloon go down Main Street. **Soggy Sleigh**, **Cold Feet** (freeze the band), **Up, Up and Away** (gust the balloon loose). |
| Crab invasion | Any time | Crabs scuttle up from the beach and pinch toes. **Crab Walk:** 3 people pinched. **Crab Cannon:** gust 4 crabs back into the bay. Freeze or Hail sends them running. |
| Seagull infestation | Daytime | Gulls swoop down and steal ice cream and hats, and Pepper can fetch dropped hats. **Snack Attack:** 3 thefts. **Squawk!:** zap a gull. |
| UFO sighting | After dark | A saucer beams up hats, trash cans and the gnome, then puts them back. **Close Encounter:** zap it. |
| Pirate ship offshore | Any time | A ship sails into the bay firing confetti cannons. **White Flag:** zap its flag. **Icebound:** freeze the bay with the ship in it. Gust can push it away. |
| Fishing competition | Daytime | Gus, Ola and Buck fish with a "BIG FISH" board on the pier. **Frozen Derby:** freeze the bay mid-contest. |
| Surfing competition | Daytime | Two surfers ride the bay. **Wipeout:** gust up a monster wave. **Surf's Down:** freeze them mid-wave. |
| Summer carnival | May to August | A Ferris wheel in Shoreline Park, and cotton candy for the crowd. **Spin Cycle:** zap the wheel. **Sticky Situation:** melt the cotton candy. |
| Coastal flooding | Any time | A storm surge pushes over the beach into town and leaves a rowboat on Main Street, and Sunshine drains it. **Riptide:** gust someone standing in the surge. |

**Pranks:** the Almanac is now 72. The 7 Halloween, Christmas and carnival pranks are listed with the holiday pranks, which now total 13.

**Fixed:** someone being carried by a twister could also be swept into the water, and would then "swim" on dry land. They can't be swept away while in the air any more.

## 0.4.0 — 2026-11-18
**An interactive town.** The weather now changes the town itself, not just the townsfolk. Everything puts itself right after a while, except frozen water, which waits for Sunshine. Fire only ever touches objects, never people.

**Freeze**
- **Frozen bay and lagoon:** freeze the water and it stays ice until Sunshine.
  - Gus and the tournament anglers ice-fish through holes.
  - Anyone blown onto the ice skates across it instead of swimming ("I CAN'T STOP!").
  - The marina boats are frozen in place.
- **Frozen puddle:** freeze the wet bus-stop puddle and it becomes black ice. Walkers slip and spin. A zap does nothing to it ("IT'S FROZEN SOLID!").
- **Icicles** grow on the cafe awning, the market awning and the gazebo. A Zap or Hail knocks them down onto whoever is underneath.
- **Fountain:** a new fountain at the end of Main Street freezes into an ice sculpture.

**Zap**
- **Cartoon fires** on two trash cans, two hedges, the bench, the park grill and the cafe awning.
  - Nearby townsfolk run off yelling "FIRE!".
  - A little red fire truck races down Main Street with its siren on, hoses the fire out and drives off.
  - Rain, hail or a freeze puts a fire out sooner. It won't light when it's raining.
- **Shop signs** (Town Hall, Bait, Cafe, Store, Snacks, Shoreline Park) flicker and spell gibberish.
- **Water tower:** springs a leak that showers the street and fills the puddle.
- **The mayor's car** (parked on Main Street): the alarm goes "WEE-OO", and the mayor runs over in a pink bathrobe.
- **Scoreboard** on the snack shack: the score scrambles ("88 TO -3"), and the players argue.

**Downpour and Hail**
- **Flash flood:** three Downpours within 20 seconds flood Main Street for 20 seconds. Kip splashes in it on purpose. Heavy real rain in Milton floods it too.
- **Overflowing gutters:** rain on a building and its downspout soaks anyone walking past.
- **Hail** dents the mayor's car and knocks the market fruit off the stand. The fruit rolls down the street and trips people.

**Gust**
- **Laundry** blows off a line in the park and lands on people's heads ("SOCK HEAD!").
- **Trash cans** tip over, and their lids roll away.
- **The market awning** blows inside out.
- **The STORE sign** swings.
- **Leaves and newspapers** swirl along every gust.

**Heat Wave**
- **Tar** bubbles on the road.
- **Dot's garden wilts** until it rains.
- **The snack shack** pops all its popcorn onto the ball field ("FREE POPCORN!").
- **Winter snowman:** from December to February a snowman stands by the fountain, and a heat wave melts it into a puddle with a carrot and a hat.

**Fog, Pollen, Mosquitoes**
- **Fog** sounds the lighthouse foghorn ("HOOOONK!"), and everyone jumps.
- **Pollen** on the garden or a hedge makes the flowers bloom, and bees chase people (no stings, just running and yelling).
- **Bug zapper:** after dark, the cafe's porch bug zapper glows blue and fries any mosquito swarm that comes near.

**Sunshine and Rainbow**
- **Sunshine** now also melts all the ice, dries the flood, perks up the garden and puts out fires.
- **Rainbow:** birds perch along it, and Pepper barks at it.

**Other changes**
- The view sits a little higher, so Main Street's road (the car, the fire truck and floods) shows above the toolbar.
- The Shoreline Park sign moved to make room for the fountain.

**New pranks** (the Almanac is now 56, plus 6 holiday pranks):
- Skating Rink, Black Ice, Icicle Drop, Ice Sculpture.
- Fire Drill, Five-Alarm, Rain Check.
- Typo, Water Tower Leak, Wee-Oo Wee-Oo, Scoreboard Scramble.
- Flash Flood, Upset the Apple Cart, Downspout.
- Laundry Day, Trash Talk, Inside Out.
- Wilted, Popcorn Shower, Bee Line, Night Light.
- Holiday: Snowman Meltdown.

## 0.3.1 — 2026-11-18
**New tools**
- **Mosquitoes:** a buzzing swarm chases the person you tap and bites them, then moves on to whoever is nearest.
  - Bitten people get red bumps, scratch, and yell "ITCHY!" and "SLAP!".
  - Zap the swarm out of the air, freeze it, or blow it off course with a Gust.
  - Pepper snaps at it.
  - Bev's SPF 100 and the sunbathers' beach hats keep it off.
- **Rainbow:** drag across the sky to paint one.
  - Everyone under it stops and stares, open-mouthed.
  - It calms the town: suspicion goes down by 10, and grumpiness goes down by 15 for everyone under it.
  - It also works during a protest and can end one.
  - Where it touches the ground there's a pot of gold, and the nearest citizen goes digging for it ("AWW, IT'S JUST DIRT.").

**New pranks** (the Almanac is now 35)
- Bug Zapper: zap a mosquito swarm.
- Swat Team: one swarm bites 3 people.
- Rainbow Bait: prank someone while they gaze at a rainbow.
- Fool's Gold: end a rainbow next to someone.

**More new content**
- Daily goals: 4 mosquito bites, and paint 2 rainbows.
- Chet forecasts: "a bug-free evening" and "no color in the sky".
- The screen saver uses both new tools: mosquitoes on warm days, rainbows when it rains.

**Fixes from a full bug check** (20 + 15 minutes of simulated play, firing every tool thousands of times)
- **The mayor never gave speeches.** He walked to the gazebo and left right away; now he speaks about once a minute. Soggy Speech and Rain on His Parade work again.
- **Pepper walked out onto the water** to return a hat to someone on the pier, and floated in the air following Kip in a twister. She now stays on land, and drops pier hats at the foot of the pier. She no longer joins protests.
- **Overlapping speech bubbles:** bubbles now stack upward, with a tail down to the speaker, so every one stays readable.
- **Lost Mischief points:** the bank is now saved when you leave the app, not just every 2 seconds.
- The toolbar buttons are slightly narrower, so all 13 fit.
- **The Mosquitoes icon showed as a square on the tablet:** its font has no such symbol. The Mosquitoes and Rainbow icons are now small pixel-art pictures, and a screenshot from the tablet confirms both show.

## 0.3.0 — 2026-11-18
**New look**
- Townsfolk redrawn in a chunky style: big heads, dark outlines, solid black eyes, shadows under their feet, white sneakers.
  - Gus and Buck have beards, the mayor and Sal have mustaches, Dot wears glasses, and Bev, Lorna and Twyla have long hair.
- Main Street redrawn: an outlined Town Hall with a working clock, Bait shop, Cafe with an awning, a brick Store, the "BAYSIDE" water tower, hedges and a round oak.

**Shoreline Park** (tap PARK ▶ / ◀ TOWN to move the camera)
- **Beach:** sunbathers Lorna, Hank and Twyla lie on their towels under a beach umbrella.
- **Ball field:** Moe pitches, Junie bats and Ace catches, with a backstop, bleachers, a dugout and a snack shack.
- **Marina:** a lagoon with a dock and two boats. People blown off the dock go for a swim.

**Night and dusk**
- Porch lights by each door. Zap near them to knock them out; they flicker when hit.
- Fireflies in the park and the garden.
- **Dusk fishing tournament** (5–7 PM): Ola and Buck join Gus on the pier under a banner.

**Daily Forecast Card** (DAILY): three new goals each day, with a streak bonus for finishing all three on consecutive days.

**Upgrades shop** (SHOP): every Mischief point also goes into a bank to spend on Zap Power (arcs to people nearby), Big Freeze, Thick Fog, Extra Clouds, Gale Force and Quick Charge.

**Moods and defenses** (TOWN)
- Each citizen gets grumpier the more you prank them, and a tiny storm cloud appears over their head.
- At 80 they gear up, and the gear blocks some tools until they calm down below 40:
  - The mayor's lightning rod, Gus's big umbrella, Dot's scarf, Kip's bike helmet, Reggie's dust mask, Bev's SPF 100, beach hats, rain jackets and waders.

**Bayside News** (NEWS): Chet reports chain reactions as headlines, and the scrapbook keeps the last 60.

**Holidays** (the same 12 as Retro Weather; decorations go up 14 days ahead)
- Bunting, a countdown banner, and pieces for each holiday: pumpkins, a flag on the gazebo, Mardi Gras beads, a Thanksgiving pie table, Easter eggs, valentines, and Christmas lights.
- 5 holiday-only pranks: Pumpkin Bowling, White Christmas, Zap-tacular, Bead Storm and Overbaked.

**New pranks** (the Almanac is now 31): Well Done, Beach Blanket, Rain Delay, Curveball, Bumper Boats, Lights Out and Catch of the Day.

**Music:** three new original chiptunes that switch automatically:
- *Bayside Breeze* by day, alternating with *Pixel Pressure System*.
- *Porchlight Lullaby* at night.
- *Low Pressure* during protests, twisters and real rain in Milton.

**Fixes after the first install (same day, still 0.3.0)**
- **Chet** redrawn in the same style as the townsfolk, with a tiny weather map behind him.
- **Fuzzy text:** all town signs, banners, speech bubbles and pop-up words now use a crisp pixel font instead of blurry small canvas text.
- **Toolbar flicker on the tablet** (confirmed fixed on the tablet):
  - The toolbar and labels were being rewritten every frame; now they only change when something changes.
  - The toolbar has a solid background and its own drawing layer.
  - The cooldown shading moves in 5% steps.
- The TOWN button is now **MOOD**.
- **App icon:** the same grumpy storm cloud and lightning bolt, redrawn in the new style with dark outlines, solid black eyes, angry brows, a shaded cloud and raindrops.
- **Holiday banner:** it now hangs between two wooden posts on the sidewalk, instead of floating. The bunting is tied from the Town Hall roof to the Store roof.

**Screen saver:** pick **Pressure System** under Settings › Display › Screen saver.
- While the device charges, the town plays itself silently, using live Milton weather.
- It shows the time and temperature.
- Nothing is saved and no points are earned.

## 0.2.0 — 2026-11-18
**Fixed**
- **The bus-stop puddle didn't seem to react to Zap.**
  - **Dry puddle:** zapping it now says "IT'S DRY! RAIN ON IT FIRST". A Downpour over the bus stop, or real rain in Milton, fills it.
  - **Wet puddle:** it stays **charged for 4 seconds**. It flashes blue with crackling arcs, and shocks anyone standing in it **or walking into it**.
  - **Easier to hit:** the target area around the puddle is bigger.

**New citizens**
- **Bev:** the lifeguard, who watches the bay from her red-and-white chair.
- **Sal:** the ice cream vendor at his cart. Townsfolk stop by for cones.
- **Pepper:** Kip's dog. She follows Kip and **fetches hats** that land on the ground, returning them to their owners.
  - She's never zapped, frozen or hailed on; she just barks and runs.
  - Static puffs her fur into a ball, and heat makes her pant.

**New tools**
- **Heat Wave:** citizens turn lobster-red, sweat and slow down. Ice cream cones splat, and Sal's cart melts into a pink puddle.
- **Hail:** lumps on the head, "OW! OW!", and everyone runs for cover. It also clonks Reggie's drone out of the air.
- **Fog:** rolls in over part of town. Citizens get lost and wander, and walk into each other with a **BONK**. The lighthouse beam comes on.
- **Twister:** unlocks at 10 pranks. It rolls along the ground, scoops citizens up, spins them around, and drops them dizzy with stars circling their heads.

**New chain reactions** (the Almanac is now 24): Electric Slide, Who Saves the Lifeguard?, Fetch!, Meltdown, Brain Freeze, Sunburn Shiver, Bare-Headed Bonk, Fog Bump, Twister Toss.

**New challenges** (now 9): Meltdown Monday, Lost and Found (2 fog bumps), Good Dog (Pepper fetches 2 hats).

**Other changes**
- Chet has 2 new forecasts for the new tools.
- Perfect Storm still uses the original six tools.

## 0.1.0 — 2026-11-18
**First version**
- **Bayside:** a fishing pier and lighthouse, the bay, a garden, a kite field, an oak tree, the bus stop (with a puddle), the market and the gazebo.
- **The townsfolk**, each with their own routine:
  - **Gus:** fishes off the pier.
  - **Dot:** gardener, with a metal watering can.
  - **Kip:** a kid who flies a kite when it's windy.
  - **Reggie:** drone pilot.
  - **Mayor Plumley:** top hat, sash and speeches at the gazebo.
  - **Chet Barometer:** Channel 7's weatherman. He forecasts every 30 seconds and panics when you prove him wrong.
- **Six weather tools**, each with a short cooldown:
  - **Zap:** cartoon X-ray flash, then a sooty, twitching, frizzed-hair citizen.
  - **Static:** a citizen charged with static gives a big SNAP to the next person they bump into.
  - **Freeze:** an ice block and an icicle on the nose.
  - **Downpour:** a personal rain cloud that follows its target and fills the bus-stop puddle.
  - **Gust:** drag across the screen. Knocks people down, blows hats off, sends people into the bay.
  - **Pollen:** sneezing fits that blow other people's hats off.
- **Prank Almanac:** 15 chain reactions to discover. Bus Stop Buzz, Handshake Hazard, Fish Stick, Kite Conductor, Drone in a Tree, Hat Trick, Sneeze Domino, Soggy Speech, Watering Can Wallop, Thaw Shock, Swim Lesson, Double Trouble, Mass Chill, Wrong Again Chet, Perfect Storm.
- **Six mischief challenges**, with 1–3 stars depending on time: Shock Therapy, Cold Snap, Rain on His Parade, Three Strikes Chet, Rush Hour and Grounded.
- **The town fights back:**
  - Zap someone 3 times within 45 seconds and they put on rubber boots, which block zaps for 25 seconds.
  - The suspicion meter fills as you cause trouble. At full, the town protests with signs, and only **Sunshine** works until you calm them down.
- **Live Weather Mode:** the real weather in Milton, FL, from Open-Meteo, refreshed every 10 minutes.
  - Real day and night, with stars and the lighthouse beam.
  - Real clouds and rain. Rain outside fills the puddle and halves the Downpour cooldown.
  - Real wind flies Kip's kite.
- **Sound and music:** synthesized 8-bit sound effects, and the *Pixel Pressure System* chiptune as background music. Each can be turned off in Settings.
- **Progress** (the Almanac and stars) is saved on each device.
