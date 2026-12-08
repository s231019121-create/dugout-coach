import unittest

from dugout_coach.engine import build_reply, parse_chart

HITTER = {"position": "hitter", "age_band": "hs", "pain": 0, "days_to_game": 3}


class EngineTest(unittest.TestCase):
    def test_cantonese_line(self):
        values = parse_chart("揮棒速 76.2mph，揮空率 31%，初速 102mph")
        self.assertEqual(values["bat-speed"], 76.2)
        self.assertEqual(values["whiff"], 31)

    def test_power_not_chase(self):
        power = build_reply("Build today", "Bat speed: 68 mph\nWhiff%: 16%\nChase%: 22%\nSquared-up / Contact: 38%", True, HITTER)
        self.assertEqual(power["card"]["deficit"], "power")
        self.assertEqual(power["card"]["med_ball"], "hitter")
        chase = build_reply("medicine balls for power", "Bat speed: 74 mph\nChase%: 36%\nZ-Whiff%: 12%", True, HITTER)
        self.assertEqual(chase["card"]["deficit"], "decision")
        self.assertEqual(chase["card"]["med_ball"], "none")

    def test_memory_and_pitcher(self):
        reply = build_reply(
            "What should I do after training?",
            "",
            False,
            HITTER,
            [{"role": "user", "content": "Bat speed: 68 mph\nWhiff%: 16%\nSquared-up / Contact: 38%"}],
        )
        self.assertIn("Bat Speed 68", reply["memory"])
        self.assertEqual(reply["card"]["deficit"], "power")
        pitcher = build_reply("I need a power day", "", False, {"position": "pitcher", "age_band": "hs", "pain": 0, "days_to_game": 3})
        self.assertEqual(pitcher["card"]["med_ball"], "pitcher")


if __name__ == "__main__":
    unittest.main()
