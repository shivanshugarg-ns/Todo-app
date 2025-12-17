import logging
import time
import uuid
from typing import Dict, List, Optional

from app.schemas.user import User, UserInDB

logger = logging.getLogger(__name__)

_users_by_id: Dict[str, UserInDB] = {}


def _find_user_by_username_or_email(value: str) -> Optional[UserInDB]:
    v = (value or "").strip().lower()
    for u in _users_by_id.values():
        if u.username.lower() == v or u.email.lower() == v:
            return u
    return None


def create_user(*, username: str, email: str, password_hash: str, is_admin: bool = False) -> UserInDB:
    user_id = str(uuid.uuid4())
    now = time.time()
    verification_token = str(uuid.uuid4())

    user = UserInDB(
        id=user_id,
        username=username,
        email=email,
        is_admin=bool(is_admin),
        is_verified=False,
        created_at=now,
        password_hash=password_hash,
        verification_token=verification_token,
    )

    _users_by_id[user_id] = user
    logger.info(f"Created user with ID: {user_id}")
    return user


def username_or_email_exists(username: str, email: str) -> bool:
    u = (username or "").strip().lower()
    e = (email or "").strip().lower()
    for existing in _users_by_id.values():
        if existing.username.lower() == u or existing.email.lower() == e:
            return True
    return False


def get_user_by_id(user_id: str) -> Optional[User]:
    u = _users_by_id.get(user_id)
    if u is None:
        return None
    return User(**u.model_dump(exclude={"password_hash", "verification_token"}))


def get_user_in_db_by_id(user_id: str) -> Optional[UserInDB]:
    return _users_by_id.get(user_id)


def get_user_in_db_by_username_or_email(value: str) -> Optional[UserInDB]:
    return _find_user_by_username_or_email(value)


def list_users() -> List[User]:
    return [User(**u.model_dump(exclude={"password_hash", "verification_token"})) for u in _users_by_id.values()]


def users_count() -> int:
    return len(_users_by_id)


def verify_user_by_token(token: str) -> Optional[User]:
    t = (token or "").strip()
    if not t:
        return None

    for user_id, u in _users_by_id.items():
        if u.verification_token == t:
            updated = u.model_copy(update={"is_verified": True, "verification_token": None})
            _users_by_id[user_id] = updated
            logger.info(f"Verified user with ID: {user_id}")
            return User(**updated.model_dump(exclude={"password_hash", "verification_token"}))

    return None


def set_admin(user_id: str, is_admin: bool) -> Optional[User]:
    u = _users_by_id.get(user_id)
    if u is None:
        return None

    updated = u.model_copy(update={"is_admin": bool(is_admin)})
    _users_by_id[user_id] = updated
    return User(**updated.model_dump(exclude={"password_hash", "verification_token"}))
