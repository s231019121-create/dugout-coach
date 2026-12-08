import type { Side } from "./types.ts";

export type Category =
  | "Batting"
  | "Bat tracking"
  | "Zone"
  | "Field and run"
  | "Pitching";

export const CATEGORIES: Category[] = [
  "Batting",
  "Bat tracking",
  "Zone",
  "Field and run",
  "Pitching",
];

export type Metric = {
  id: string;
  name: string;
  zh: string;
  category: Category;
  unit: string;
  side: Side;
  band: string;
  about: string;
  aliases: string[];
};

type Row = Omit<Metric, "aliases"> & { aliases?: string[] };

const ROWS: Row[] = [
  { id: "age", name: "Age", zh: "球員年齡", category: "Batting", unit: "years", side: "any", band: "Context for load. Not a grade.", about: "Age decides how heavy the day can be. It is not a Statcast result.", aliases: ["年齡"] },
  { id: "ab", name: "At Bats", zh: "打數", category: "Batting", unit: "count", side: "hit", band: "A denominator, not a skill.", about: "At-bats leave out walks, hit-by-pitch, and sacrifices. Do not coach a swing off AB alone." },
  { id: "pa", name: "Plate Appearances", zh: "打席", category: "Batting", unit: "count", side: "hit", band: "Sample size.", about: "Plate appearances are the honest denominator for rate stats." },
  { id: "h", name: "Hits", zh: "安打", category: "Batting", unit: "count", side: "hit", band: "A result.", about: "Hits mix skill and luck. Pair them with xBA before you change a swing." },
  { id: "b1", name: "Singles", zh: "一壘安打", category: "Batting", unit: "count", side: "hit", band: "A result.", about: "Singles. Useful next to extra-base hits, not as a plan by themselves." },
  { id: "b2", name: "Doubles", zh: "二壘安打", category: "Batting", unit: "count", side: "hit", band: "A result.", about: "Doubles often show hard line drives. Still a result, not a drill." },
  { id: "b3", name: "Triples", zh: "三壘安打", category: "Batting", unit: "count", side: "hit", band: "A result.", about: "Triples mix contact with running. Park size moves this number." },
  { id: "hr", name: "Home Runs", zh: "全壘打", category: "Batting", unit: "count", side: "hit", band: "A result.", about: "Home runs are an outcome of exit velocity and launch, not a cue to uppercut." },
  { id: "so", name: "Strikeouts", zh: "三振", category: "Batting", unit: "count", side: "hit", band: "Count, then look at the rate.", about: "Raw strikeouts need plate appearances beside them. Then split chase from in-zone miss." },
  { id: "bb", name: "Walks", zh: "保送", category: "Batting", unit: "count", side: "hit", band: "Count, then look at the rate.", about: "Walks can be discipline or a pitcher missing. BB% is the coachable view." },
  { id: "k-pct", name: "Strikeout Rate", zh: "三振率", category: "Batting", unit: "%", side: "hit", band: "Under 18% is an elite teaching band. League average has lived near the low 20s.", about: "K% is a result. A high rate can be chase, in-zone whiff, or both. Do not prescribe power from K% alone.", aliases: ["k%", "k rate", "三振率"] },
  { id: "bb-pct", name: "Walk Rate", zh: "保送率", category: "Batting", unit: "%", side: "hit", band: "Over 10% is an elite teaching band.", about: "Walk rate is patience plus pitcher command. It does not by itself mean the swing is fine.", aliases: ["bb%", "walk rate", "保送率"] },
  { id: "avg", name: "AVG", zh: "打擊率", category: "Batting", unit: "rate", side: "hit", band: "Read it next to xBA.", about: "Batting average. BA minus xBA tells you how much of it is luck on balls in play." },
  { id: "slg", name: "SLG", zh: "長打率", category: "Batting", unit: "rate", side: "hit", band: "Read it next to xSLG.", about: "Slugging. A gap versus xSLG is luck, not a new swing." },
  { id: "obp", name: "OBP", zh: "上壘率", category: "Batting", unit: "rate", side: "hit", band: "Read it next to xOBP.", about: "On-base percentage mixes hits, walks, and hit-by-pitch." },
  { id: "ops", name: "OPS", zh: "整體攻擊指數", category: "Batting", unit: "rate", side: "hit", band: "Over .800 is an elite teaching band.", about: "OBP plus SLG. A handy summary, a poor diagnosis." },
  { id: "iso", name: "ISO", zh: "純長打率", category: "Batting", unit: "rate", side: "hit", band: "Over .200 is a power-hitter teaching band.", about: "Isolated power is SLG minus AVG. It says extra bases, not why." },
  { id: "babip", name: "BABIP", zh: "場內安打率", category: "Batting", unit: "rate", side: "hit", band: "Major-league teaching average is about .300.", about: "Batting average on balls in play. Far from .300 is often luck or a batted-ball mix, not a cue to rebuild the swing overnight." },
  { id: "rbi", name: "RBI", zh: "打點", category: "Batting", unit: "count", side: "hit", band: "Depends on who is on base.", about: "Runs batted in. Do not train RBI. Train the quality of contact." },
  { id: "r", name: "Runs", zh: "得分", category: "Batting", unit: "count", side: "hit", band: "A team context stat.", about: "Runs scored. Useful for a season story, not for today's station." },
  { id: "lob", name: "Left On Base", zh: "殘壘", category: "Batting", unit: "count", side: "hit", band: "A team context stat.", about: "Runners left on base. Not a swing metric." },
  { id: "tb", name: "Total Bases", zh: "壘打數", category: "Batting", unit: "count", side: "hit", band: "A counting version of slugging.", about: "Total bases. Same warning as SLG: outcome, not a drill." },
  { id: "sb", name: "Stolen Bases", zh: "盜壘", category: "Batting", unit: "count", side: "run", band: "Count them with caught stealing.", about: "Stolen bases without the success rate hide bad jumps." },
  { id: "cs", name: "Caught Stealing", zh: "盜壘失敗", category: "Batting", unit: "count", side: "run", band: "Read with SB.", about: "Caught stealing. The cost of the attempt." },
  { id: "sb-pct", name: "Stolen Base Rate", zh: "盜壘成功率", category: "Batting", unit: "%", side: "run", band: "Over 80% is an elite teaching band.", about: "Steal success. Under that, work the jump before you add volume." },
  { id: "xba", name: "xBA", zh: "期望打擊率", category: "Batting", unit: "rate", side: "hit", band: "Compare with AVG.", about: "Expected batting average from exit velocity and launch angle." },
  { id: "xslg", name: "xSLG", zh: "期望長打率", category: "Batting", unit: "rate", side: "hit", band: "Compare with SLG.", about: "Expected slugging from quality of contact." },
  { id: "xobp", name: "xOBP", zh: "期望上壘率", category: "Batting", unit: "rate", side: "hit", band: "Compare with OBP.", about: "Expected on-base percentage." },
  { id: "woba", name: "wOBA", zh: "加權上壘率", category: "Batting", unit: "rate", side: "hit", band: "Over .360 is an elite teaching band.", about: "Weighted on-base average. It values a walk and a home run differently, as it should." },
  { id: "xwoba", name: "xwOBA", zh: "期望加權上壘率", category: "Batting", unit: "rate", side: "hit", band: "Over .360 is an elite teaching band.", about: "Expected wOBA. wOBA minus xwOBA is luck, not a drill." },
  { id: "xiso", name: "xISO", zh: "期望純長打率", category: "Batting", unit: "rate", side: "hit", band: "Over .200 is an elite teaching band.", about: "Expected isolated power from contact quality." },
  { id: "wobacon", name: "wOBAcon", zh: "擊球時加權上壘", category: "Batting", unit: "rate", side: "hit", band: "Over .400 is an elite teaching band.", about: "wOBA on contact only. It takes strikeouts and walks out of the picture." },
  { id: "xwobacon", name: "xwOBAcon", zh: "期望擊球加權上壘", category: "Batting", unit: "rate", side: "hit", band: "Over .400 is an elite teaching band.", about: "Expected wOBA on contact." },
  { id: "bacon", name: "BACON", zh: "擊球打擊率", category: "Batting", unit: "rate", side: "hit", band: "Compare with xBACON.", about: "Batting average on contact." },
  { id: "xbacon", name: "xBACON", zh: "期望擊球打擊率", category: "Batting", unit: "rate", side: "hit", band: "Compare with BACON.", about: "Expected batting average on contact." },
  { id: "ba-xba", name: "BA minus xBA", zh: "打擊率減期望值", category: "Batting", unit: "rate", side: "hit", band: "Near zero is normal. Negative is unlucky, positive is lucky.", about: "Luck gap on batting average. Do not rebuild a swing to chase it." },
  { id: "slg-xslg", name: "SLG minus xSLG", zh: "長打率減期望值", category: "Batting", unit: "rate", side: "hit", band: "Near zero is normal.", about: "Slugging luck gap. Same rule: do not train luck." },
  { id: "woba-xwoba", name: "wOBA minus xwOBA", zh: "加權上壘減期望值", category: "Batting", unit: "rate", side: "hit", band: "Near zero is normal.", about: "wOBA luck gap. A plan does not target this number." },
  { id: "bat-speed", name: "Bat Speed", zh: "揮棒速度", category: "Bat tracking", unit: "mph", side: "hit", band: "75 mph and up is the fast-swing band. 71–74 is a teaching average. Under 70 is below that average.", about: "Swing speed at contact. Raise it only after contact quality is honest. A fast messy swing is still a messy swing.", aliases: ["bat speed", "揮棒速", "棒速"] },
  { id: "fast-swing", name: "Fast Swing Rate", zh: "快速揮棒比率", category: "Bat tracking", unit: "%", side: "hit", band: "Share of swings at 75 mph or more. Over 40% is an elite teaching band.", about: "How often the swing is actually fast, not just the average of a few hot swings." },
  { id: "blasts-contact", name: "Blasts per Contact", zh: "擊中時爆發比率", category: "Bat tracking", unit: "%", side: "hit", band: "Over 20% is an elite teaching band.", about: "High bat speed plus sweet-spot contact, divided by contact. Speed and the barrel meeting the ball." },
  { id: "blasts-swing", name: "Blasts per Swing", zh: "每揮棒爆發比率", category: "Bat tracking", unit: "%", side: "hit", band: "Over 15% is an elite teaching band.", about: "The same blast idea divided by all swings, so whiffs count against you." },
  { id: "squared-contact", name: "Squared-Up per Contact", zh: "打實比率（擊中）", category: "Bat tracking", unit: "%", side: "hit", band: "Over 35% is an elite teaching band.", about: "How much of the exit velocity available from that bat speed and pitch speed you actually got, on contact.", aliases: ["squared-up", "squared up", "squared"] },
  { id: "squared-swing", name: "Squared-Up per Swing", zh: "打實比率（揮棒）", category: "Bat tracking", unit: "%", side: "hit", band: "No single elite cut. Higher is better if contact is real.", about: "Squared-up rate per swing. Whiffs pull it down." },
  { id: "swing-length", name: "Swing Length", zh: "揮棒路徑長度", category: "Bat tracking", unit: "ft", side: "hit", band: "The old note called under 7.0 ft compact and elite. Do not treat short as automatically good.", about: "Distance the bat head travels. A long swing with speed and squared-up contact is fine. A short slow swing is not a badge." },
  { id: "swords", name: "Swords", zh: "被壓制的揮棒", category: "Bat tracking", unit: "count or rate", side: "hit", band: "Lower is better.", about: "Awkward swings the pitcher forced. The fix is usually the pitch you swung at, not more strength." },
  { id: "attack-angle", name: "Attack Angle", zh: "攻擊角", category: "Bat tracking", unit: "deg", side: "hit", band: "8° to 15° is a line-drive teaching window, not a law on every pitch.", about: "Vertical bat angle at contact. Match the pitch. One number cannot fit a high fastball and a low breaking ball.", aliases: ["attack angle", "攻擊角"] },
  { id: "attack-direction", name: "Attack Direction", zh: "攻擊方向", category: "Bat tracking", unit: "pull / center / oppo", side: "hit", band: "A spray description.", about: "Horizontal swing direction. Pull, center, or opposite. Do not force pull if the miss is timing." },
  { id: "ideal-attack", name: "Ideal Attack Angle Rate", zh: "理想攻擊角比率", category: "Bat tracking", unit: "%", side: "hit", band: "Over 25% inside the teaching window is an elite band.", about: "How often the swing is in the chosen attack-angle window." },
  { id: "swing-tilt", name: "Swing Path Tilt", zh: "揮棒平面傾角", category: "Bat tracking", unit: "deg", side: "hit", band: "Match it to the pitch plane.", about: "Tilt of the swing plane. A cue, not a leaderboard." },
  { id: "avg-ev", name: "Average Exit Velocity", zh: "平均擊球初速", category: "Bat tracking", unit: "mph", side: "hit", band: "Over 90 mph is an elite teaching band.", about: "Average exit speed. Under it, check bat speed and squared-up before you add a medicine ball.", aliases: ["avg ev", "exit velo", "exit velocity", "初速", "擊球初速"] },
  { id: "max-ev", name: "Max Exit Velocity", zh: "最高擊球初速", category: "Bat tracking", unit: "mph", side: "hit", band: "Over 110 mph is an elite teaching band.", about: "Peak exit speed. A ceiling, not the day-to-day plan.", aliases: ["max ev", "peak ev", "最大初速"] },
  { id: "avg-la", name: "Average Launch Angle", zh: "平均發射角", category: "Bat tracking", unit: "deg", side: "hit", band: "10° to 25° is the line-drive teaching window.", about: "Average launch angle. Under about 8° with a pile of ground balls is a flat swing, not a cue to uppercut harder.", aliases: ["avg la", "launch angle", "仰角", "發射角"] },
  { id: "sweet-spot", name: "Sweet-Spot Rate", zh: "甜區仰角比率", category: "Bat tracking", unit: "%", side: "hit", band: "Launch between 8° and 32°. Over 35% is an elite teaching band.", about: "Sweet-spot is a launch-angle bucket. It is not a barrel. A barrel also needs exit velocity." },
  { id: "barrels", name: "Barrels", zh: "出色擊球數", category: "Bat tracking", unit: "count", side: "hit", band: "Count them, then use the rate.", about: "Barrels: exit velocity at least 98 mph plus a launch window that starts narrow and opens as speed climbs." },
  { id: "barrel-pct", name: "Barrel Rate", zh: "出色擊球率", category: "Bat tracking", unit: "%", side: "hit", band: "Over 10% is an elite teaching band for a power profile.", about: "Barrel rate. Do not teach it as 'any ball between 8° and 32°'. That window is sweet-spot, and it ignores exit velocity." },
  { id: "solid-contact", name: "Solid Contact Rate", zh: "扎實擊球率", category: "Bat tracking", unit: "%", side: "hit", band: "Over 8% is an elite teaching band.", about: "Hard contact that just misses the barrel class." },
  { id: "hard-hit", name: "Hard-Hit Rate", zh: "強擊球率", category: "Bat tracking", unit: "%", side: "hit", band: "Exit velocity at least 95 mph. Over 40% is an elite teaching band.", about: "Share of batted balls at 95 mph or more.", aliases: ["hard hit", "hard-hit"] },
  { id: "ev50", name: "EV50", zh: "前半強擊初速", category: "Bat tracking", unit: "mph", side: "hit", band: "Average of the top half of exit velocities. Over 102 mph is an elite teaching band.", about: "EV50 ignores the weak mishits and shows the speed you have when you are on time." },
  { id: "z-swing", name: "Zone Swing Rate", zh: "好球帶出棒率", category: "Zone", unit: "%", side: "hit", band: "Over 70% is a solid teaching band.", about: "Swings at pitches in the zone. Too low and you are taking strikes. Too high is not the same disease as chase." },
  { id: "z-whiff", name: "Zone Whiff Rate", zh: "好球帶揮空率", category: "Zone", unit: "%", side: "hit", band: "Under 15% is a good teaching band.", about: "Misses in the zone. This is contact, not discipline. A medicine ball does not fix it.", aliases: ["z-whiff", "z whiff", "好球帶揮空"] },
  { id: "o-swing", name: "Chase Rate", zh: "追打率", category: "Zone", unit: "%", side: "hit", band: "Out-of-zone swing rate. Under 25% is an elite teaching band. League chase often sits high 20s to about 30.", about: "Swings at pitches off the plate. The station is takes and called balls, not rotational power.", aliases: ["o-swing", "oswing", "chase", "chase rate", "追打", "出棒追"] },
  { id: "o-contact", name: "Out-of-Zone Contact", zh: "壞球帶擊中率", category: "Zone", unit: "%", side: "hit", band: "Contact on pitches you should often take.", about: "Hitting balls out of the zone can be a gift or a bad habit. Pair it with chase rate." },
  { id: "meatball", name: "Meatball Rate", zh: "正中紅心比率", category: "Zone", unit: "%", side: "pitch", band: "Under 5% is an elite teaching band for a pitcher.", about: "Pitches down the middle. A pitcher goal, not a hitter goal." },
  { id: "meatball-swing", name: "Meatball Swing Rate", zh: "紅心出棒率", category: "Zone", unit: "%", side: "hit", band: "Over 75% is a hitter teaching target.", about: "You should swing at the ball left over the middle. Taking those is a different problem from chase." },
  { id: "zone-pct", name: "Zone Rate", zh: "好球帶比率", category: "Zone", unit: "%", side: "pitch", band: "Teaching average is about 48–52%.", about: "Share of pitches in the zone. Mostly a pitcher fact." },
  { id: "in-zone-contact", name: "In-Zone Contact", zh: "好球帶擊中率", category: "Zone", unit: "%", side: "hit", band: "Over 85% is an elite teaching band.", about: "Contact on strikes. The partner of zone whiff." },
  { id: "edge", name: "Edge Rate", zh: "邊角比率", category: "Zone", unit: "%", side: "pitch", band: "Over 42% is an elite teaching band for a pitcher.", about: "Pitches on the edges of the zone. Location, not raw velocity." },
  { id: "whiff", name: "Whiff Rate", zh: "揮空率", category: "Zone", unit: "%", side: "any", band: "Hitter: under 20% is a good teaching band. Pitcher: over 30% is an elite teaching band.", about: "Misses divided by swings. Read it with the role. A pitcher's whiff is the job. A hitter's whiff in the zone is contact.", aliases: ["whiff", "揮空率", "揮空"] },
  { id: "swing-pct", name: "Swing Rate", zh: "出棒率", category: "Zone", unit: "%", side: "hit", band: "About 45–50% is a normal teaching range.", about: "Overall swing rate. Split it into zone and chase before you coach it." },
  { id: "gb", name: "Ground Ball Rate", zh: "滾地球率", category: "Zone", unit: "%", side: "hit", band: "Over 55% plus a flat launch angle is a ground-ball leak.", about: "Ground balls. Not evil. A problem when they are the only thing you hit.", aliases: ["gb%", "ground ball", "滾地球"] },
  { id: "fb", name: "Fly Ball Rate", zh: "高飛球率", category: "Zone", unit: "%", side: "hit", band: "A mix stat.", about: "Fly balls. In the air is not the same as a line drive." },
  { id: "ld", name: "Line Drive Rate", zh: "平飛球率", category: "Zone", unit: "%", side: "hit", band: "Over 20% is an elite teaching band.", about: "Line drives. The batted-ball shape most hitters should live in." },
  { id: "popup", name: "Popup Rate", zh: "內飛球率", category: "Zone", unit: "%", side: "hit", band: "Lower is better.", about: "Popups. Often a steep, late, or under swing. Do not answer them with more uppercut." },
  { id: "pop-2b", name: "Pop Time to Second", zh: "二壘傳球時間", category: "Field and run", unit: "s", side: "catch", band: "Under 1.90 s is an elite teaching band. About 2.00 s is ordinary.", about: "Catcher throw to second, from catch to glove. A lot of the time is the feet and the exchange, not arm strength.", aliases: ["pop time", "pop time 2b", "傳二壘"] },
  { id: "pop-3b", name: "Pop Time to Third", zh: "三壘傳球時間", category: "Field and run", unit: "s", side: "catch", band: "Under 1.85 s is an elite teaching band.", about: "Throw to third. Same idea: exchange and feet before velocity." },
  { id: "exchange", name: "Exchange", zh: "換手時間", category: "Field and run", unit: "s", side: "catch", band: "Under 0.70 s is an elite teaching band.", about: "Glove to throwing hand. Train this before you train the arm." },
  { id: "arm-strength", name: "Arm Strength", zh: "臂力球速", category: "Field and run", unit: "mph", side: "field", band: "Over 88 mph is an elite teaching band for a throw.", about: "Throwing velocity from a fielder. It does not fix a late exchange or a bad route." },
  { id: "oaa", name: "Outs Above Average", zh: "高於平均出局數", category: "Field and run", unit: "outs", side: "field", band: "Over +5 is an elite teaching band. Over +10 is a Gold Glove conversation.", about: "Defensive outs versus average. A season number, not a single-rep cue." },
  { id: "sprint", name: "Sprint Speed", zh: "衝刺速度", category: "Field and run", unit: "ft/s", side: "run", band: "30.0 ft/s and up is the bolt band. About 27.0 ft/s is a teaching average.", about: "Feet per second on a real sprint. Train the first 10 yards before you add poles.", aliases: ["sprint speed", "跑速"] },
  { id: "bolts", name: "Bolts", zh: "極速衝刺次數", category: "Field and run", unit: "count", side: "run", band: "A run at 30.0 ft/s or faster counts as one bolt.", about: "Bolts are an output. You do not drill the label. You drill acceleration." },
  { id: "ip", name: "Innings Pitched", zh: "投球局數", category: "Pitching", unit: "innings", side: "pitch", band: "Workload, not quality.", about: "Innings. Use them to cap the week, not to judge a pitch." },
  { id: "era", name: "ERA", zh: "防禦率", category: "Pitching", unit: "runs", side: "pitch", band: "Under 3.50 is an elite teaching band.", about: "Earned run average. It includes defense and luck. Do not build a bullpen off ERA alone." },
  { id: "whip", name: "WHIP", zh: "每局被上壘率", category: "Pitching", unit: "baserunners", side: "pitch", band: "Under 1.15 is an elite teaching band.", about: "Walks plus hits per inning. A mix of command and contact allowed." },
  { id: "k-pct-pitch", name: "Pitcher Strikeout Rate", zh: "投手三振率", category: "Pitching", unit: "%", side: "pitch", band: "Higher is better. Do not copy the hitter band.", about: "Pitcher K%. The hitter goal of a low K% does not apply here." },
  { id: "bb-pct-pitch", name: "Pitcher Walk Rate", zh: "投手保送率", category: "Pitching", unit: "%", side: "pitch", band: "Lower is better.", about: "Pitcher walk rate. A command problem before it is an arm-speed problem." },
  { id: "arm-angle", name: "Arm Angle", zh: "出手角度", category: "Pitching", unit: "deg", side: "pitch", band: "A description of the slot, not a target to chase.", about: "Arm slot at release. Induced vertical break only makes sense next to this." },
  { id: "spin", name: "Spin Rate", zh: "轉速", category: "Pitching", unit: "rpm", side: "pitch", band: "Four-seam teaching band over 2400 rpm. Curveball teaching band over 2800 rpm.", about: "Spin rate. Raw spin without axis and slot can lie. Efficiency and tilt matter." },
  { id: "ivb", name: "Induced Vertical Break", zh: "誘導垂直位移", category: "Pitching", unit: "in", side: "pitch", band: "Over 18 inches is a high-ride teaching band for a high slot, not a rule for every arm.", about: "Ride against gravity, in inches. A lower slot will not live at 18 inches. Do not cue a pitcher to 'throw up' to chase it.", aliases: ["ivb", "induced vertical break", "誘導垂直"] },
  { id: "h-break", name: "Horizontal Break", zh: "水平位移", category: "Pitching", unit: "in", side: "pitch", band: "Read it by pitch type, not as one cut line.", about: "Sideways movement in inches. Shape versus that pitcher's own average matters more than a league sticker." },
  { id: "pitch-4seam", name: "Four-Seam", zh: "四縫線快速球", category: "Pitching", unit: "pitch", side: "pitch", band: "Judge ride against arm angle.", about: "Four-seam fastball. Ride, location, and arm angle together. Not velocity alone." },
  { id: "pitch-sinker", name: "Sinker", zh: "伸卡球", category: "Pitching", unit: "pitch", side: "pitch", band: "Arms-side run and depth.", about: "Sinker. Do not grade it with a four-seam ride number." },
  { id: "pitch-cutter", name: "Cutter", zh: "卡特球", category: "Pitching", unit: "pitch", side: "pitch", band: "Small glove-side cut.", about: "Cutter. Late, short movement. Not a sweeper." },
  { id: "pitch-slider", name: "Slider", zh: "滑球", category: "Pitching", unit: "pitch", side: "pitch", band: "Glove-side depth.", about: "Slider. Shape and location, then whiff. Not a max-effort medicine ball." },
  { id: "pitch-sweeper", name: "Sweeper", zh: "橫向滑球", category: "Pitching", unit: "pitch", side: "pitch", band: "Large glove-side sweep.", about: "Sweeper. Horizontal first. Do not confuse it with a traditional slider in the library." },
  { id: "pitch-curve", name: "Curveball", zh: "曲球", category: "Pitching", unit: "pitch", side: "pitch", band: "Topspin depth. Spin teaching band over 2800 rpm.", about: "Curveball. Depth and location over raw spin." },
  { id: "pitch-change", name: "Changeup", zh: "變速球", category: "Pitching", unit: "pitch", side: "pitch", band: "Speed gap and arm-side fade, same arm speed.", about: "Changeup. The tell is slowing the arm down. Train speed contrast, not a softer body." },
  { id: "pitch-splitter", name: "Splitter", zh: "指叉球", category: "Pitching", unit: "pitch", side: "pitch", band: "Late drop, fastball arm speed.", about: "Splitter. Late depth. Work it on non-pen days only as feel, not as max intent." },
];

export const METRICS: Metric[] = ROWS.map((row) => ({
  ...row,
  aliases: row.aliases ?? [],
}));

const BY_ID = new Map(METRICS.map((metric) => [metric.id, metric]));

export function metricById(id: string): Metric | undefined {
  return BY_ID.get(id);
}

export function searchMetrics(query: string): Metric[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return METRICS;
  return METRICS.filter((metric) => {
    const hay = [metric.id, metric.name, metric.zh, metric.about, metric.band, metric.category, ...metric.aliases]
      .join("\n")
      .toLowerCase();
    return hay.includes(needle);
  });
}

export const ORIGIN_NAMES = METRICS.map((metric) => metric.name);
