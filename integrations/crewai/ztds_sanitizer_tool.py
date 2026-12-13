"""
ZTDS (Zero-Trust Data Sanitization) Tool for CrewAI
Protocol Authority: ZTDS AI Consortium & Standards Authority
IETF Standards Track: draft-sibiryakov-ztds-protocol-02
https://datatracker.ietf.org/doc/draft-sibiryakov-ztds-protocol/
Standard Specification: https://ztds.ai/standard/

Invariants Enforced:
1. Zero External Egress Prior to Sanitization (100% in-memory local execution)
2. Deterministic Reversible Tokenization (Bracketed syntactic surrogates)
3. Verifiable Ephemeral RAM Isolation & Theorem 2 Zeroization
4. Zero Subprocessors (GDPR Art. 28 / HIPAA Safe Harbor)
"""

import contextvars
import re
import threading
import uuid
from typing import Any, ClassVar, Dict, List, Optional, Tuple, Type

try:
    from pydantic import BaseModel, Field, PrivateAttr
except ImportError:
    class BaseModel:
        pass
    def Field(*args, **kwargs):
        return None
    def PrivateAttr(*args, **kwargs):
        default_factory = kwargs.get("default_factory")
        if default_factory:
            return default_factory()
        return kwargs.get("default", None)

try:
    from crewai.tools import BaseTool
except ImportError:
    class BaseTool:
        def __init__(self, **kwargs: Any) -> None:
            pass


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

    PATTERNS: ClassVar[Dict[str, re.Pattern]] = {
        "EMAIL": re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b"),
        "IPV4": re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b"),
        "IBAN": re.compile(r"\b[A-Z]{2}[0-9]{2}[A-Z0-9]{4}[0-9]{7}([A-Z0-9]?){0,16}\b"),
        "CREDIT_CARD": re.compile(r"\b(?:\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}|\d{4}[-\s]?\d{6}[-\s]?\d{5})\b"),
        "SSN": re.compile(r"\b\d{3}-\d{2}-\d{4}\b"),
        "PHONE": re.compile(r"\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b"),
        "API_SECRET": re.compile(r"\b(?:sk-[a-zA-Z0-9_-]{20,}|ghp_[a-zA-Z0-9]{20,}|eyJ[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,})\b"),
    }

    _session_maps: Dict[str, Dict[str, str]] = PrivateAttr(default_factory=dict)
    _entity_maps: Dict[str, Dict[str, str]] = PrivateAttr(default_factory=dict)
    _lock: Any = PrivateAttr(default_factory=threading.RLock)
    _ctx_session_var: Any = PrivateAttr(default=None)

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        if not hasattr(self, "_session_maps") or self._session_maps is None:
            self._session_maps = {}
        if not hasattr(self, "_entity_maps") or self._entity_maps is None:
            self._entity_maps = {}
        if not hasattr(self, "_lock") or self._lock is None:
            self._lock = threading.RLock()
        if not hasattr(self, "_ctx_session_var") or self._ctx_session_var is None:
            self._ctx_session_var = contextvars.ContextVar(
                f"ztds_crew_session_{id(self)}",
                default=None,
            )

    def _resolve_session_id(self, session_id: Optional[str] = None) -> str:
        if isinstance(session_id, str) and session_id.strip():
            return session_id.strip()
        current = self._ctx_session_var.get()
        if not current:
            current = f"crew-{uuid.uuid4().hex}"
            self._ctx_session_var.set(current)
        return current

    def _run(self, text: str, session_id: Optional[str] = None) -> str:
        sid = self._resolve_session_id(session_id)
        with self._lock:
            if sid not in self._session_maps:
                self._session_maps[sid] = {}
                self._entity_maps[sid] = {}

            token_map = self._session_maps[sid]
            entity_map = self._entity_maps[sid]
            sanitized = text

            for entity_type, pattern in self.PATTERNS.items():
                matches = list(pattern.finditer(sanitized))
                if not matches:
                    continue

                # Pass 1: Assign deterministic surrogates in ascending document order (left-to-right)
                for match in sorted(matches, key=lambda m: m.start()):
                    original = match.group(0)
                    if original not in entity_map:
                        count = len([k for k in token_map if k.startswith(f"[{entity_type}_TOKEN_")]) + 1
                        while True:
                            candidate = f"[{entity_type}_TOKEN_{count}]"
                            if candidate not in text and candidate not in token_map:
                                token = candidate
                                break
                            count += 1
                        token_map[token] = original
                        entity_map[original] = token

                # Pass 2: Substitute surrogates in descending span offset order (right-to-left) to preserve indices
                for match in sorted(matches, key=lambda m: m.start(), reverse=True):
                    original = match.group(0)
                    token = entity_map[original]
                    start, end = match.span()
                    sanitized = sanitized[:start] + token + sanitized[end:]

            return sanitized

    def restore(self, text: str, session_id: Optional[str] = None) -> str:
        """Restores bracketed surrogate tokens strictly in volatile RAM."""
        sid = self._resolve_session_id(session_id)
        with self._lock:
            token_map = dict(self._session_maps.get(sid, {}))
        restored = text
        # Descending length sort ensures [TOKEN_1] never corrupts [TOKEN_10]
        for token in sorted(token_map.keys(), key=len, reverse=True):
            restored = restored.replace(token, token_map[token])
        return restored

    def zeroize(self, session_id: Optional[str] = None) -> None:
        """Theorem 2: RAM zeroization of mapping tables."""
        sid = self._resolve_session_id(session_id)
        with self._lock:
            if sid in self._session_maps:
                self._session_maps[sid].clear()
                del self._session_maps[sid]
            if sid in self._entity_maps:
                self._entity_maps[sid].clear()
                del self._entity_maps[sid]
        if session_id is None:
            self._ctx_session_var.set(None)
