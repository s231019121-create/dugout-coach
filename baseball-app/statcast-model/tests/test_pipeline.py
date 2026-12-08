import unittest

from statcast_model.pipeline import (
    average_bat_speed,
    barrel_window,
    is_barrel,
    is_blast,
    is_fast_swing,
    is_hard_hit,
    is_squared_up,
    is_sweet_spot,
)


class BarrelTests(unittest.TestCase):
    def test_published_points(self):
        self.assertIsNone(barrel_window(97.9))
        self.assertEqual(barrel_window(98), (26, 30))
        self.assertEqual(barrel_window(99), (25, 31))
        self.assertEqual(barrel_window(100), (24, 33))
        self.assertEqual(barrel_window(116), (8, 50))
        self.assertEqual(barrel_window(120), (8, 50))

    def test_published_edges(self):
        self.assertFalse(is_barrel(98, 25))
        self.assertTrue(is_barrel(98, 26))
        self.assertTrue(is_barrel(98, 30))
        self.assertFalse(is_barrel(98, 31))
        self.assertFalse(is_barrel(99, 24))
        self.assertTrue(is_barrel(99, 25))
        self.assertTrue(is_barrel(99, 31))
        self.assertFalse(is_barrel(99, 32))
        self.assertFalse(is_barrel(100, 23))
        self.assertTrue(is_barrel(100, 24))
        self.assertTrue(is_barrel(100, 33))
        self.assertFalse(is_barrel(100, 34))
        self.assertFalse(is_barrel(116, 7))
        self.assertTrue(is_barrel(116, 8))
        self.assertTrue(is_barrel(116, 50))
        self.assertFalse(is_barrel(116, 51))
        self.assertFalse(is_barrel(97, 28))

    def test_interpolation_before_the_cap(self):
        self.assertEqual(barrel_window(115), (9, 48))
        self.assertFalse(is_barrel(115, 8))
        self.assertTrue(is_barrel(115, 9))
        self.assertTrue(is_barrel(115, 48))
        self.assertFalse(is_barrel(115, 49))

    def test_sweet_spot_is_not_a_barrel(self):
        self.assertTrue(is_sweet_spot(8))
        self.assertTrue(is_sweet_spot(32))
        self.assertFalse(is_sweet_spot(7))
        self.assertFalse(is_sweet_spot(33))
        self.assertTrue(is_hard_hit(95))
        self.assertFalse(is_hard_hit(94.9))
        self.assertFalse(is_barrel(100, 20))
        self.assertTrue(is_sweet_spot(20))
        self.assertTrue(is_hard_hit(100))


class SwingTests(unittest.TestCase):
    def test_blast_example_from_the_glossary(self):
        self.assertTrue(is_blast(80, 90))
        self.assertFalse(is_blast(80, 80))
        self.assertTrue(is_squared_up(80))
        self.assertTrue(is_squared_up(0.8))
        self.assertFalse(is_squared_up(79.9))

    def test_fast_swing_and_average(self):
        self.assertTrue(is_fast_swing(75))
        self.assertFalse(is_fast_swing(74.9))
        self.assertEqual(average_bat_speed([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), sum(range(2, 11)) / 9)
        self.assertEqual(average_bat_speed([68]), 68)


if __name__ == "__main__":
    unittest.main()
