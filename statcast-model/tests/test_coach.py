import unittest

from statcast_model.coach import Chart, decide


class OrderTests(unittest.TestCase):
    def test_chase_beats_a_slow_bat(self):
        decision = decide(Chart(o_swing=32, bat_speed=60, squared_contact=40))
        self.assertEqual(decision.deficit, "decision")
        self.assertEqual(decision.med_ball, "none")

    def test_contact_beats_power(self):
        decision = decide(Chart(z_whiff=20, bat_speed=60))
        self.assertEqual(decision.deficit, "contact")

    def test_power_uses_the_studio_line_not_75(self):
        decision = decide(Chart(bat_speed=70, squared_contact=40, z_whiff=10, whiff=18))
        self.assertEqual(decision.deficit, "power")
        held = decide(Chart(bat_speed=72, squared_contact=40, z_whiff=10, whiff=18))
        self.assertEqual(held.deficit, "maintain")

    def test_pain_and_game_day_first(self):
        self.assertEqual(decide(Chart(pain=5, o_swing=40)).deficit, "pain")
        self.assertEqual(decide(Chart(pain=3, bat_speed=60)).deficit, "recovery")
        self.assertEqual(decide(Chart(days_to_game=0, bat_speed=60)).deficit, "pregame")

    def test_pitcher_does_not_get_the_hitter_power_day(self):
        decision = decide(Chart(position="pitcher", question="power", bat_speed=60))
        self.assertEqual(decision.deficit, "pitcher-power")


if __name__ == "__main__":
    unittest.main()
