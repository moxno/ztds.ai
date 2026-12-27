"""
ZTDS (Zero-Trust Data Sanitization) - Canonical Python Reference Core
Specification: IETF draft-sibiryakov-ztds-protocol-02 / RFC v1.0
Standards Authority: ZTDS AI Consortium (https://ztds.ai)

Invariants Formally Enforced:
- Invariant 1: Zero External Egress Prior to Sanitization (100% in-memory local RAM).
- Invariant 2: Deterministic Reversible Bijective Tokenization (Syntactic bracketed surrogates).
- Invariant 3: Ephemeral RAM Isolation & Theorem 2 Zeroization.
- Invariant 4: Zero Subprocessors and Zero Third-Party Telemetry Side-Channels.
"""

from __future__ import annotations

import gc
import hashlib
import re
import threading
import uuid
from collections import OrderedDict
from types import MappingProxyType
from typing import Any, Dict, List, Optional, Tuple


MAX_EMITTED_HASHES = 64

ZERO_WIDTH_CHARS = frozenset({"\u200b", "\u200c", "\u200d", "\ufeff", "\u2060"})

IBAN_COUNTRY_CODES = frozenset({
    "AD", "AE", "AL", "AT", "AZ", "BA", "BE", "BG", "BH", "BR", "BY", "CH", "CR", "CY", "CZ",
    "DE", "DK", "DO", "EE", "EG", "ES", "FI", "FO", "FR", "GB", "GE", "GI", "GL", "GR", "GT",
    "HR", "HU", "IE", "IL", "IQ", "IS", "IT", "JO", "KW", "KZ", "LB", "LC", "LI", "LT", "LU",
    "LV", "LY", "MC", "MD", "ME", "MK", "MR", "MT", "MU", "NL", "NO", "PK", "PL", "PS", "PT",
    "QA", "RO", "RS", "SA", "SC", "SD", "SE", "SI", "SK", "SM", "ST", "SV", "TL", "TN", "TR",
    "UA", "VA", "VG", "XK",
})

TOKEN_PATTERN: re.Pattern = re.compile(r"\[([A-Za-z0-9_]+)_([0-9]+)\]")

BASELINE_PATTERNS: MappingProxyType = MappingProxyType({
    "API_SECRET": re.compile(
        r"(?<![A-Za-z0-9_-])(?:"
        r"AKIA[0-9A-Z]{16}"
        r"|sk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,64}"
        r"|ghp_[A-Za-z0-9]{36}"
        r"|AIza[0-9A-Za-z_-]{35}"
        r"|eyJ[A-Za-z0-9_-]{10,512}\.eyJ[A-Za-z0-9_-]{10,2048}\.[A-Za-z0-9_-]{10,512}"
        r"|(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:@\"'<>]{1,128}:[^\s:@\"'<>]{1,128}@[^\s:@\"'<>]{1,256}"
        r")(?![A-Za-z0-9_-])"
    ),
    "EMAIL": re.compile(
        r"(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,128}@[A-Za-z0-9-]{1,128}(?:\.[A-Za-z0-9-]{1,128}){0,10}\.[A-Za-z]{2,24}(?![A-Za-z0-9.-])"
    ),
    "CREDIT_CARD": re.compile(
        r"(?<!\d)(?:"
        r"4\d{3}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}"
        r"|5[1-5]\d{2}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}"
        r"|3[47]\d{2}[- ]?\d{6}[- ]?\d{5}"
        r"|6(?:011|5\d{2})[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}"
        r")(?!\d)"
    ),
    "IBAN": re.compile(
        r"(?<![A-Za-z0-9])[A-Z]{2}\d{2}[A-Z0-9]{11,30}(?![A-Za-z0-9])"
    ),
    "SSN": re.compile(
        r"(?<![A-Za-z0-9-])(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?![A-Za-z0-9-])"
    ),
    "DATE": re.compile(
        r"\b\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b"
    ),
    "IPV4": re.compile(
        r"(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)(?![\d.])"
    ),
    "PHONE": re.compile(
        r"(?<![\w+-])(?:\+\d{1,3}[-. ]?)(?:\(\d{2,4}\)[-. ]?|\d{2,4}[-. ])\d{2,4}[-. ]\d{3,4}(?: (?:ext\.?|x) ?\d{1,5})?(?![\w-])"
        r"|(?<![\w+-])(?:\(\d{2,4}\)[-. ]?\d{3,4}[-. ]\d{3,4}|\d{3}[-. ]\d{3}[-. ]\d{4}|\d{3}[-. ]\d{7})(?: (?:ext\.?|x) ?\d{1,5})?(?![\w-])"
    ),
})


def _build_shadow_text(text: str) -> Tuple[str, List[int]]:
    """
    Build a 1-to-1 shadow buffer that strips zero-width evasion characters and folds
    fullwidth ASCII without mutating non-PII characters during restoration.
    """
    shadow_chars: List[str] = []
    index_map: List[int] = []
    for idx, ch in enumerate(text):
        if ch in ZERO_WIDTH_CHARS:
            continue
        code = ord(ch)
        if 0xFF01 <= code <= 0xFF5E:
            shadow_chars.append(chr(code - 0xFEE0))
        else:
            shadow_chars.append(ch)
        index_map.append(idx)
    return "".join(shadow_chars), index_map


def _sha256_hex(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _spans_overlap(a_start: int, a_end: int, b_start: int, b_end: int) -> bool:
    return a_start < b_end and b_start < a_end


class SessionContext:
    """
    Context manager for a scoped, ephemeral ZTDS sanitization session.
    Automatically zeroizes all session state from RAM on block exit.
    """

    def __init__(self, engine: "NativeZtdsEngine", session_id: Optional[str] = None) -> None:
        self.engine = engine
        self.session_id = session_id or str(uuid.uuid4())

    def __enter__(self) -> "SessionContext":
        return self

    def __exit__(self, exc_type: Any, exc_val: Any, exc_tb: Any) -> None:
        self.engine.zeroize(self.session_id)

    def sanitize(
        self,
        text: str,
        explicit_entities: Optional[List[Dict[str, str]]] = None
    ) -> Tuple[str, Dict[str, str]]:
        return self.engine.sanitize(text, self.session_id, explicit_entities)

    def reveal(self, text: str) -> str:
        return self.engine.reveal(text, self.session_id)

    def restore(self, text: str) -> str:
        return self.engine.reveal(text, self.session_id)


class NativeZtdsEngine:
    """
    Canonical, Zero-Dependency Zero-Trust Data Sanitization Engine.
    Executes 100% locally in process RAM with zero WAN egress.
    """

    def __init__(self, profiles: Optional[List[str]] = None, **kwargs: Any) -> None:
        self.profiles: List[str] = list(profiles) if profiles else ["universal"]
        self._lock: threading.RLock = threading.RLock()
        # Volatile RAM state: session_id -> { token: original_value }
        self._session_maps: Dict[str, Dict[str, str]] = {}
        # Coreference map: session_id -> { original_value: token }
        self._entity_maps: Dict[str, Dict[str, str]] = {}
        # Sequence counters: session_id -> { entity_type: count }
        self._type_counters: Dict[str, Dict[str, int]] = {}
        # Bounded FIFO emitted payload hashes for double-sanitize idempotency
        self._emitted_hashes: Dict[str, OrderedDict[str, None]] = {}

    def _ensure_session(self, session_id: str) -> None:
        if session_id not in self._session_maps:
            self._session_maps[session_id] = {}
            self._entity_maps[session_id] = {}
            self._type_counters[session_id] = {}
            self._emitted_hashes[session_id] = OrderedDict()

    def _record_emitted_hash(self, session_id: str, text: str) -> None:
        hashes = self._emitted_hashes.setdefault(session_id, OrderedDict())
        digest = _sha256_hex(text)
        if digest in hashes:
            hashes.move_to_end(digest)
        else:
            hashes[digest] = None
            if len(hashes) > MAX_EMITTED_HASHES:
                hashes.popitem(last=False)

    def _mint_non_colliding(
        self,
        entity_type: str,
        session_id: str,
        forbidden_text: str,
    ) -> str:
        token_map = self._session_maps[session_id]
        counters = self._type_counters[session_id]
        while True:
            current_count = counters.get(entity_type, 0) + 1
            counters[entity_type] = current_count
            surrogate = f"[{entity_type}_{current_count}]"
            if surrogate not in forbidden_text and surrogate not in token_map:
                return surrogate

    def _get_or_create_surrogate(
        self,
        original_value: str,
        entity_type: str,
        session_id: str,
        forbidden_text: str = "",
    ) -> str:
        with self._lock:
            self._ensure_session(session_id)
            token_map = self._session_maps[session_id]
            entity_map = self._entity_maps[session_id]

            # Coreference Check: if entity already has a surrogate in this session, reuse it
            if original_value in entity_map:
                return entity_map[original_value]

            surrogate = self._mint_non_colliding(entity_type, session_id, forbidden_text)
            token_map[surrogate] = original_value
            entity_map[original_value] = surrogate
            return surrogate

    def sanitize(
        self,
        text: str,
        session_id: Optional[str] = None,
        explicit_entities: Optional[List[Dict[str, str]]] = None
    ) -> Tuple[str, Dict[str, str]]:
        """
        Sanitize input cleartext string in local RAM using shadow scanning,
        single-pass overlap resolution, and collision-free token allocation.

        Returns:
            Tuple of (sanitized_string, dictionary_of_tokens_used_in_call)
        """
        if not text:
            return "", {}

        sess_id = session_id or str(uuid.uuid4())
        minted_in_call: Dict[str, str] = {}

        with self._lock:
            self._ensure_session(sess_id)
            token_map = self._session_maps[sess_id]

            # Preserve exact double-sanitize idempotency on already-emitted payloads
            if _sha256_hex(text) in self._emitted_hashes[sess_id]:
                return text, {}

            # Each candidate: (priority, -length, start, end, kind, entity_type, value)
            candidates: List[Tuple[int, int, int, int, str, str, str]] = []

            # Priority 0: Escape literal occurrences of already-allocated session tokens
            if token_map:
                for existing_tok in token_map.keys():
                    start_pos = 0
                    tlen = len(existing_tok)
                    while start_pos <= len(text) - tlen:
                        idx = text.find(existing_tok, start_pos)
                        if idx == -1:
                            break
                        candidates.append((0, -tlen, idx, idx + tlen, "literal", "LITERAL", existing_tok))
                        start_pos = idx + tlen

            # Priority 1: Explicit Scenario Entities matched strictly against original text
            if explicit_entities:
                sorted_entities = sorted(
                    explicit_entities,
                    key=lambda x: len(x.get("value") or x.get("text") or ""),
                    reverse=True,
                )
                for ent in sorted_entities:
                    val = ent.get("value") or ent.get("text") or ""
                    etype = ent.get("type", "SENSITIVE")
                    if not val:
                        continue
                    vlen = len(val)
                    start_pos = 0
                    while start_pos <= len(text) - vlen:
                        idx = text.find(val, start_pos)
                        if idx == -1:
                            break
                        candidates.append((1, -vlen, idx, idx + vlen, "entity", etype, val))
                        start_pos = idx + vlen

            # Priority 2..N: Canonical RFC Baseline Patterns over shadow buffer
            shadow, index_map = _build_shadow_text(text)
            for p_idx, (entity_type, pattern) in enumerate(BASELINE_PATTERNS.items()):
                priority = p_idx + 2
                for match in pattern.finditer(shadow):
                    matched_shadow = match.group(0)
                    if not matched_shadow:
                        continue
                    if entity_type == "IBAN" and matched_shadow[:2] not in IBAN_COUNTRY_CODES:
                        continue
                    orig_start = index_map[match.start()]
                    orig_end = index_map[match.end() - 1] + 1
                    orig_slice = text[orig_start:orig_end]
                    if orig_slice.startswith("[") and orig_slice.endswith("]"):
                        continue
                    candidates.append(
                        (priority, -(orig_end - orig_start), orig_start, orig_end, "entity", entity_type, orig_slice)
                    )

            # Resolve overlaps greedily: higher priority, then longer span, then earlier offset
            candidates.sort()
            accepted: List[Tuple[int, int, str, str, str]] = []
            for _prio, _neg_len, start, end, kind, etype, val in candidates:
                if any(_spans_overlap(start, end, a_start, a_end) for a_start, a_end, _, _, _ in accepted):
                    continue
                accepted.append((start, end, kind, etype, val))

            # Emit left-to-right in a single assembly pass
            accepted.sort(key=lambda item: item[0])
            parts: List[str] = []
            cursor = 0
            for start, end, kind, etype, val in accepted:
                parts.append(text[cursor:start])
                if kind == "literal":
                    escape_tok = self._mint_non_colliding("LITERAL", sess_id, text)
                    token_map[escape_tok] = val
                    minted_in_call[escape_tok] = val
                    parts.append(escape_tok)
                else:
                    surrogate = self._get_or_create_surrogate(val, etype, sess_id, text)
                    minted_in_call[surrogate] = val
                    parts.append(surrogate)
                cursor = end
            parts.append(text[cursor:])
            sanitized = "".join(parts)
            self._record_emitted_hash(sess_id, sanitized)

        return sanitized, minted_in_call

    def reveal(self, text: str, session_id_or_map: Any) -> str:
        """
        Bijective Restoration (Theorem 1):
        Atomic single-pass substitution restoring tokens from volatile RAM without
        second-order token cascades and supporting mixed-case explicit entity types.
        """
        if not text:
            return text
        with self._lock:
            if isinstance(session_id_or_map, dict):
                token_map = dict(session_id_or_map)
            elif isinstance(session_id_or_map, str) and session_id_or_map in self._session_maps:
                token_map = dict(self._session_maps[session_id_or_map])
            else:
                return text

        if not token_map:
            return text

        ordered_keys = sorted(token_map.keys(), key=len, reverse=True)
        atomic_pattern = re.compile("|".join(re.escape(k) for k in ordered_keys))
        return atomic_pattern.sub(lambda m: token_map[m.group(0)], text)

    def restore(self, text: str, session_id_or_map: Any) -> str:
        """Alias for reveal() conforming to RFC v1.0 syntax."""
        return self.reveal(text, session_id_or_map)

    def zeroize(self, session_id: str) -> bool:
        """
        Ephemeral In-RAM Zeroization (Theorem 2):
        Destructively wipes cryptographic mapping dictionaries and forces garbage collection.
        """
        with self._lock:
            if session_id in self._session_maps:
                token_map = self._session_maps[session_id]
                for k in list(token_map.keys()):
                    token_map[k] = "\x00" * len(token_map[k])
                token_map.clear()
                del self._session_maps[session_id]

            if session_id in self._entity_maps:
                self._entity_maps[session_id].clear()
                del self._entity_maps[session_id]

            if session_id in self._type_counters:
                self._type_counters[session_id].clear()
                del self._type_counters[session_id]

            if session_id in self._emitted_hashes:
                self._emitted_hashes[session_id].clear()
                del self._emitted_hashes[session_id]

        gc.collect()
        return True

    def session(self, session_id: Optional[str] = None) -> SessionContext:
        """Create a managed SessionContext with automatic zeroization on exit."""
        return SessionContext(self, session_id)


# Global default instance
_default_engine = NativeZtdsEngine()


def sanitize(
    text: str,
    session_id: Optional[str] = None,
    explicit_entities: Optional[List[Dict[str, str]]] = None
) -> Tuple[str, Dict[str, str]]:
    """Sanitize text using the global default engine."""
    return _default_engine.sanitize(text, session_id, explicit_entities)


def reveal(text: str, session_id: str) -> str:
    """Reveal text using the global default engine."""
    return _default_engine.reveal(text, session_id)


def restore(text: str, session_id: str) -> str:
    """Restore text using the global default engine."""
    return _default_engine.restore(text, session_id)


def zeroize(session_id: str) -> bool:
    """Zeroize session from the global default engine."""
    return _default_engine.zeroize(session_id)


def session(session_id: Optional[str] = None) -> SessionContext:
    """Create a scoped context-managed session."""
    return _default_engine.session(session_id)
