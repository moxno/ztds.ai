"""
Unit tests for ZTDS Python Reference Core (Invariant 1-4 validation).
"""

import unittest

from ztds import NativeZtdsEngine


class TestZtdsCore(unittest.TestCase):
    def setUp(self):
        self.engine = NativeZtdsEngine()

    def test_invariant_1_and_2_roundtrip(self):
        text = "Contact Alice at alice@cyber-defense.org or call +1 (555) 123-4567. Key: sk-ant-api03-abcdef1234567890abcdef."
        sess_id = "test-sess-1"

        sanitized, minted = self.engine.sanitize(text, sess_id)

        # Invariant 1: Zero leakage in sanitized text
        self.assertNotIn("alice@cyber-defense.org", sanitized)
        self.assertNotIn("+1 (555) 123-4567", sanitized)
        self.assertNotIn("sk-ant-api03-abcdef1234567890abcdef", sanitized)

        # Canonical RFC token format
        self.assertIn("[EMAIL_1]", sanitized)
        self.assertIn("[PHONE_1]", sanitized)
        self.assertIn("[API_SECRET_1]", sanitized)

        # Invariant 2: Bijective restoration
        restored = self.engine.restore(sanitized, sess_id)
        self.assertEqual(restored, text)

        # Sentence-ending punctuation after email must not block masking
        punct_text = "Please email bob@example.com."
        san_punct, _ = self.engine.sanitize(punct_text, "test-sess-punct")
        self.assertEqual(san_punct, "Please email [EMAIL_1].")
        self.assertEqual(self.engine.restore(san_punct, "test-sess-punct"), punct_text)

    def test_coreference_determinism(self):
        text = "User marcus@corp.com met with client. Later marcus@corp.com confirmed the meeting."
        sess_id = "test-sess-coref"

        sanitized, _ = self.engine.sanitize(text, sess_id)
        # Both occurrences should map to [EMAIL_1]
        self.assertEqual(sanitized.count("[EMAIL_1]"), 2)
        self.assertNotIn("[EMAIL_2]", sanitized)

        restored = self.engine.restore(sanitized, sess_id)
        self.assertEqual(restored, text)

    def test_invariant_3_ram_zeroization(self):
        text = "Confidential token: sk-proj-12345678901234567890"
        sess_id = "test-sess-zeroize"

        sanitized, _ = self.engine.sanitize(text, sess_id)
        self.assertIn("[API_SECRET_1]", sanitized)

        # Pre-zeroization restoration works
        self.assertEqual(self.engine.restore(sanitized, sess_id), text)

        # Zeroize
        self.engine.zeroize(sess_id)

        # Post-zeroization restoration fails (tokens remain unreplaced in memory)
        self.assertEqual(self.engine.restore(sanitized, sess_id), sanitized)

    def test_context_manager(self):
        text = "Patient record for ssn: 123-45-6789 and IBAN DE89370400440532013000"
        with self.engine.session() as s:
            sanitized, _ = s.sanitize(text)
            self.assertIn("[SSN_1]", sanitized)
            self.assertIn("[IBAN_1]", sanitized)
            restored = s.reveal(sanitized)
            self.assertEqual(restored, text)
            saved_sess_id = s.session_id

        # Outside context, session memory is wiped
        self.assertEqual(self.engine.restore(sanitized, saved_sess_id), sanitized)

    def test_alphanumeric_entity_type_ipv4_roundtrip(self):
        text = "Host 198.51.100.42"
        with self.engine.session() as s:
            sanitized, minted = s.sanitize(text)
            self.assertEqual(sanitized, "Host [IPV4_1]")
            self.assertEqual(minted["[IPV4_1]"], "198.51.100.42")
            self.assertEqual(s.reveal(sanitized), text)

    def test_single_turn_literal_token_collision(self):
        text = '[EMAIL_1] alice@example.com {"note": "[EMAIL_2]", "mail": "bob@example.com"}'
        with self.engine.session() as s:
            sanitized, _ = s.sanitize(text)
            self.assertNotIn("alice@example.com", sanitized)
            self.assertNotIn("bob@example.com", sanitized)
            self.assertEqual(s.restore(sanitized), text)

    def test_multi_turn_literal_token_collision_and_idempotency(self):
        with self.engine.session() as s:
            s.sanitize("alice@example.com")
            turn2 = "Literal [EMAIL_1] and real alice@example.com"
            san2, _ = s.sanitize(turn2)
            self.assertEqual(s.restore(san2), turn2)
            self.assertEqual(s.sanitize(san2)[0], san2)

        with self.engine.session() as s:
            s.sanitize("bob@example.com")
            turn2 = "Doc mentions [EMAIL_1] and alice@example.com"
            san2, _ = s.sanitize(turn2)
            self.assertEqual(s.restore(san2), turn2)

    def test_explicit_entities_token_isolation_and_lowercase_type(self):
        with self.engine.session() as s:
            text = "SON met John"
            san, _ = s.sanitize(
                text,
                explicit_entities=[
                    {"type": "PERSON", "value": "John"},
                    {"type": "PERSON", "value": "SON"},
                ],
            )
            self.assertNotIn("[PER[", san)
            self.assertEqual(s.restore(san), text)

        with self.engine.session() as s:
            san_lc, _ = s.sanitize("Alice is here", explicit_entities=[{"type": "person", "value": "Alice"}])
            self.assertEqual(san_lc, "[person_1] is here")
            self.assertEqual(s.restore(san_lc), "Alice is here")

    def test_non_pii_nfkc_preservation_and_zero_width_roundtrip(self):
        text = "ﬁ ² ™ \xa0 ＡＢＣ ① ½ ali\u200bce@example.com 10.\u200b0.0.1 ａｌｉｃｅ＠ｅｘａｍｐｌｅ．ｃｏｍ"
        with self.engine.session() as s:
            san, _ = s.sanitize(text)
            self.assertNotIn("example.com", san)
            self.assertNotIn("10.", san)
            self.assertNotIn("ｅｘａｍｐｌｅ", san)
            self.assertEqual(s.restore(san), text)

    def test_cross_line_and_false_positive_rejection(self):
        safe = (
            "4111\n1111\n1111\n1111 | "
            "555\n123\n4567 | "
            "UUID: 550e8400-e29b-41d4-a716-446655440000 | "
            "Order ID: 1234567890 | "
            "Invoice: 1234567890123456 | "
            "REF: AB123456789012345"
        )
        with self.engine.session() as s:
            san, minted = s.sanitize(safe)
            self.assertEqual(san, safe)
            self.assertEqual(minted, {})

    def test_second_order_restore_isolation(self):
        restored = self.engine.restore("[A_1]", {"[A_1]": "[B_2]", "[B_2]": "REAL_SECRET_B"})
        self.assertEqual(restored, "[B_2]")


if __name__ == "__main__":
    unittest.main()
