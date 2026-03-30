# FastAPI Realtime Leaderboard Challenge

## 🚀 Getting Started

### Prerequisites

Install `uv` if you haven't already:
```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

### Setup

**1. Install Frontend Dependencies**
```bash
cd frontend
npm install
```

**2. Install Backend Dependencies**
```bash
cd ../api
uv sync
```

### Running the Application

**Terminal 1 - Start Frontend:**
```bash
cd frontend
npm run dev
```
Frontend will be available at `http://localhost:5500`

**Terminal 2 - Start Backend:**
```bash
cd api
uv run uvicorn main:app --reload --port 8000
```
Backend API docs will be available at `http://localhost:8000/docs`

### Testing

Visit `http://localhost:5500` to see the leaderboard interface.


---

## 📝 Challenge Summary

Build a FastAPI backend that maintains a top-10 leaderboard with real-time updates via Server-Sent Events (SSE).

### Required Endpoints

**1. GET /leaderboard**

**Returns:** `LeaderboardResponse`
- Contains `leaders: List[Leader]`
- Returns top 10 leaders ranked by score (highest first)
- Handles ties: competitors with the same score share the same rank
- Next unique score resumes natural ranking (e.g., scores `10, 7, 7, 6` → ranks `1, 2, 2, 4`)

**Leader structure:**
- `rank: int` - Current rank (1-based)
- `id: str` - Unique identifier
- `name: str` - Competitor name
- `score: int` - Current score

---

**2. POST /update/{id}**

**Path Parameters:**
- `id: str` - Unique identifier (in URL path)

**Request Body:** `LeaderUpdate`
- `name: str` - Competitor name
- `score: int` - New score

**Returns:** Response indicating update status and the updated `Leader` (if in top 10)

**Behavior:**
- Updates or inserts a competitor's score
- Recalculates rankings after each update
- Broadcasts changes to all connected SSE clients via events

---

**3. DELETE /leader/{id}**

**Path Parameters:**
- `id: str` - Unique identifier (in URL path)

**Returns:** `DeleteResponse`
- `status: str` - "deleted" if successful, "not_found" if leader doesn't exist
- `id: str` - The leader ID that was deleted or not found

**Behavior:**
- Removes a competitor from the leaderboard
- Recalculates rankings after deletion
- Broadcasts updated leaderboard to all connected SSE clients

---

**4. GET /subscribe**

This endpoint is largely / already implemented for you. It may require some tweaks depending on your approach.

**Returns:** SSE stream (`StreamingResponse`)

**Events:**

- **`start`** - Initial leaderboard
  - Data: `List[Leader]` (top 10 leaders)
  - Sent immediately when client connects

- **`update`** - Single competitor update
  - Data: `Leader` (single updated competitor)
  - Sent when a competitor's score changes and they're in the top 10

- **`leaderboard`** - Full leaderboard update
  - Data: `List[Leader]` (complete top 10 leaderboard)
  - Sent after any score update that affects rankings


### Project Structure

- `api/main.py` - Your implementation (start here)
