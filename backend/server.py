from fastapi import FastAPI, APIRouter, HTTPException, Body
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone

from seed_data import TOOLS_SEED, LIBRARY_SEED, COMMANDS_SEED, SCENARIOS_SEED
from lineage_content import LINEAGE_ARTICLES
from manual_ethical_hacking import ETHICAL_HACKING_MANUAL
from manual_linux import LINUX_MANUAL
from manual_networking import NETWORKING_MANUAL
from manual_python import PYTHON_MANUAL
from manual_hacking import HACKING_MANUAL
from manual_github import GITHUB_MANUAL
from manual_termux import TERMUX_MANUAL
from manual_termux_libs import TERMUX_LIBS_MANUAL
from manual_rooted_pixel7 import ROOTED_PIXEL7_MANUAL
from manual_cli import CLI_MANUAL
from manual_lineage_advanced import LINEAGE_ADVANCED
from manual_linux_advanced import LINUX_ADVANCED
from tools_top100 import TOP_TOOLS

# Merge the in-depth manuals/series into the Library content
_existing_slugs = {a["slug"] for a in LIBRARY_SEED}
for _art in (LINEAGE_ARTICLES + ETHICAL_HACKING_MANUAL + LINUX_MANUAL
             + NETWORKING_MANUAL + PYTHON_MANUAL + HACKING_MANUAL
             + GITHUB_MANUAL + TERMUX_MANUAL + TERMUX_LIBS_MANUAL
             + ROOTED_PIXEL7_MANUAL + CLI_MANUAL + LINEAGE_ADVANCED
             + LINUX_ADVANCED):
    if _art["slug"] not in _existing_slugs:
        LIBRARY_SEED.append(_art)
        _existing_slugs.add(_art["slug"])

# Merge the top-100 tools into the Tool Encyclopedia
_tool_slugs = {t["slug"] for t in TOOLS_SEED}
for _tool in TOP_TOOLS:
    if _tool["slug"] not in _tool_slugs:
        TOOLS_SEED.append(_tool)
        _tool_slugs.add(_tool["slug"])

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# -------- Models --------
class GenerateRequest(BaseModel):
    api_key: str
    prompt: str
    content_type: str = "lesson"  # lesson | quiz | scenario | tool_doc
    model: Optional[str] = None


class GenerateResponse(BaseModel):
    id: str
    content: str
    model: str
    content_type: str
    created_at: str


class ProgressUpdate(BaseModel):
    scenario_slug: str
    completed: bool = True
    xp_earned: int = 0


class UserProgress(BaseModel):
    user_id: str = "default"
    total_xp: int = 0
    level: int = 1
    completed_scenarios: List[str] = []
    achievements: List[Dict[str, Any]] = []
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


def _clean(doc: dict) -> dict:
    doc.pop("_id", None)
    return doc


# -------- Helpers --------
def choose_model(content_type: str) -> str:
    return "gemini-2.5-pro" if content_type in {"lesson", "scenario"} else "gemini-2.5-flash"


def build_prompt(req: GenerateRequest) -> str:
    base = f"You are an elite cybersecurity trainer for ethical hackers. Generate a {req.content_type}.\n"
    if req.content_type == "lesson":
        base += "Include a clear explanation, 2-3 real examples, best practices, and a summary. Use markdown.\n"
    elif req.content_type == "quiz":
        base += ("Generate 5 multiple-choice questions as a JSON array. Each question object: "
                 "{question, options (array of 4 strings), correct_option (integer 0-3), explanation (string)}. "
                 "Return ONLY the JSON array, no markdown fences, no prose.\n")
    elif req.content_type == "scenario":
        base += ("Generate an interactive penetration testing lab as a SINGLE JSON object with EXACTLY these keys: "
                 "title (string), objective (string), difficulty (one of Easy/Medium/Hard), "
                 "estimated_xp (integer between 100 and 500), duration (string like '30 min'), "
                 "category (one of Recon/Web/Network/Windows/Cloud/Wireless/Password/Social/Linux/Reporting), "
                 "steps (array of 5 action strings), hints (array of 2 helpful hint strings), "
                 "success_criteria (string). Return ONLY the JSON object, no markdown fences, no prose.\n")
    elif req.content_type == "tool_doc":
        base += "Include: overview, install command, 4-6 key commands with explanations, common pitfalls. Markdown.\n"
    base += f"\nUser prompt: {req.prompt}\n"
    base += "\nRemind the reader that any hands-on testing must be on systems they own or have written authorization to test."
    return base


# -------- Routes --------
@api_router.get("/")
async def root():
    return {"message": "CyberDeck API online", "version": "1.0"}


@api_router.post("/seed")
async def seed_content():
    """Idempotent seeding of tools, library, commands, scenarios."""
    counts = {}

    # Tools
    for t in TOOLS_SEED:
        await db.tools.update_one({"slug": t["slug"]}, {"$set": t}, upsert=True)
    counts["tools"] = await db.tools.count_documents({})

    for a in LIBRARY_SEED:
        await db.library.update_one({"slug": a["slug"]}, {"$set": a}, upsert=True)
    counts["library"] = await db.library.count_documents({})

    for c in COMMANDS_SEED:
        await db.commands.update_one({"cmd": c["cmd"]}, {"$set": c}, upsert=True)
    counts["commands"] = await db.commands.count_documents({})

    for s in SCENARIOS_SEED:
        await db.scenarios.update_one({"slug": s["slug"]}, {"$set": s}, upsert=True)
    counts["scenarios"] = await db.scenarios.count_documents({})

    # Init default progress
    existing = await db.progress.find_one({"user_id": "default"})
    if not existing:
        await db.progress.insert_one(UserProgress().model_dump())

    return {"ok": True, "counts": counts}


@api_router.get("/tools")
async def list_tools(q: Optional[str] = None, category: Optional[str] = None):
    query: Dict[str, Any] = {}
    if category and category != "All":
        query["category"] = category
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"tagline": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    docs = await db.tools.find(query, {"_id": 0}).to_list(500)
    return docs


@api_router.get("/tools/{slug}")
async def get_tool(slug: str):
    doc = await db.tools.find_one({"slug": slug}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Tool not found")
    return doc


@api_router.get("/library")
async def list_library(category: Optional[str] = None):
    query: Dict[str, Any] = {}
    if category and category != "All":
        query["category"] = category
    docs = await db.library.find(query, {"_id": 0}).to_list(500)
    return docs


@api_router.get("/library/{slug}")
async def get_article(slug: str):
    doc = await db.library.find_one({"slug": slug}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Article not found")
    return doc


@api_router.get("/commands")
async def list_commands(q: Optional[str] = None, category: Optional[str] = None):
    query: Dict[str, Any] = {}
    if category and category != "All":
        query["category"] = category
    if q:
        query["$or"] = [
            {"cmd": {"$regex": q, "$options": "i"}},
            {"desc": {"$regex": q, "$options": "i"}},
        ]
    docs = await db.commands.find(query, {"_id": 0}).to_list(1000)
    return docs


@api_router.get("/scenarios")
async def list_scenarios(difficulty: Optional[str] = None, category: Optional[str] = None):
    query: Dict[str, Any] = {}
    if difficulty and difficulty != "All":
        query["difficulty"] = difficulty
    if category and category != "All":
        query["category"] = category
    docs = await db.scenarios.find(query, {"_id": 0}).to_list(500)
    return docs


@api_router.get("/scenarios/{slug}")
async def get_scenario(slug: str):
    doc = await db.scenarios.find_one({"slug": slug}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Scenario not found")
    return doc


@api_router.get("/progress")
async def get_progress():
    doc = await db.progress.find_one({"user_id": "default"}, {"_id": 0})
    if not doc:
        doc = UserProgress().model_dump()
        await db.progress.insert_one(doc)
    return doc


@api_router.post("/progress")
async def update_progress(update: ProgressUpdate):
    doc = await db.progress.find_one({"user_id": "default"}, {"_id": 0})
    if not doc:
        doc = UserProgress().model_dump()

    completed = set(doc.get("completed_scenarios", []))
    total_xp = doc.get("total_xp", 0)

    if update.completed and update.scenario_slug not in completed:
        completed.add(update.scenario_slug)
        total_xp += update.xp_earned

    level = 1 + (total_xp // 500)

    achievements = doc.get("achievements", [])
    ach_keys = {a.get("key") for a in achievements}
    milestones = [
        ("first_blood", "First Blood", 1),
        ("script_kiddie", "Script Kiddie", 3),
        ("l33t_hax0r", "l33t hax0r", 6),
    ]
    for key, name, need in milestones:
        if len(completed) >= need and key not in ach_keys:
            achievements.append({"key": key, "name": name, "unlocked_at": datetime.now(timezone.utc).isoformat()})

    new_doc = {
        "user_id": "default",
        "total_xp": total_xp,
        "level": level,
        "completed_scenarios": list(completed),
        "achievements": achievements,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.progress.update_one({"user_id": "default"}, {"$set": new_doc}, upsert=True)
    return new_doc


@api_router.post("/progress/reset")
async def reset_progress():
    fresh = UserProgress().model_dump()
    await db.progress.update_one({"user_id": "default"}, {"$set": fresh}, upsert=True)
    return fresh


class AwardRequest(BaseModel):
    xp: int = 0


@api_router.post("/progress/award")
async def award_xp(req: AwardRequest):
    doc = await db.progress.find_one({"user_id": "default"}, {"_id": 0}) or UserProgress().model_dump()
    total_xp = doc.get("total_xp", 0) + max(0, req.xp)
    level = 1 + (total_xp // 500)
    new_doc = {
        "user_id": "default",
        "total_xp": total_xp,
        "level": level,
        "completed_scenarios": doc.get("completed_scenarios", []),
        "achievements": doc.get("achievements", []),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.progress.update_one({"user_id": "default"}, {"$set": new_doc}, upsert=True)
    return new_doc


class SaveScenario(BaseModel):
    title: str
    objective: str
    difficulty: str = "Medium"
    xp: int = 200
    duration: str = "30 min"
    category: str = "Web"
    steps: List[str] = []
    hints: List[str] = []
    success_criteria: str = ""


@api_router.post("/scenarios/save")
async def save_scenario(s: SaveScenario):
    slug = f"ai-{uuid.uuid4().hex[:10]}"
    doc = s.model_dump()
    doc["slug"] = slug
    doc["ai_generated"] = True
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.scenarios.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


@api_router.delete("/scenarios/{slug}")
async def delete_scenario(slug: str):
    await db.scenarios.delete_one({"slug": slug, "ai_generated": True})
    return {"ok": True}


@api_router.get("/stats")
async def get_stats():
    tools_ct = await db.tools.count_documents({})
    lib_ct = await db.library.count_documents({})
    cmd_ct = await db.commands.count_documents({})
    scen_ct = await db.scenarios.count_documents({})
    prog = await db.progress.find_one({"user_id": "default"}, {"_id": 0}) or UserProgress().model_dump()
    ai_ct = await db.ai_generated.count_documents({})
    return {
        "tools": tools_ct,
        "library": lib_ct,
        "commands": cmd_ct,
        "scenarios": scen_ct,
        "ai_generated": ai_ct,
        "progress": prog,
    }


# -------- Gemini BYOK --------
@api_router.post("/generate", response_model=GenerateResponse)
async def generate_content(req: GenerateRequest):
    if not req.api_key or len(req.api_key) < 10:
        raise HTTPException(400, "A valid Gemini API key is required. Add it in Settings.")

    try:
        from google import genai as genai_sdk
        gclient = genai_sdk.Client(api_key=req.api_key)
        model_name = req.model or choose_model(req.content_type)
        full_prompt = build_prompt(req)

        response = gclient.models.generate_content(model=model_name, contents=full_prompt)
        text = getattr(response, "text", None) or ""
        if not text:
            # try candidates fallback
            try:
                text = response.candidates[0].content.parts[0].text
            except Exception:
                text = str(response)

        gid = str(uuid.uuid4())
        doc = {
            "id": gid,
            "content": text,
            "model": model_name,
            "content_type": req.content_type,
            "prompt": req.prompt,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.ai_generated.insert_one(doc.copy())
        return GenerateResponse(
            id=gid, content=text, model=model_name,
            content_type=req.content_type, created_at=doc["created_at"],
        )
    except HTTPException:
        raise
    except Exception as e:
        msg = str(e)
        logger.exception("Gemini generation failed")
        if "API key" in msg or "PERMISSION" in msg or "401" in msg or "403" in msg:
            raise HTTPException(400, "Gemini rejected the API key. Verify it in Settings.")
        raise HTTPException(500, f"Generation failed: {msg[:200]}")


@api_router.get("/ai/history")
async def ai_history():
    docs = await db.ai_generated.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return docs


@api_router.delete("/ai/history/{gid}")
async def delete_ai(gid: str):
    await db.ai_generated.delete_one({"id": gid})
    return {"ok": True}


# -------- Backup / Restore --------
@api_router.get("/backup")
async def backup():
    payload = {
        "version": 1,
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "tools": await db.tools.find({}, {"_id": 0}).to_list(10000),
        "library": await db.library.find({}, {"_id": 0}).to_list(10000),
        "commands": await db.commands.find({}, {"_id": 0}).to_list(10000),
        "scenarios": await db.scenarios.find({}, {"_id": 0}).to_list(10000),
        "progress": await db.progress.find_one({"user_id": "default"}, {"_id": 0}),
        "ai_generated": await db.ai_generated.find({}, {"_id": 0}).to_list(10000),
    }
    return payload


@api_router.post("/restore")
async def restore(payload: Dict[str, Any] = Body(...)):
    counts = {}
    for key in ["tools", "library", "commands", "scenarios", "ai_generated"]:
        items = payload.get(key, [])
        if items:
            await db[key].delete_many({})
            await db[key].insert_many([dict(it) for it in items])
            counts[key] = len(items)
    if payload.get("progress"):
        p = payload["progress"]
        p["user_id"] = "default"
        await db.progress.update_one({"user_id": "default"}, {"$set": p}, upsert=True)
        counts["progress"] = 1
    return {"ok": True, "restored": counts}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_seed():
    try:
        if await db.tools.count_documents({}) == 0:
            for t in TOOLS_SEED:
                await db.tools.update_one({"slug": t["slug"]}, {"$set": t}, upsert=True)
        if await db.library.count_documents({}) == 0:
            for a in LIBRARY_SEED:
                await db.library.update_one({"slug": a["slug"]}, {"$set": a}, upsert=True)
        if await db.commands.count_documents({}) == 0:
            for c in COMMANDS_SEED:
                await db.commands.update_one({"cmd": c["cmd"]}, {"$set": c}, upsert=True)
        if await db.scenarios.count_documents({}) == 0:
            for s in SCENARIOS_SEED:
                await db.scenarios.update_one({"slug": s["slug"]}, {"$set": s}, upsert=True)
        if not await db.progress.find_one({"user_id": "default"}):
            await db.progress.insert_one(UserProgress().model_dump())
        logger.info("CyberDeck seed complete")
    except Exception as e:
        logger.error(f"Startup seed failed: {e}")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
