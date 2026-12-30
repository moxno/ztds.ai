"""
Unit tests for LangChain ZTDS Pre-Egress Runnable & AgentMiddleware
Validates 4 Core Protocol Invariants (IETF draft-sibiryakov-ztds-protocol-02)
"""

import unittest
from dataclasses import dataclass
from typing import Any, List

from ztds_callback import (
    NativeZtdsEngine,
    ZTDSSanitizingCallbackHandler,
    ZTDSSanitizingMiddleware,
    ZTDSSanitizingRunnable,
)


class FakeModel:
    def __init__(self) -> None:
        self.seen: List[Any] = []

    def invoke(self, inp: Any, config: Any = None, **kwargs: Any) -> Any:
        self.seen.append(inp)
        if isinstance(inp, str):
            return f"Processed {inp} ok."
        if isinstance(inp, list) and inp and isinstance(inp[0], dict):
            return {"role": "assistant", "content": f"Reply: {inp[0]['content']}"}
        raise RuntimeError("boom")

    def stream(self, inp: Any, config: Any = None, **kwargs: Any):
        self.seen.append(inp)
        yield "Echo [EM"
        yield "AIL_1] done."


@dataclass
class FakeModelRequest:
    messages: List[Any]
    system_message: Any = None


@dataclass
class FakeModelResponse:
    result: List[Any]
    structured_response: Any = None


class TestLangChainZTDSPreEgress(unittest.TestCase):
    def test_callback_fails_closed(self) -> None:
        with self.assertRaises(RuntimeError) as ctx:
            ZTDSSanitizingCallbackHandler()
        self.assertIn("ZTDSSanitizingMiddleware", str(ctx.exception))

    def test_runnable_masks_before_model_and_zeroizes_ram(self) -> None:
        engine = NativeZtdsEngine()
        fake = FakeModel()
        safe = ZTDSSanitizingRunnable(fake, engine=engine)
        secret = "ghp_" + ("a1b2c3d4e5f6" * 3)

        out = safe.invoke(f"Query admin@corporate.net using {secret}.")
        self.assertNotIn("admin@corporate.net", fake.seen[-1])
        self.assertNotIn(secret, fake.seen[-1])
        self.assertIn("[EMAIL_1]", fake.seen[-1])
        self.assertIn("[API_SECRET_1]", fake.seen[-1])
        self.assertIn("admin@corporate.net", out)
        self.assertIn(secret, out)
        self.assertEqual(engine._session_maps, {})

        chunks = "".join(safe.stream("Contact bob@example.com."))
        self.assertNotIn("bob@example.com", fake.seen[-1])
        self.assertEqual(chunks, "Echo bob@example.com done.")
        self.assertEqual(engine._session_maps, {})

        with self.assertRaises(RuntimeError):
            safe.invoke([object()])
        self.assertEqual(engine._session_maps, {})

    def test_agent_middleware_wrap_model_call(self) -> None:
        engine = NativeZtdsEngine()
        mw = ZTDSSanitizingMiddleware(engine=engine)
        seen_reqs: List[FakeModelRequest] = []

        def handler(req: FakeModelRequest) -> FakeModelResponse:
            seen_reqs.append(req)
            return FakeModelResponse(
                result=[{"role": "assistant", "content": f"Sent to {req.messages[0]['content']}"}]
            )

        req = FakeModelRequest(
            messages=[{"role": "user", "content": "Email bob@example.com."}],
            system_message={"role": "system", "content": "Escalate to ops@corp.internal."},
        )
        resp = mw.wrap_model_call(req, handler)
        self.assertNotIn("bob@example.com", seen_reqs[-1].messages[0]["content"])
        self.assertNotIn("ops@corp.internal", seen_reqs[-1].system_message["content"])
        self.assertIn("bob@example.com", resp.result[0]["content"])
        self.assertEqual(engine._session_maps, {})


if __name__ == "__main__":
    unittest.main()
