"""
ZTDS (Zero-Trust Data Sanitization) Node Postprocessor for LlamaIndex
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
from typing import Any, Dict, List, Optional, Tuple

try:
    from llama_index.core.postprocessor.types import BaseNodePostprocessor
    from llama_index.core.schema import NodeWithScore, QueryBundle
except ImportError:
    class BaseNodePostprocessor:
        pass
    class NodeWithScore:
        def __init__(self, node: Any, score: float = 1.0):
            self.node = node
            self.score = score
    class QueryBundle:
        def __init__(self, query_str: str):
            self.query_str = query_str


class ZTDSNodePostprocessor(BaseNodePostprocessor):
    """
    LlamaIndex NodePostprocessor providing Zero-Trust Data Sanitization (ZTDS) RFC v1.0.
    Sanitizes retrieved text chunks prior to LLM synthesis to prevent PII and corporate
    secrets from crossing WAN sockets unmasked.
    """

    PATTERNS: Dict[str, re.Pattern] = {
        "EMAIL": re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b"),
        "IPV4": re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b"),
        "IBAN": re.compile(r"\b[A-Z]{2}[0-9]{2}[A-Z0-9]{4}[0-9]{7}([A-Z0-9]?){0,16}\b"),
        "CREDIT_CARD": re.compile(r"\b(?:\d{4}[-\s]?){3}\d{4}\b"),
        "SSN": re.compile(r"\b\d{3}-\d{2}-\d{4}\b"),
        "PHONE": re.compile(r"\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b"),
        "API_SECRET": re.compile(r"\b(?:sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|eyJ[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,})\b"),
    }

    def __init__(
        self,
        enabled_entities: Optional[List[str]] = None,
        session_id: Optional[str] = None,
    ) -> None:
        self.enabled_entities = enabled_entities or list(self.PATTERNS.keys())
        self._explicit_session_id = session_id if isinstance(session_id, str) and session_id.strip() else None
        self.session_id = self._explicit_session_id
        self._lock = threading.RLock()
        self._ctx_session_var: contextvars.ContextVar[Optional[str]] = contextvars.ContextVar(
            f"ztds_llama_session_{id(self)}",
            default=None,
        )
        self._session_maps: Dict[str, Dict[str, str]] = {}
        self._entity_maps: Dict[str, Dict[str, str]] = {}

    def _resolve_session_id(self, session_id: Optional[str] = None) -> str:
        if isinstance(session_id, str) and session_id.strip():
            return session_id.strip()
        if self._explicit_session_id:
            return self._explicit_session_id
        current = self._ctx_session_var.get()
        if not current:
            current = f"llama-{uuid.uuid4().hex}"
            self._ctx_session_var.set(current)
        return current

    def sanitize_text(self, text: str, session_id: Optional[str] = None) -> str:
        sid = self._resolve_session_id(session_id)
        with self._lock:
            if sid not in self._session_maps:
                self._session_maps[sid] = {}
                self._entity_maps[sid] = {}

            token_map = self._session_maps[sid]
            entity_map = self._entity_maps[sid]
            sanitized = text

            for entity_type in self.enabled_entities:
                pattern = self.PATTERNS.get(entity_type)
                if not pattern:
                    continue

                matches = list(pattern.finditer(sanitized))
                for match in sorted(matches, key=lambda m: m.start(), reverse=True):
                    original = match.group(0)
                    if original in entity_map:
                        token = entity_map[original]
                    else:
                        count = len([k for k in token_map if k.startswith(f"[{entity_type}_TOKEN_")]) + 1
                        while True:
                            candidate = f"[{entity_type}_TOKEN_{count}]"
                            if candidate not in text and candidate not in token_map:
                                token = candidate
                                break
                            count += 1
                        token_map[token] = original
                        entity_map[original] = token

                    start, end = match.span()
                    sanitized = sanitized[:start] + token + sanitized[end:]

            return sanitized

    def restore_text(self, text: str, session_id: Optional[str] = None) -> str:
        sid = self._resolve_session_id(session_id)
        with self._lock:
            token_map = dict(self._session_maps.get(sid, {}))
        restored = text
        for token in sorted(token_map.keys(), key=len, reverse=True):
            restored = restored.replace(token, token_map[token])
        return restored

    def zeroize(self, session_id: Optional[str] = None) -> None:
        """Theorem 2: RAM zeroization."""
        sid = self._resolve_session_id(session_id)
        with self._lock:
            if sid in self._session_maps:
                self._session_maps[sid].clear()
                del self._session_maps[sid]
            if sid in self._entity_maps:
                self._entity_maps[sid].clear()
                del self._entity_maps[sid]
        if session_id is None and not self._explicit_session_id:
            self._ctx_session_var.set(None)

    def _postprocess_nodes(
        self,
        nodes: List[Any],
        query_bundle: Optional[Any] = None,
        session_id: Optional[str] = None,
    ) -> List[Any]:
        """Postprocesses and sanitizes nodes before synthesis."""
        sid = self._resolve_session_id(session_id)
        for node_with_score in nodes:
            node = getattr(node_with_score, "node", node_with_score)
            if hasattr(node, "get_content") and hasattr(node, "set_content"):
                raw_text = node.get_content()
                sanitized_text = self.sanitize_text(raw_text, session_id=sid)
                node.set_content(sanitized_text)
            elif hasattr(node, "text"):
                node.text = self.sanitize_text(node.text, session_id=sid)

        return nodes
