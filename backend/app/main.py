from . import config
from fastapi import FastAPI,Request,HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from .api import profile,schemes,eligibility,assistant,saved,documents,portal,opportunities,auth,ai_chat

app=FastAPI(title="SchemeSaathi AI")
app.add_middleware(CORSMiddleware,allow_origins=["http://localhost:3000","http://127.0.0.1:3000"],allow_methods=["GET","POST","PUT","DELETE"],allow_headers=["Content-Type","X-Session-Id","X-Admin-Key"])
for module in [profile,schemes,eligibility,assistant,saved,documents,portal,opportunities,auth,ai_chat]: app.include_router(module.router,prefix="/api")

def error(status,code,message):
    return JSONResponse(status_code=status,content={"data":None,"warnings":[],"error":{"code":code,"message":message}})

@app.exception_handler(HTTPException)
async def http_error(request:Request,e:HTTPException): return error(e.status_code,"HTTP_ERROR",str(e.detail))

@app.exception_handler(RequestValidationError)
async def validation_error(request:Request,e:RequestValidationError):
    details="; ".join(".".join(str(part) for part in item["loc"] if part!="body") + ": " + item["msg"] for item in e.errors())
    return error(422,"VALIDATION_ERROR",details or "Invalid input. Check the submitted fields.")

@app.exception_handler(Exception)
async def unexpected(request:Request,e:Exception): return error(500,"INTERNAL_ERROR","An unexpected error occurred.")

@app.get("/health")
def health(): return {"data":{"status":"ok"},"warnings":[],"error":None}