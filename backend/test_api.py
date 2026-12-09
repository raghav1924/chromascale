import unittest
from backend.main import audit_oklch_wcag, BUILTIN_PALETTES


class TestChromaScaleBackend(unittest.TestCase):
    def test_builtin_palettes_exist(self):
        self.assertGreaterEqual(len(BUILTIN_PALETTES), 6)

    def test_audit_oklch_wcag(self):
        res = audit_oklch_wcag(hue=258, chroma=0.21)
        self.assertEqual(res["totalStops"], 11)
        self.assertGreaterEqual(res["aaCompliantStops"], 9)


if __name__ == "__main__":
    unittest.main()
