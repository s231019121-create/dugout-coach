# What the public Statcast pipeline actually is

Read this before treating a number in the studio as an official cut. Sources are the MLB glossary unless a line says otherwise. Nothing here was fit on a private dataset.

## Capture

From 2015 through 2019, Statcast was cameras plus radar. In 2020 the in-game tracker became Hawk-Eye, a high-speed optical system. MLB says that change raised the share of batted balls that get tracked from roughly 89% to 99%. The same glossary notes biomechanical player tracking, bat tracking from the second half of 2023, and newer swing-path metrics after that.

Bat-tracking numbers that the public sees are taken at the plate. Sports Business Journal, 13 May 2024, reported the public leaderboard and described five 300-frame-per-second Hawk-Eye cameras trained on home plate. That article is a report of MLB's release, not a glossary page.

The pipeline, in engineer order:

1. Cameras see the ball, the players, and the bat.
2. The track is placed on a field coordinate system.
3. The pitch path is fit from release to the plate. The batted-ball path is fit from contact.
4. Events are marked: release, plate, contact, bounce, fielder touch, the catcher's throw.
5. Speeds and angles are read off those tracks.
6. A later layer names the pitch type and the batted-ball class.
7. Baseball Savant publishes the rows. This package does not download them.

A phone video is not this pipeline. Pose dots on a clip are not exit velocity.

## Numbers the glossary defines

| Measure | Unit | Published rule |
|---|---|---|
| Exit velocity | mph | How hard the ball was hit. |
| Launch angle | degrees | How high it left the bat. |
| Hard-hit | mph | Exit velocity of 95 or higher. Rate is the share of batted balls. |
| Sweet-spot | degrees | Launch angle from 8 to 32. This is not a barrel. |
| Barrel | mph and degrees | Comparable hits have produced at least a .500 expected batting average and a 1.500 expected slugging percentage since 2015. Floor is 98 mph. At 98 the window is 26–30. At 99 it is 25–31. At 100 it is 24–33. The window keeps opening. At 116 and above it is 8–50. |
| Bat speed | mph | Speed of the sweet spot of the bat at contact, or at where contact would have been on a miss. |
| Sprint speed | feet per second | Top speed in a player's fastest one-second window. A season figure averages the top half of qualified runs. |
| Pop time | seconds | Catcher receive to the ball arriving at the base. |

Barrel source: [MLB barrel glossary](https://www.mlb.com/glossary/statcast/barrel). Hard-hit: [hard-hit rate](https://www.mlb.com/glossary/statcast/hard-hit-rate). Sweet-spot: [sweet spot](https://www.mlb.com/glossary/statcast/sweet-spot). The rest of the table is from the [Statcast glossary](https://www.mlb.com/glossary/statcast).

MLB does not print every barrel window from 101 to 115. This code drops the lower edge one degree per mph and raises the upper edge one degree per mph after 100, and applies the last upper degree at 116 so that 116 is 8–50. That middle stretch is labeled as interpolation in `pipeline.py`.

## Bat tracking, which is not the same as a barrel

From the glossary:

- A blast's strict rule is percent squared up, times 100, plus bat speed, at least 164.
- The worked example is 80 mph and 90 percent squared up, which sums to 170 and is a blast.

Squared-up, as Sports Business Journal reported MLB's 2024 definition: for a given bat speed and pitch speed, MLB has a highest possible exit velocity. Contact that reaches at least 80 percent of that maximum is squared up. MLB has not published that maximum as a formula on the glossary page. This package will not invent one. Pass the percent in, or leave blast unknown.

The same SBJ report said the public average bat speed is the mean of the fastest 90 percent of tracked competitive swings, so bunts and check swings do not drag the average down. `average_bat_speed` does that, using the ceiling of 90 percent.

A fast swing is widely described as 75 mph or more with that bat-tracking release. The studio's power day starts under 71 mph. Those are different cuts. The report in this package says which one fired.

## What this package refuses to pretend

- xBA, xSLG, and xwOBA are outcome models on exit velocity and launch angle. They are not recomputed here.
- Catch probability needs distance, time, direction, and the wall. Not here.
- Pitch movement, spin axis, and pitch-type labels need the pitch track. Not here.
- No file in this repository calls `api.x.ai` or any other model host.
