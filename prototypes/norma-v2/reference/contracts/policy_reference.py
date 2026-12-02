"""Reference design only. Host must obtain approval/scope/capability from trusted local stores; atomically consume one-shot approval and acquire idempotency lock before dispatch."""
import json, hashlib
from datetime import datetime, timezone
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker
ROOT=Path(__file__).parent
SCHEMA=json.loads((ROOT/"runtime.schema.json").read_text())
REG=json.loads((ROOT/"action-registry.json").read_text())["actions"]
def validate(kind, obj):
    Draft202012Validator({"$schema":SCHEMA["$schema"],"$defs":SCHEMA["$defs"],"$ref":"#/$defs/"+kind},format_checker=FormatChecker()).validate(obj)
def digest(params):
    return hashlib.sha256(json.dumps(params,sort_keys=True,separators=(",",":"),ensure_ascii=False,allow_nan=False).encode("utf-8")).hexdigest()
def gate(action, *, scope_id, scope_allowed, capability_available, trusted_approval=None, explicit_or_preapproved=False, now=None):
    validate("Action",action)
    if action["status"] not in ("queued","waiting_approval"): return False
    if not scope_id or not scope_allowed or not capability_available: return False
    mode=REG[action["actionType"]]["authorization"]
    if mode=="scope": return True
    if mode=="explicit_or_preapproved": return bool(explicit_or_preapproved)
    if not trusted_approval: return False
    p=trusted_approval; validate("Approval",p)
    now=now or datetime.now(timezone.utc)
    return (p["approvalId"]==action["approvalId"] and p["actionId"]==action["actionId"] and p["actionType"]==action["actionType"] and p["target"]==action["target"] and p["contextId"]==action["contextId"] and p["scope"]==scope_id and p["paramsDigest"]==digest(action["params"]) and p["decision"]=="allow" and not p["consumed"] and datetime.fromisoformat(p["expiresAt"].replace("Z","+00:00"))>now)
