"""
ZTDS (Zero-Trust Data Sanitization) Node Postprocessor for LlamaIndex
Protocol Authority: ZTDS AI Consortium (https://ztds.ai)
Standard Track: IETF draft-sibiryakov-ztds-protocol-02 / RFC v1.0
"""

from __future__ import annotations

import contextvars
import threading
import uuid
from typing import Any, List, Optional

from ..core import NativeZtdsEngine

try:
    from llama_index.core.postprocessor.types import BaseNodePostprocessor
    from llama_index.core.schema import NodeWithScore, QueryBundle
except ImportError:
    class BaseNodePostprocessor:
        pass
    class NodeWithScore:
        def __init__(self, node: Any, score: float = 1.0) -> None:
            self.node = node
            self.score = score
    class QueryBundle:
        def __init__(self, query_str: str) -> None:
            self.query_str = query_str


class ZTDSNodePostprocessor(BaseNodePostprocessor):
    """
    LlamaIndex NodePostprocessor providing Zero-Trust Data Sanitization (ZTDS) RFC v1.0.
    Sanitizes retrieved text chunks prior to LLM synthesis to prevent PII and corporate
    secrets from crossing WAN sockets unmasked.
    """

    def __init__(
        self,
        session_id: Optional[str] = None,
        engine: Optional[NativeZtdsEngine] = None,
        **kwargs: Any
    ) -> None:
        super().__init__(**kwargs)
        self._explicit_session_id = session_id if isinstance(session_id, str) and session_id.strip() else None
        self.session_id = self._explicit_session_id
        self.engine = engine or NativeZtdsEngine()
        self._lock = threading.RLock()
        self._ctx_session_var: contextvars.ContextVar[Optional[str]] = contextvars.ContextVar(
            f"ztds_pkg_llama_session_{id(self)}",
            default=None,
        )

    def _resolve_session_id(self, session_id: Optional[str] = None) -> str:
        if isinstance(session_id, str) and session_id.strip():
            return session_id.strip()
        if self._explicit_session_id:
            return self._explicit_session_id
        with self._lock:
            current = self._ctx_session_var.get()
            if not current:
                current = f"llama-{uuid.uuid4().hex}"
                self._ctx_session_var.set(current)
            return current

    def sanitize_text(self, text: str, session_id: Optional[str] = None) -> str:
        """Sanitize text chunk in local RAM."""
        sid = self._resolve_session_id(session_id)
        sanitized, _ = self.engine.sanitize(text, sid)
        return sanitized

    def postprocess_nodes(
        self,
        nodes: List[NodeWithScore],
        query_bundle: Optional[QueryBundle] = None,
        session_id: Optional[str] = None,
    ) -> List[NodeWithScore]:
        """Sanitizes text across retrieved RAG nodes in-place."""
        sid = self._resolve_session_id(session_id)
        for node_with_score in nodes:
            node = node_with_score.node
            if hasattr(node, "text") and node.text:
                node.text = self.sanitize_text(node.text, session_id=sid)
            elif hasattr(node, "get_content"):
                content = node.get_content()
                if content and hasattr(node, "set_content"):
                    node.set_content(self.sanitize_text(content, session_id=sid))
        return nodes

    def restore_text(self, text: str, session_id: Optional[str] = None) -> str:
        """Restore tokens back to original values."""
        sid = self._resolve_session_id(session_id)
        return self.engine.reveal(text, sid)

    def zeroize(self, session_id: Optional[str] = None) -> bool:
        """Zeroize memory map for session."""
        sid = self._resolve_session_id(session_id)
        ok = self.engine.zeroize(sid)
        if session_id is None and not self._explicit_session_id:
            self._ctx_session_var.set(None)
        return ok
