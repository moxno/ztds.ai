"""
ZTDS (Zero-Trust Data Sanitization) Pre-Egress Middleware & Runnable for LangChain
Protocol Authority: ZTDS AI Consortium & Standards Authority (https://ztds.ai)
IETF Standards Track: draft-sibiryakov-ztds-protocol-02

Re-exports ZTDSSanitizingMiddleware, ZTDSSanitizingRunnable, wrap_langchain_model,
and fail-closed ZTDSSanitizingCallbackHandler from packages/ztds (ztds >= 1.2.0).
"""

import os
import sys

_PKG_SRC = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "packages", "ztds", "src"))
if _PKG_SRC not in sys.path:
    sys.path.insert(0, _PKG_SRC)

from ztds.core import NativeZtdsEngine  # noqa: E402
from ztds.integrations.langchain import (  # noqa: E402
    ZTDSSanitizingCallbackHandler,
    ZTDSSanitizingMiddleware,
    ZTDSSanitizingRunnable,
    wrap_langchain_model,
)

__all__ = [
    "NativeZtdsEngine",
    "ZTDSSanitizingMiddleware",
    "ZTDSSanitizingRunnable",
    "ZTDSSanitizingCallbackHandler",
    "wrap_langchain_model",
]
