from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import RedirectResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel
from typing import Optional
from contextlib import asynccontextmanager
import os
import hashlib
from datetime import datetime, timezone, timedelta
from bson import ObjectId
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb+srv://testuser:testpassword123@cluster0.vulsn3z.mongodb.net/?appName=Cluster0")
JWT_SECRET = os.getenv("JWT_SECRET", "supersecretkey")

client = None
db = None
scores_collection = None
users_collection = None
tournaments_collection = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    global client, db, scores_collection, users_collection, tournaments_collection
    try:
        client = AsyncIOMotorClient(MONGO_URI)
        db = client["jimbo_jump"]
        scores_collection = db["scores"]
        users_collection = db["users"]
        tournaments_collection = db["tournaments"]
        print("Connected to MongoDB!")
    except Exception as e:
        print(f"Error connecting to MongoDB: {e}")
    yield
    # Shutdown
    if client:
        client.close()

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ScoreSubmit(BaseModel):
    username: str
    score: int

class LoginRequest(BaseModel):
    username: str
    password: str

class TournamentCreateRequest(BaseModel):
    username: str

class TournamentJoinRequest(BaseModel):
    tournament_id: str
    username: str

class TournamentSubmitRequest(BaseModel):
    tournament_id: str
    username: str
    score: int

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

@app.post("/api/signup")
async def signup(req: LoginRequest):
    if len(req.username) > 20 or len(req.username) == 0:
        raise HTTPException(status_code=400, detail="Invalid username")
    if len(req.password) < 3:
        raise HTTPException(status_code=400, detail="Password must be at least 3 characters")
        
    user = await users_collection.find_one({"username": req.username})
    if user:
        raise HTTPException(status_code=400, detail="Username already exists")
        
    new_user = {"username": req.username, "password": hash_password(req.password), "coins": 1000}
    await users_collection.insert_one(new_user)
    return {"username": new_user["username"], "coins": new_user["coins"]}

@app.post("/api/login")
async def login(req: LoginRequest):
    if len(req.username) > 20 or len(req.username) == 0:
        raise HTTPException(status_code=400, detail="Invalid username")
        
    user = await users_collection.find_one({"username": req.username})
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")
        
    # Check password (handle legacy users without password who used '123')
    if "password" not in user:
        if req.password != "123":
            raise HTTPException(status_code=401, detail="Legacy users must use '123' as password")
    elif user["password"] != hash_password(req.password):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    return {"username": user["username"], "coins": user["coins"]}

@app.post("/api/score")
async def add_score(score_data: ScoreSubmit):
    if len(score_data.username) > 20 or len(score_data.username) == 0:
        raise HTTPException(status_code=400, detail="Invalid username")
    
    new_doc = {
        "username": score_data.username,
        "score": score_data.score
    }
    
    result = await scores_collection.insert_one(new_doc)
    return {"message": "Score saved successfully", "id": str(result.inserted_id)}

@app.get("/api/leaderboard")
async def get_leaderboard():
    try:
        cursor = scores_collection.find({}, {"_id": 0}).sort("score", -1).limit(100)
        scores = await cursor.to_list(length=100)
        return {"leaderboard": scores}
    except Exception as e:
        print(f"Failed to fetch: {e}")
        return {"leaderboard": []}

@app.post("/api/tournament/create")
async def create_tournament(req: TournamentCreateRequest):
    user = await users_collection.find_one({"username": req.username})
    if not user or user["coins"] < 100:
        raise HTTPException(status_code=400, detail="Not enough coins")
        
    await users_collection.update_one({"username": req.username}, {"$inc": {"coins": -100}})
    
    new_tourney = {
        "player1": req.username,
        "player2": None,
        "score1": None,
        "score2": None,
        "status": "playing_p1",
        "created_at": datetime.now(timezone.utc),
        "expires_at": None
    }
    res = await tournaments_collection.insert_one(new_tourney)
    return {"tournament_id": str(res.inserted_id), "status": "playing_p1"}

@app.get("/api/tournaments")
async def get_tournaments():
    now = datetime.now(timezone.utc)
    
    # Sweep expired tournaments
    expired_cursor = tournaments_collection.find({
        "status": "open",
        "expires_at": {"$lte": now}
    })
    async for tourney in expired_cursor:
        await tournaments_collection.update_one({"_id": tourney["_id"]}, {"$set": {"status": "cancelled"}})
        # Refund P1
        await users_collection.update_one({"username": tourney["player1"]}, {"$inc": {"coins": 100}})

    # Fetch active open ones
    cursor = tournaments_collection.find({"status": "open"}).sort("expires_at", 1)
    open_tourneys = []
    async for t in cursor:
        expires = t.get("expires_at")
        if expires and expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
            
        open_tourneys.append({
            "id": str(t["_id"]),
            "player1": t["player1"],
            "score1": t["score1"],
            "expires_in_seconds": max(0, int((expires - now).total_seconds())) if expires else 0
        })
    return {"tournaments": open_tourneys}

@app.post("/api/tournament/join")
async def join_tournament(req: TournamentJoinRequest):
    import bson.errors
    try:
        obj_id = ObjectId(req.tournament_id)
    except bson.errors.InvalidId:
         raise HTTPException(status_code=400, detail="Invalid ID")

    user = await users_collection.find_one({"username": req.username})
    if not user or user["coins"] < 100:
        raise HTTPException(status_code=400, detail="Not enough coins")

    tourney = await tournaments_collection.find_one({"_id": obj_id, "status": "open"})
    if not tourney:
        raise HTTPException(status_code=404, detail="Tournament no longer open")
        
    if tourney["player1"] == req.username:
        raise HTTPException(status_code=400, detail="Cannot challenge yourself")

    await users_collection.update_one({"username": req.username}, {"$inc": {"coins": -100}})
    
    await tournaments_collection.update_one(
        {"_id": obj_id},
        {"$set": {"player2": req.username, "status": "playing_p2"}}
    )
    return {"tournament_id": str(obj_id), "status": "playing_p2"}

@app.get("/api/tournament/status/{tournament_id}")
async def get_tournament_status(tournament_id: str):
    import bson.errors
    try:
        obj_id = ObjectId(tournament_id)
    except bson.errors.InvalidId:
         raise HTTPException(status_code=400, detail="Invalid tournament ID")

    tourney = await tournaments_collection.find_one({"_id": obj_id})
    if not tourney:
        raise HTTPException(status_code=404, detail="Tournament not found")
        
    return {
        "id": str(tourney["_id"]),
        "status": tourney["status"],
        "player1": tourney.get("player1"),
        "player2": tourney.get("player2"),
        "score1": tourney.get("score1"),
        "score2": tourney.get("score2")
    }

@app.post("/api/tournament/submit")
async def submit_tournament_score(req: TournamentSubmitRequest):
    import bson.errors
    try:
        obj_id = ObjectId(req.tournament_id)
    except bson.errors.InvalidId:
         raise HTTPException(status_code=400, detail="Invalid tournament ID")

    tourney = await tournaments_collection.find_one({"_id": obj_id})
    if not tourney:
        raise HTTPException(status_code=400, detail="Tournament invalid")
        
    if tourney["player1"] == req.username and tourney["status"] == "playing_p1":
        # P1 Submitted -> Open it
        now = datetime.now(timezone.utc)
        await tournaments_collection.update_one({"_id": obj_id}, {
            "$set": {
                "score1": req.score, 
                "status": "open",
                "expires_at": now + timedelta(minutes=2)
            }
        })
        return {"status": "open"}
        
    elif tourney["player2"] == req.username and tourney["status"] == "playing_p2":
        # P2 Submitted -> Evaluate and distribute prize
        await tournaments_collection.update_one({"_id": obj_id}, {
            "$set": {"score2": req.score, "status": "finished"}
        })
        
        # Determine winner
        s1 = tourney["score1"]
        s2 = req.score
        if s1 > s2:
            await users_collection.update_one({"username": tourney["player1"]}, {"$inc": {"coins": 180}})
        elif s2 > s1:
            await users_collection.update_one({"username": tourney["player2"]}, {"$inc": {"coins": 180}})
        else:
            await users_collection.update_one({"username": tourney["player1"]}, {"$inc": {"coins": 90}})
            await users_collection.update_one({"username": tourney["player2"]}, {"$inc": {"coins": 90}})
            
        return {"status": "finished", "score1": s1, "score2": s2}
        
    else:
        raise HTTPException(status_code=400, detail="Invalid submission")

@app.get("/api/user/{username}")
async def get_user(username: str):
    user = await users_collection.find_one({"username": username})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"username": user["username"], "coins": user["coins"]}

# Serve frontend build in production
FRONTEND_DIST = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.exists(FRONTEND_DIST):
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        file_path = os.path.join(FRONTEND_DIST, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
