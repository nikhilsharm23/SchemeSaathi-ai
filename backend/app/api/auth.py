from fastapi import APIRouter, HTTPException, Request, Response

from ..config import env
from ..database import user_store
from ..models.auth import LoginIn, SignupIn
from ..services.auth import (
    COOKIE_NAME,
    create_token,
    get_current_user,
    hash_password,
    public_user,
    token_hours,
    verify_password,
)
from .common import ok

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_auth_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=env("COOKIE_SECURE").lower() == "true",
        max_age=token_hours() * 3600,
        path="/",
    )


@router.post("/signup", status_code=201)
def signup(body: SignupIn, response: Response):
    if user_store.find_by_email(body.email):
        raise HTTPException(status_code=409, detail="Is email se account pehle se hai")
    user = user_store.create(body.name, body.email, hash_password(body.password))
    _set_auth_cookie(response, create_token(user["id"], user["email"]))
    return ok({"user": public_user(user)})


@router.post("/login")
def login(body: LoginIn, response: Response):
    user = user_store.find_by_email(body.email)
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ya password galat hai")
    _set_auth_cookie(response, create_token(user["id"], user["email"]))
    return ok({"user": public_user(user)})


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(COOKIE_NAME, path="/")
    return ok({"ok": True})


@router.get("/me")
def me(request: Request):
    try:
        return ok({"user": public_user(get_current_user(request))})
    except HTTPException:
        return ok({"user": None})