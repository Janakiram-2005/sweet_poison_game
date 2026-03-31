# 🚀 Jimbo Jump (React + FastAPI)

Welcome to your brand-new, modern jumping game! We've utilized **React & Vite** for ultra-fast frontend rendering using HTML5 Canvas, and a secure **Python FastAPI** backend connected to your provided MongoDB.

## 🛠 Prerequisites

Make sure you have:
- [Node.js](https://nodejs.org/) installed
- [Python 3.8+](https://www.python.org/) installed

---

## 🏃‍♂️ How to Run the Game Locally

### 1. Start the Backend API (Leaderboards)

Open a terminal or command prompt inside the `backend` folder:

```bash
cd backend
python -m venv venv

# Activate the virtual environment:
# On Windows:
.\venv\Scripts\activate
# On Mac/Linux:
# source venv/bin/activate

# Install dependencies:
pip install -r requirements.txt

# Start the FastAPI server (it will connect to your MongoDB cluster!)
uvicorn main:app --reload
```

The server will be running on `http://localhost:8000`

### 2. Start the Game Engine (Frontend UI)

Open a **new** terminal window inside the `frontend` folder:

```bash
cd frontend
npm install
npm run dev
```

The game UI will be running on `http://localhost:5173` (or check your console output).

Open the link in your browser, hit **START GAME**, and use the **← and → arrows** (or A/D keys) to jump up, collect powerups, and avoid the red ghosts!

## 🎮 Game Features added:
* **Physics engine**: Custom collision detection utilizing a rendering loop.
* **Power-ups Included**:
    * ⚡ **Lightning (Yellow/Amber/Gold):** Invincibility mode. Destroys any enemies you hit.
    * 🛡️ **Shield (Indigo blue):** Gives you a protective bubble that absorbs one hit.
    * ⏳ **Slow Mo (Purple):** Slows down enemies to dodge easily.
    * ⬆️ **Double Jump (Pink):** Next jump will launch you higher.
* **Smart UI**: Game over screens pushing your data locally onto your MongoDB.
* **Procedural enemies**: Look out for tracking and horizontally moving enemies!

Happy Jumping! 🚀
