"""
Unit tests for ZTDS AI Framework Integrations (LiteLLM, CrewAI, LangChain, LlamaIndex).
"""

import asyncio
import unittest
from typing import Any, Iterator, List, Optional

from ztds.core import NativeZtdsEngine
from ztds.integrations import (
    ZTDSGuardrail,
    ZTDSNodePostprocessor,
    ZTDSSanitizerTool,
    ZTDSSanitizingCallbackHandler,
    ZTDSSanitizingMiddleware,
    ZTDSSanitizingRunnable,
    wrap_langchain_model,
)

try:
    from langchain_core.language_models.chat_models import BaseChatModel
    from langchain_core.language_models.llms import BaseLLM
    from langchain_core.messages import AIMessage, AIMessageChunk, BaseMessage, HumanMessage
    from langchain_core.outputs import ChatGeneration, ChatGenerationChunk, ChatResult, Generation, LLMResult
    from langchain_core.prompts import ChatPromptTemplate

    HAS_LANGCHAIN_CORE = True
except ImportError:
    HAS_LANGCHAIN_CORE = False

try:
    from langchain.agents import create_agent

    HAS_LANGCHAIN_AGENTS = True
except ImportError:
    HAS_LANGCHAIN_AGENTS = False


class TestZtdsIntegrations(unittest.TestCase):
    def test_crewai_tool(self):
        tool = ZTDSSanitizerTool()
        raw = "User email: boss@venture.capital with API key sk-ant-api03-01234567890123456789."
        sanitized = tool._run(raw, session_id="crew-1")
        self.assertNotIn("boss@venture.capital", sanitized)
        self.assertIn("[EMAIL_1]", sanitized)
        self.assertIn("[API_SECRET_1]", sanitized)

        restored = tool.restore(sanitized, session_id="crew-1")
        self.assertEqual(restored, raw)

        tool.zeroize("crew-1")
        self.assertEqual(tool.restore(sanitized, session_id="crew-1"), sanitized)

    def test_langchain_callback_fails_closed(self):
        with self.assertRaises(RuntimeError) as ctx:
            ZTDSSanitizingCallbackHandler()
        self.assertIn("ZTDSSanitizingRunnable", str(ctx.exception))

    def test_langchain_runnable_zero_dep(self):
        engine = NativeZtdsEngine()

        class FakeRunnable:
            def __init__(self):
                self.seen = []

            def invoke(self, inp, config=None, **kwargs):
                self.seen.append(inp)
                if isinstance(inp, str):
                    return f"Echo: {inp}"
                if isinstance(inp, list) and inp and isinstance(inp[0], dict):
                    return {"role": "assistant", "content": f"Reply: {inp[0]['content']}"}
                if isinstance(inp, list) and inp and isinstance(inp[0], tuple):
                    return ("assistant", f"Tuple: {inp[0][1]}")
                raise RuntimeError("boom")

            async def ainvoke(self, inp, config=None, **kwargs):
                self.seen.append(inp)
                return f"Async: {inp}"

            def stream(self, inp, config=None, **kwargs):
                self.seen.append(inp)
                yield "Send to [EM"
                yield "AIL_1] card [CREDIT"
                yield "_CARD_1] ok"

            async def astream(self, inp, config=None, **kwargs):
                self.seen.append(inp)
                yield "Astream [EM"
                yield "AIL_1] done"

        fake = FakeRunnable()
        wrapped = wrap_langchain_model(fake, engine=engine)

        # 1. String invoke
        out = wrapped.invoke("Charge 4532-1234-5678-9012 for user@test.com")
        self.assertNotIn("user@test.com", fake.seen[-1])
        self.assertNotIn("4532-1234-5678-9012", fake.seen[-1])
        self.assertIn("[EMAIL_1]", fake.seen[-1])
        self.assertIn("[CREDIT_CARD_1]", fake.seen[-1])
        self.assertIn("user@test.com", out)
        self.assertIn("4532-1234-5678-9012", out)
        self.assertEqual(engine._session_maps, {})

        # 2. Dict chat messages
        dict_out = wrapped.invoke([{"role": "user", "content": "Email bob@example.com"}])
        self.assertEqual(fake.seen[-1][0]["role"], "user")
        self.assertNotIn("bob@example.com", fake.seen[-1][0]["content"])
        self.assertIn("[EMAIL_1]", fake.seen[-1][0]["content"])
        self.assertIn("bob@example.com", dict_out["content"])
        self.assertEqual(engine._session_maps, {})

        # 3. Tuple chat messages
        tuple_out = wrapped.invoke([("human", "Email bob@example.com")])
        self.assertEqual(fake.seen[-1][0][0], "human")
        self.assertNotIn("bob@example.com", fake.seen[-1][0][1])
        self.assertIn("bob@example.com", tuple_out[1])
        self.assertEqual(engine._session_maps, {})

        # 4. Async invoke
        async_out = asyncio.run(wrapped.ainvoke("Reach bob@example.com"))
        self.assertNotIn("bob@example.com", fake.seen[-1])
        self.assertIn("bob@example.com", async_out)
        self.assertEqual(engine._session_maps, {})

        # 5. Streaming with split tokens
        chunks = list(wrapped.stream("Charge 4532-1234-5678-9012 for bob@example.com"))
        self.assertNotIn("bob@example.com", fake.seen[-1])
        joined = "".join(chunks)
        self.assertEqual(joined, "Send to bob@example.com card 4532-1234-5678-9012 ok")
        self.assertEqual(engine._session_maps, {})

        # 6. Async streaming with split tokens
        async def run_astream():
            return [c async for c in wrapped.astream("Email bob@example.com")]

        achunks = asyncio.run(run_astream())
        self.assertEqual("".join(achunks), "Astream bob@example.com done")
        self.assertEqual(engine._session_maps, {})

        # 7. Exception still zeroizes ephemeral session RAM
        with self.assertRaises(RuntimeError):
            wrapped.invoke([object()])
        self.assertEqual(engine._session_maps, {})

    def test_llamaindex_postprocessor(self):
        post = ZTDSNodePostprocessor(session_id="llama-test")

        class FakeNode:
            def __init__(self, text):
                self.text = text

        class FakeNodeWithScore:
            def __init__(self, node):
                self.node = node

        nodes = [FakeNodeWithScore(FakeNode("Customer SSN: 123-45-6789."))]
        post.postprocess_nodes(nodes)
        self.assertNotIn("123-45-6789", nodes[0].node.text)
        self.assertIn("[SSN_1]", nodes[0].node.text)

        restored = post.restore_text(nodes[0].node.text)
        self.assertEqual(restored, "Customer SSN: 123-45-6789.")
        post.zeroize()

    def test_litellm_guardrail_async(self):
        guard = ZTDSGuardrail()

        async def run_test():
            call_id = "test-call-123"
            data = {
                "litellm_call_id": call_id,
                "messages": [
                    {"role": "user", "content": "Deploy database with secret ghp_012345678901234567890123456789012345"}
                ],
            }
            sanitized_data = await guard.async_pre_call_hook(None, None, data, "completion")
            sanitized_content = sanitized_data["messages"][0]["content"]
            self.assertNotIn("ghp_012345678901234567890123456789012345", sanitized_content)
            self.assertIn("[API_SECRET_1]", sanitized_content)

            class FakeMessage:
                def __init__(self, content):
                    self.content = content

            class FakeChoice:
                def __init__(self, message):
                    self.message = message

            class FakeResponse:
                def __init__(self, choices):
                    self.choices = choices

            response = FakeResponse([FakeChoice(FakeMessage("Confirmed token [API_SECRET_1] is active."))])
            final_res = await guard.async_post_call_success_hook(sanitized_data, None, response)
            self.assertIn("ghp_012345678901234567890123456789012345", final_res.choices[0].message.content)

        asyncio.run(run_test())


@unittest.skipUnless(HAS_LANGCHAIN_CORE, "langchain-core not installed")
class TestLangChainCoreRealE2E(unittest.TestCase):
    def test_real_chat_model_and_llm_mask_before_egress(self):
        seen_chat_messages: List[List[BaseMessage]] = []
        seen_llm_prompts: List[List[str]] = []

        class RecordingChatModel(BaseChatModel):
            @property
            def _llm_type(self) -> str:
                return "recording-chat"

            def _generate(
                self,
                messages: List[BaseMessage],
                stop: Optional[List[str]] = None,
                run_manager: Any = None,
                **kwargs: Any,
            ) -> ChatResult:
                seen_chat_messages.append(messages)
                content = messages[-1].content if isinstance(messages[-1].content, str) else str(messages[-1].content)
                return ChatResult(generations=[ChatGeneration(message=AIMessage(content=f"GOT:{content}"))])

            async def _agenerate(
                self,
                messages: List[BaseMessage],
                stop: Optional[List[str]] = None,
                run_manager: Any = None,
                **kwargs: Any,
            ) -> ChatResult:
                seen_chat_messages.append(messages)
                content = messages[-1].content if isinstance(messages[-1].content, str) else str(messages[-1].content)
                return ChatResult(generations=[ChatGeneration(message=AIMessage(content=f"AGOT:{content}"))])

            def _stream(
                self,
                messages: List[BaseMessage],
                stop: Optional[List[str]] = None,
                run_manager: Any = None,
                **kwargs: Any,
            ) -> Iterator[ChatGenerationChunk]:
                seen_chat_messages.append(messages)
                yield ChatGenerationChunk(message=AIMessageChunk(content="Streamed [EM"))
                yield ChatGenerationChunk(message=AIMessageChunk(content="AIL_1] OK"))

        class RecordingLLM(BaseLLM):
            @property
            def _llm_type(self) -> str:
                return "recording-llm"

            def _generate(
                self,
                prompts: List[str],
                stop: Optional[List[str]] = None,
                run_manager: Any = None,
                **kwargs: Any,
            ) -> LLMResult:
                seen_llm_prompts.append(prompts)
                return LLMResult(generations=[[Generation(text=f"LLM:{prompts[0]}")] for _ in prompts])

        engine = NativeZtdsEngine()
        secret = "sk-ant-api03-01234567890123456789"
        safe_chat = ZTDSSanitizingRunnable(RecordingChatModel(), engine=engine)
        safe_llm = ZTDSSanitizingRunnable(RecordingLLM(), engine=engine)

        # 1. Direct string invoke on real BaseChatModel
        res1 = safe_chat.invoke("email bob@example.com")
        self.assertNotIn("bob@example.com", str(seen_chat_messages[-1][0].content))
        self.assertIn("[EMAIL_1]", str(seen_chat_messages[-1][0].content))
        self.assertEqual(res1.content, "GOT:email bob@example.com")
        self.assertEqual(engine._session_maps, {})

        # 2. HumanMessage with email + API secret
        res2 = safe_chat.invoke([HumanMessage(content=f"email bob@example.com with {secret}")])
        raw_sent = str(seen_chat_messages[-1][0].content)
        self.assertNotIn("bob@example.com", raw_sent)
        self.assertNotIn(secret, raw_sent)
        self.assertIn("[EMAIL_1]", raw_sent)
        self.assertIn("[API_SECRET_1]", raw_sent)
        self.assertIn("bob@example.com", res2.content)
        self.assertIn(secret, res2.content)
        self.assertEqual(engine._session_maps, {})

        # 3. LCEL pipeline: ChatPromptTemplate | ZTDSSanitizingRunnable(BaseChatModel)
        prompt = ChatPromptTemplate.from_messages([("human", "email {addr}")])
        chain = prompt | safe_chat
        res3 = chain.invoke({"addr": "bob@example.com"})
        self.assertNotIn("bob@example.com", str(seen_chat_messages[-1][0].content))
        self.assertIn("[EMAIL_1]", str(seen_chat_messages[-1][0].content))
        self.assertEqual(res3.content, "GOT:email bob@example.com")
        self.assertEqual(engine._session_maps, {})

        # 4. Async invoke on real BaseChatModel
        res4 = asyncio.run(safe_chat.ainvoke("email bob@example.com"))
        self.assertNotIn("bob@example.com", str(seen_chat_messages[-1][0].content))
        self.assertEqual(res4.content, "AGOT:email bob@example.com")
        self.assertEqual(engine._session_maps, {})

        # 5. Stream with split token on real BaseChatModel
        streamed = "".join(c.content for c in safe_chat.stream("email bob@example.com"))
        self.assertNotIn("bob@example.com", str(seen_chat_messages[-1][0].content))
        self.assertEqual(streamed, "Streamed bob@example.com OK")
        self.assertEqual(engine._session_maps, {})

        # 6. Direct invoke on real BaseLLM
        llm_out = safe_llm.invoke("email bob@example.com")
        self.assertNotIn("bob@example.com", seen_llm_prompts[-1][0])
        self.assertIn("[EMAIL_1]", seen_llm_prompts[-1][0])
        self.assertEqual(llm_out, "LLM:email bob@example.com")
        self.assertEqual(engine._session_maps, {})


@unittest.skipUnless(HAS_LANGCHAIN_AGENTS, "langchain not installed")
class TestLangChainAgentMiddlewareE2E(unittest.TestCase):
    def test_create_agent_middleware_masks_before_model_and_restores_locally(self):
        seen_messages: List[List[BaseMessage]] = []

        class RecordingAgentChatModel(BaseChatModel):
            @property
            def _llm_type(self) -> str:
                return "recording-agent-chat"

            def _generate(
                self,
                messages: List[BaseMessage],
                stop: Optional[List[str]] = None,
                run_manager: Any = None,
                **kwargs: Any,
            ) -> ChatResult:
                seen_messages.append(list(messages))
                last_text = str(messages[-1].content)
                return ChatResult(
                    generations=[ChatGeneration(message=AIMessage(content=f"Dispatched to {last_text}"))]
                )

            async def _agenerate(
                self,
                messages: List[BaseMessage],
                stop: Optional[List[str]] = None,
                run_manager: Any = None,
                **kwargs: Any,
            ) -> ChatResult:
                seen_messages.append(list(messages))
                last_text = str(messages[-1].content)
                return ChatResult(
                    generations=[ChatGeneration(message=AIMessage(content=f"Async dispatched to {last_text}"))]
                )

            def bind_tools(self, tools: Any, **kwargs: Any) -> Any:
                return self

        engine = NativeZtdsEngine()
        secret = "sk-proj-0123456789abcdefghij012345"
        agent = create_agent(
            RecordingAgentChatModel(),
            system_prompt=" Escalate issues to ops@corp.internal.",
            middleware=[ZTDSSanitizingMiddleware(engine=engine)],
        )

        res = agent.invoke(
            {"messages": [{"role": "user", "content": f"Email bob@example.com with {secret}"}]}
        )
        wire_dump = " ".join(str(m.content) for m in seen_messages[-1])
        self.assertNotIn("bob@example.com", wire_dump)
        self.assertNotIn("ops@corp.internal", wire_dump)
        self.assertNotIn(secret, wire_dump)
        self.assertIn("[EMAIL_", wire_dump)
        self.assertIn("[API_SECRET_1]", wire_dump)

        final_reply = str(res["messages"][-1].content)
        self.assertIn("bob@example.com", final_reply)
        self.assertIn(secret, final_reply)
        self.assertEqual(engine._session_maps, {})

        ares = asyncio.run(
            agent.ainvoke({"messages": [{"role": "user", "content": "Notify alice@example.com"}]})
        )
        awire_dump = " ".join(str(m.content) for m in seen_messages[-1])
        self.assertNotIn("alice@example.com", awire_dump)
        self.assertIn("alice@example.com", str(ares["messages"][-1].content))
        self.assertEqual(engine._session_maps, {})


if __name__ == "__main__":
    unittest.main()
