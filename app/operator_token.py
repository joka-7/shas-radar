"""The secret that unlocks the operator-only health figures.

The memory report (resident size, limits, what is cached) tells a visitor how close the
container is to its limit and which requests load the most, which helps someone trying to
exhaust it. So it is served only to a caller who presents the token set in HEALTH_TOKEN as
``Authorization: Bearer <token>``. With HEALTH_TOKEN unset the figures are never served.
"""

import hmac
from collections.abc import Mapping

ENV_NAME = "HEALTH_TOKEN"
MIN_LENGTH = 32
_SCHEME = "bearer "


class OperatorTokenError(ValueError):
    """HEALTH_TOKEN is set but is not a usable secret; raised at startup."""


def operator_token_from_environ(environ: Mapping[str, str]) -> str | None:
    """The token in HEALTH_TOKEN, or ``None`` when it is unset or blank.

    Raises:
        OperatorTokenError: If the token is shorter than ``MIN_LENGTH`` characters, or is
            not printable ASCII (a header arrives decoded as latin-1, so such a token could
            never match and the operator would be locked out without a word).
    """
    token = environ.get(ENV_NAME, "").strip()
    if not token:
        return None
    if len(token) < MIN_LENGTH:
        raise OperatorTokenError(
            f"{ENV_NAME} must be at least {MIN_LENGTH} characters, got {len(token)}"
        )
    if not (token.isascii() and token.isprintable()):
        raise OperatorTokenError(f"{ENV_NAME} must be printable ASCII")
    return token


def presents_operator_token(authorization: str | None, token: str | None) -> bool:
    """Whether an Authorization header carries the operator token.

    Args:
        authorization: The request's Authorization header, if any.
        token: The configured token; ``None`` means no caller is the operator.

    Returns:
        ``True`` only for ``Bearer <token>`` with the configured token.
    """
    if token is None or authorization is None:
        return False
    if authorization[: len(_SCHEME)].lower() != _SCHEME:
        return False
    presented = authorization[len(_SCHEME) :].strip()
    # Constant-time, so the response time does not reveal how much of a guess was right.
    return hmac.compare_digest(presented.encode(), token.encode())
