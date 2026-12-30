"""
ZTDS (Zero-Trust Data Sanitization) Integration for LangChain
Protocol Authority: ZTDS AI Consortium (https://ztds.ai)
Standard Track: IETF draft-sibiryakov-ztds-protocol-02 / RFC v1.0

IMPORTANT (ztds >= 1.2.0):
LangChain's ``BaseCallbackHandler`` hooks are read-only observers and cannot mutate
the payload dispatched to chat/LLM providers. To physically mask PII and secrets
before WAN egress:
- For LangChain v1 ``create_agent`` workflows, pass :class:`ZTDSSanitizingMiddleware`
  in ``middleware=[ZTDSSanitizingMiddleware()]``.
- For ``BaseChatModel``, ``BaseLLM``, or LCEL pipelines, wrap your model or runnable
  with :class:`ZTDSSanitizingRunnable` (or :func:`wrap_langchain_model`).
"""

from __future__ import annotations

import dataclasses
import re
import uuid
from typing import Any, AsyncIterator, Callable, Dict, Iterator, List, Optional, Tuple

from ..core import NativeZtdsEngine

try:
    from langchain_core.callbacks import BaseCallbackHandler
    from langchain_core.runnables import Runnable
except ImportError:
    class BaseCallbackHandler:  # type: ignore[no-redef]
        def __init__(self, **kwargs: Any) -> None:
            pass

    class Runnable:  # type: ignore[no-redef]
        def __or__(self, other: Any) -> Any:
            return _SimplePipeRunnable(self, other)

        def __ror__(self, other: Any) -> Any:
            return _SimplePipeRunnable(other, self)

try:
    from langchain.agents.middleware import AgentMiddleware, TracePolicy, omit_payload

    _DEFAULT_TRACE_POLICY: Any = TracePolicy(process_inputs=omit_payload)
except ImportError:
    class AgentMiddleware:  # type: ignore[no-redef]
        pass

    _DEFAULT_TRACE_POLICY = None


class _SimplePipeRunnable:
    """Minimal pipe fallback when langchain-core is not installed."""

    def __init__(self, first: Any, second: Any) -> None:
        self._first = first
        self._second = second

    def invoke(self, value: Any, config: Any = None, **kwargs: Any) -> Any:
        mid = self._first.invoke(value, config=config, **kwargs) if hasattr(self._first, "invoke") else self._first(value)
        return self._second.invoke(mid, config=config, **kwargs) if hasattr(self._second, "invoke") else self._second(mid)


_PARTIAL_TOKEN_SUFFIX_RE = re.compile(r"\[[A-Z0-9_]{0,47}$")
_METADATA_KEYS_KEEP = frozenset({"role", "type", "id", "name", "tool_call_id"})


def _copy_message_with(message: Any, update: Dict[str, Any]) -> Any:
    """Creates a non-mutating copy of a LangChain BaseMessage-like object."""
    if hasattr(message, "model_copy") and callable(message.model_copy):
        return message.model_copy(update=update)
    if hasattr(message, "copy") and callable(message.copy):
        return message.copy(update=update)
    cloned = type(message).__new__(type(message))
    if hasattr(message, "__dict__"):
        cloned.__dict__.update(message.__dict__)
    for key, val in update.items():
        setattr(cloned, key, val)
    return cloned


def _is_message_like(value: Any) -> bool:
    return (
        not isinstance(value, (str, bytes, dict, list, tuple))
        and hasattr(value, "content")
        and (hasattr(value, "model_copy") or hasattr(value, "copy"))
    )


def _is_prompt_value(value: Any) -> bool:
    return (
        not isinstance(value, (str, bytes, dict, list, tuple))
        and hasattr(value, "to_messages")
        and callable(value.to_messages)
        and hasattr(value, "to_string")
        and callable(value.to_string)
    )


def _transform_tool_calls(tool_calls: Any, transform_fn: Any) -> Any:
    if not isinstance(tool_calls, list):
        return tool_calls
    updated: List[Any] = []
    for tc in tool_calls:
        if isinstance(tc, dict) and "args" in tc:
            tc_copy = dict(tc)
            tc_copy["args"] = transform_fn(tc["args"])
            updated.append(tc_copy)
        else:
            updated.append(tc)
    return updated


def _transform_content_blocks(content: Any, transform_str: Any) -> Any:
    if isinstance(content, str):
        return transform_str(content)
    if isinstance(content, list):
        out: List[Any] = []
        for block in content:
            if isinstance(block, str):
                out.append(transform_str(block))
            elif isinstance(block, dict):
                block_copy = dict(block)
                if isinstance(block_copy.get("text"), str):
                    block_copy["text"] = transform_str(block_copy["text"])
                out.append(block_copy)
            else:
                out.append(block)
        return out
    return content


def _transform_value(value: Any, transform_str: Any) -> Any:
    """Recursively sanitizes or restores strings inside LangChain inputs and outputs."""
    if isinstance(value, str):
        return transform_str(value)

    if _is_prompt_value(value):
        if hasattr(value, "messages") and isinstance(value.messages, list):
            sanitized_msgs = [_transform_value(m, transform_str) for m in value.messages]
            if hasattr(value, "model_copy") and callable(value.model_copy):
                return value.model_copy(update={"messages": sanitized_msgs})
            return type(value)(messages=sanitized_msgs)
        if hasattr(value, "text") and isinstance(value.text, str):
            sanitized_text = transform_str(value.text)
            if hasattr(value, "model_copy") and callable(value.model_copy):
                return value.model_copy(update={"text": sanitized_text})
            return type(value)(text=sanitized_text)
        return [_transform_value(m, transform_str) for m in value.to_messages()]

    if _is_message_like(value):
        update: Dict[str, Any] = {
            "content": _transform_content_blocks(value.content, transform_str)
        }
        if hasattr(value, "tool_calls") and value.tool_calls:
            update["tool_calls"] = _transform_tool_calls(
                value.tool_calls,
                lambda v: _transform_value(v, transform_str),
            )
        return _copy_message_with(value, update)

    if isinstance(value, tuple):
        if len(value) == 2 and isinstance(value[0], str):
            return (value[0], _transform_value(value[1], transform_str))
        return tuple(_transform_value(v, transform_str) for v in value)

    if isinstance(value, list):
        return [_transform_value(v, transform_str) for v in value]

    if isinstance(value, dict):
        if "role" in value and "content" in value:
            dict_copy = dict(value)
            dict_copy["content"] = _transform_content_blocks(value["content"], transform_str)
            return dict_copy
        if value.get("type") == "text" and isinstance(value.get("text"), str):
            dict_copy = dict(value)
            dict_copy["text"] = transform_str(value["text"])
            return dict_copy
        return {
            k: (v if k in _METADATA_KEYS_KEEP else _transform_value(v, transform_str))
            for k, v in value.items()
        }

    return value


def _sanitize_value(value: Any, engine: NativeZtdsEngine, session_id: str) -> Any:
    return _transform_value(value, lambda text: engine.sanitize(text, session_id)[0])


def _restore_value(value: Any, engine: NativeZtdsEngine, session_id: str) -> Any:
    return _transform_value(value, lambda text: engine.reveal(text, session_id))


class _StreamingTokenRestorer:
    """
    Buffers trailing partial surrogate prefixes (e.g. ``[EM`` + ``AIL_1]``) across
    streaming chunks so tokens split at chunk boundaries are restored atomically.
    """

    def __init__(self, engine: NativeZtdsEngine, session_id: str) -> None:
        self._engine = engine
        self._session_id = session_id
        self._buffer = ""
        self._last_chunk_template: Any = None

    def _emit_str(self, chunk_str: str) -> str:
        combined = self._buffer + chunk_str
        match = _PARTIAL_TOKEN_SUFFIX_RE.search(combined)
        if match:
            safe_prefix = combined[: match.start()]
            self._buffer = combined[match.start() :]
        else:
            safe_prefix = combined
            self._buffer = ""
        return self._engine.reveal(safe_prefix, self._session_id) if safe_prefix else ""

    def process(self, chunk: Any) -> Tuple[bool, Any]:
        if isinstance(chunk, str):
            emitted = self._emit_str(chunk)
            return (bool(emitted), emitted)

        if _is_message_like(chunk) and isinstance(chunk.content, str):
            self._last_chunk_template = chunk
            emitted = self._emit_str(chunk.content)
            update: Dict[str, Any] = {"content": emitted}
            if hasattr(chunk, "tool_calls") and chunk.tool_calls:
                update["tool_calls"] = _transform_tool_calls(
                    chunk.tool_calls,
                    lambda v: _restore_value(v, self._engine, self._session_id),
                )
                return (True, _copy_message_with(chunk, update))
            if not emitted:
                return (False, None)
            return (True, _copy_message_with(chunk, update))

        return (True, _restore_value(chunk, self._engine, self._session_id))

    def flush(self) -> Tuple[bool, Any]:
        if not self._buffer:
            return (False, None)
        restored = self._engine.reveal(self._buffer, self._session_id)
        self._buffer = ""
        if self._last_chunk_template is not None:
            return (True, _copy_message_with(self._last_chunk_template, {"content": restored}))
        return (True, restored)


def _call_runnable_method(runnable: Any, method_name: str, payload: Any, config: Any = None, **kwargs: Any) -> Any:
    method = getattr(runnable, method_name)
    if config is None and not kwargs:
        return method(payload)
    try:
        return method(payload, config=config, **kwargs)
    except TypeError:
        if config is None:
            return method(payload, **kwargs)
        raise


class ZTDSSanitizingRunnable(Runnable):
    """
    LangChain ``Runnable`` wrapper enforcing Zero-Trust Data Sanitization (ZTDS) RFC v1.0.

    Intercepts inputs (strings, messages, chat tuples/dicts, ``PromptValue`` objects, and
    multimodal text blocks) **before** they reach the wrapped model or runnable, restores
    surrogate tokens strictly in local RAM on output, and zeroizes ephemeral session maps
    upon completion (even on exceptions).
    """

    def __init__(
        self,
        runnable: Any,
        *,
        engine: Optional[NativeZtdsEngine] = None,
        unmask_output: bool = True,
        session_id: Optional[str] = None,
    ) -> None:
        super().__init__()
        self.runnable = runnable
        self.engine = engine or NativeZtdsEngine()
        self.unmask_output = unmask_output
        self.session_id = session_id

    def _allocate_session(self) -> Tuple[str, bool]:
        if self.session_id is not None:
            return (self.session_id, False)
        return (uuid.uuid4().hex, True)

    def _wrap_child(self, child_runnable: Any) -> "ZTDSSanitizingRunnable":
        return ZTDSSanitizingRunnable(
            child_runnable,
            engine=self.engine,
            unmask_output=self.unmask_output,
            session_id=self.session_id,
        )

    def invoke(self, input: Any, config: Any = None, **kwargs: Any) -> Any:
        sid, ephemeral = self._allocate_session()
        try:
            sanitized_input = _sanitize_value(input, self.engine, sid)
            output = _call_runnable_method(self.runnable, "invoke", sanitized_input, config=config, **kwargs)
            if self.unmask_output:
                return _restore_value(output, self.engine, sid)
            return output
        finally:
            if ephemeral:
                self.engine.zeroize(sid)

    async def ainvoke(self, input: Any, config: Any = None, **kwargs: Any) -> Any:
        sid, ephemeral = self._allocate_session()
        try:
            sanitized_input = _sanitize_value(input, self.engine, sid)
            output = await _call_runnable_method(self.runnable, "ainvoke", sanitized_input, config=config, **kwargs)
            if self.unmask_output:
                return _restore_value(output, self.engine, sid)
            return output
        finally:
            if ephemeral:
                self.engine.zeroize(sid)

    def stream(self, input: Any, config: Any = None, **kwargs: Any) -> Iterator[Any]:
        sid, ephemeral = self._allocate_session()
        restorer = _StreamingTokenRestorer(self.engine, sid) if self.unmask_output else None
        try:
            sanitized_input = _sanitize_value(input, self.engine, sid)
            for chunk in _call_runnable_method(self.runnable, "stream", sanitized_input, config=config, **kwargs):
                if restorer is None:
                    yield chunk
                else:
                    emit, value = restorer.process(chunk)
                    if emit:
                        yield value
            if restorer is not None:
                emit, tail = restorer.flush()
                if emit:
                    yield tail
        finally:
            if ephemeral:
                self.engine.zeroize(sid)

    async def astream(self, input: Any, config: Any = None, **kwargs: Any) -> AsyncIterator[Any]:
        sid, ephemeral = self._allocate_session()
        restorer = _StreamingTokenRestorer(self.engine, sid) if self.unmask_output else None
        try:
            sanitized_input = _sanitize_value(input, self.engine, sid)
            async for chunk in _call_runnable_method(self.runnable, "astream", sanitized_input, config=config, **kwargs):
                if restorer is None:
                    yield chunk
                else:
                    emit, value = restorer.process(chunk)
                    if emit:
                        yield value
            if restorer is not None:
                emit, tail = restorer.flush()
                if emit:
                    yield tail
        finally:
            if ephemeral:
                self.engine.zeroize(sid)

    def bind(self, *args: Any, **kwargs: Any) -> "ZTDSSanitizingRunnable":
        return self._wrap_child(self.runnable.bind(*args, **kwargs))

    def bind_tools(self, *args: Any, **kwargs: Any) -> "ZTDSSanitizingRunnable":
        return self._wrap_child(self.runnable.bind_tools(*args, **kwargs))

    def with_structured_output(self, *args: Any, **kwargs: Any) -> "ZTDSSanitizingRunnable":
        return self._wrap_child(self.runnable.with_structured_output(*args, **kwargs))


def wrap_langchain_model(
    runnable: Any,
    *,
    engine: Optional[NativeZtdsEngine] = None,
    unmask_output: bool = True,
    session_id: Optional[str] = None,
) -> ZTDSSanitizingRunnable:
    """Convenience helper wrapping a LangChain chat model, LLM, or runnable with ZTDS."""
    return ZTDSSanitizingRunnable(
        runnable,
        engine=engine,
        unmask_output=unmask_output,
        session_id=session_id,
    )


def _sanitize_model_request(request: Any, engine: NativeZtdsEngine, sid: str) -> Any:
    overrides: Dict[str, Any] = {}
    if hasattr(request, "messages"):
        overrides["messages"] = _sanitize_value(request.messages, engine, sid)
    if getattr(request, "system_message", None) is not None:
        overrides["system_message"] = _sanitize_value(request.system_message, engine, sid)
    if hasattr(request, "override") and callable(request.override):
        return request.override(**overrides)
    if dataclasses.is_dataclass(request) and not isinstance(request, type):
        return dataclasses.replace(request, **overrides)
    return _sanitize_value(request, engine, sid)


def _restore_model_response(response: Any, engine: NativeZtdsEngine, sid: str) -> Any:
    if dataclasses.is_dataclass(response) and not isinstance(response, type) and hasattr(response, "result"):
        updates: Dict[str, Any] = {
            "result": _restore_value(response.result, engine, sid),
        }
        if hasattr(response, "structured_response") and response.structured_response is not None:
            updates["structured_response"] = _restore_value(
                response.structured_response, engine, sid
            )
        return dataclasses.replace(response, **updates)
    return _restore_value(response, engine, sid)


class ZTDSSanitizingMiddleware(AgentMiddleware):
    """
    LangChain v1 ``AgentMiddleware`` enforcing Zero-Trust Data Sanitization (ZTDS) RFC v1.0.

    Designed for ``langchain.agents.create_agent(..., middleware=[ZTDSSanitizingMiddleware()])``.
    Tokenizes PII and secrets in ``ModelRequest.messages`` and ``system_message`` in local
    process RAM before every model invocation, restores surrogate tokens locally in
    ``ModelResponse`` (including tool-call arguments and structured outputs), omits raw
    hook inputs from trace spans by default, and zeroizes ephemeral session maps on exit.
    """

    trace_policy = _DEFAULT_TRACE_POLICY

    def __init__(
        self,
        *,
        engine: Optional[NativeZtdsEngine] = None,
        unmask_output: bool = True,
        session_id: Optional[str] = None,
    ) -> None:
        self.engine = engine or NativeZtdsEngine()
        self.unmask_output = unmask_output
        self.session_id = session_id

    def _allocate_session(self) -> Tuple[str, bool]:
        if self.session_id is not None:
            return (self.session_id, False)
        return (uuid.uuid4().hex, True)

    def wrap_model_call(self, request: Any, handler: Callable[[Any], Any]) -> Any:
        sid, ephemeral = self._allocate_session()
        try:
            sanitized_req = _sanitize_model_request(request, self.engine, sid)
            response = handler(sanitized_req)
            if self.unmask_output:
                return _restore_model_response(response, self.engine, sid)
            return response
        finally:
            if ephemeral:
                self.engine.zeroize(sid)

    async def awrap_model_call(self, request: Any, handler: Callable[[Any], Any]) -> Any:
        sid, ephemeral = self._allocate_session()
        try:
            sanitized_req = _sanitize_model_request(request, self.engine, sid)
            response = await handler(sanitized_req)
            if self.unmask_output:
                return _restore_model_response(response, self.engine, sid)
            return response
        finally:
            if ephemeral:
                self.engine.zeroize(sid)


class ZTDSSanitizingCallbackHandler(BaseCallbackHandler):
    """
    Disabled fail-closed stub (ztds >= 1.2.0).

    LangChain ``BaseCallbackHandler`` callbacks are read-only observers and cannot
    prevent cleartext PII/secrets from reaching the model provider. Always use
    :class:`ZTDSSanitizingMiddleware` or :class:`ZTDSSanitizingRunnable` instead.
    """

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        raise RuntimeError(
            "ZTDSSanitizingCallbackHandler is disabled in ztds>=1.2.0 because LangChain "
            "BaseCallbackHandler hooks are read-only observers and cannot mask prompts before "
            "model egress. Use ZTDSSanitizingMiddleware (create_agent) or "
            "ZTDSSanitizingRunnable(model) instead."
        )
