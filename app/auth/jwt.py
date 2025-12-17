import os
import time
from typing import Any, Dict, Optional

from jose import JWTError, jwt

_SECRET_KEY = os.getenv("TODO_APP_JWT_SECRET", "dev-secret-change-me")
_ALGORITHM = "HS256"


def create_access_token(*, subject: str, is_admin: bool, expires_in_seconds: int = 3600) -> str:
    now = int(time.time())
    payload: Dict[str, Any] = {
        "sub": subject,
        "admin": bool(is_admin),
        "iat": now,
        "exp": now + int(expires_in_seconds),
    }
    return jwt.encode(payload, _SECRET_KEY, algorithm=_ALGORITHM)


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        return jwt.decode(token, _SECRET_KEY, algorithms=[_ALGORITHM])
    except JWTError:
        return None
