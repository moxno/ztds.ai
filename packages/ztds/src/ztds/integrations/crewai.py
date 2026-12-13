"""
ZTDS (Zero-Trust Data Sanitization) Tool for CrewAI
Protocol Authority: ZTDS AI Consortium (https://ztds.ai)
Standard Track: IETF draft-sibiryakov-ztds-protocol-02 / RFC v1.0
"""

from __future__ import annotations

import contextvars
import threading
import uuid
from typing import Any, Dict, Optional, Type

from ..core import NativeZtdsEngine

try:
    from pydantic import BaseModel, Field
except ImportError:
    class BaseModel:
        pass
    def Field(*args: Any, **kwargs: Any) -> Any:
        return None

try:
    from crewai.tools import BaseTool
except ImportError:
    class BaseTool:
        def __init__(self, **kwargs: Any) -> None:
            for k, v in kwargs.items():
                setattr(self, k, v)


class ZTDSSanitizerSchema(BaseModel):
    """Input schema for ZTDSSanitizerTool."""
    text: str = Field(..., description="The sensitive text to sanitize before model reasoning or delegation")
    session_id: Optional[str] = Field(default=None, description="Ephemeral session scope for surrogate mapping (defaults to an isolated per-context session)")


class ZTDSSanitizerTool(BaseTool):
    """
    CrewAI Tool providing Zero-Trust Data Sanitization (ZTDS) RFC v1.0.
    Enforces in-memory surrogate mapping for PII, API tokens, and corporate credentials
    with 0 network egress and Theorem 2 RAM zeroization.
    """
    name: str = "Zero-Trust Data Sanitizer"
    description: str = (
        "Sanitizes emails, cards, IBANs, API secrets, and sensitive entities in-memory "
        "conforming to IETF draft-sibiryakov-ztds-protocol-02 with zero external egress."
    )
    args_schema: Type[BaseModel] = ZTDSSanitizerSchema

    def __init__(self, engine: Optional[NativeZtdsEngine] = None, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self._engine = engine or NativeZtdsEngine()
        self._lock = threading.RLock()
        self._ctx_session_var: contextvars.ContextVar[Optional[str]] = contextvars.ContextVar(
            f"ztds_pkg_crew_session_{id(self)}",
            default=None,
        )

    def _resolve_session_id(self, session_id: Optional[str] = None) -> str:
        if isinstance(session_id, str) and session_id.strip():
            return session_id.strip()
        with self._lock:
            current = self._ctx_session_var.get()
            if not current:
                current = f"crew-{uuid.uuid4().hex}"
                self._ctx_session_var.set(current)
            return current

    def _run(self, text: str, session_id: Optional[str] = None) -> str:
        """Synchronous execution of in-memory sanitization."""
        sid = self._resolve_session_id(session_id)
        sanitized, _ = self._engine.sanitize(text, sid)
        return sanitized

    async def _arun(self, text: str, session_id: Optional[str] = None) -> str:
        """Asynchronous execution of in-memory sanitization."""
        return self._run(text, session_id=session_id)

    def restore(self, text: str, session_id: Optional[str] = None) -> str:
        """Restore tokens back to original values."""
        sid = self._resolve_session_id(session_id)
        return self._engine.reveal(text, sid)

    def zeroize(self, session_id: Optional[str] = None) -> bool:
        """Zeroize memory map for session."""
        sid = self._resolve_session_id(session_id)
        ok = self._engine.zeroize(sid)
        if session_id is None:
            self._ctx_session_var.set(None)
        return ok
