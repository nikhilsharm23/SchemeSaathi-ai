import re
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from ..services.general_chat import is_configured, reply
from .common import ok

router = APIRouter()

SENSITIVE = re.compile(r"aadhaar|aadhar|bank account|account number|password|otp|पासवर्ड|आधार|बैंक|ओटीपी", re.I)


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1)


class AiChatIn(BaseModel):
    messages: list[Turn] = Field(min_length=1, max_length=20)


@router.post("/ai-chat")
def ai_chat(body: AiChatIn):
    if body.messages[-1].role != "user":
        raise HTTPException(422, "Last message must be from the user")
    if SENSITIVE.search(body.messages[-1].content):
        return ok({"answer": "Please do not share sensitive information such as Aadhaar, bank account details, passwords, or OTPs."})
    if not is_configured():
        raise HTTPException(503, "AI assistant is not configured. backend/.env mein LLM settings check karein.")
    try:
        answer = reply([turn.model_dump() for turn in body.messages])
    except (httpx.HTTPError, RuntimeError, ValueError, KeyError, IndexError):
        raise HTTPException(503, "AI service abhi uplabdh nahi hai. Thodi der baad try karein.")
    return ok({"answer": answer})
