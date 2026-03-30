"""
FastAPI Realtime Leaderboard Challenge

Implement the following endpoints:
1. GET /leaderboard - Returns top 10 leaders with ranks
2. POST /update/{id} - Updates a competitor's score and broadcasts to SSE clients
3. GET /subscribe - SSE stream for real-time leaderboard updates

See README.md for detailed requirements.
"""
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, AsyncIterator
import asyncio
import json





app = FastAPI()


class LeaderUpdate(BaseModel):
    name: str
    score: int


class Leader(BaseModel):
    rank: int
    id: str
    name: str
    score: int


class LeaderboardResponse(BaseModel):
    leaders: List[Leader]


class ResetResponse(BaseModel):
    status: str
    count: int


# Initial global leaders static array
leaders: List[Leader] = [
    Leader(rank=1, id="0", name="Alice", score=100),
    Leader(rank=2, id="1", name="Bob", score=90),
    Leader(rank=3, id="2", name="Charlie", score=80),
    Leader(rank=4, id="3", name="Diana", score=70),
    Leader(rank=5, id="4", name="Eve", score=60),
]
# SSE connection management
sse_connections: List[asyncio.Queue[str]] = []


async def broadcast_event(event_type: str, data: List[Leader]) -> None:
    """Broadcast event to all SSE connections."""
    leader_dicts = [leader.model_dump() for leader in data]
    message = f"event: {event_type}\ndata: {json.dumps(leader_dicts)}\n\n"
    
    # Send to all connected clients
    disconnected = []
    for queue in sse_connections:
        try:
            await queue.put(message)
        except Exception:
            disconnected.append(queue)
    
    # Remove disconnected clients
    for queue in disconnected:
        if queue in sse_connections:
            sse_connections.remove(queue)


@app.get("/subscribe")
async def subscribe() -> StreamingResponse:
    """SSE endpoint for real-time leaderboard updates."""
    async def event_generator() -> AsyncIterator[str]:
        queue: asyncio.Queue[str] = asyncio.Queue()
        sse_connections.append(queue)
        
        try:
            # Send initial START event with top 10 leaders
            top_10 = leaders[:10]
            leader_dicts = [leader.model_dump() for leader in top_10]
            yield f"event: start\ndata: {json.dumps(leader_dicts)}\n\n"
            
            # Keep connection alive and send updates
            while True:
                message = await queue.get()
                yield message
        except asyncio.CancelledError:
            pass
        finally:
            if queue in sse_connections:
                sse_connections.remove(queue)
    
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        }
    )


@app.post("/reset", response_model=ResetResponse)
async def reset_leaderboard() -> ResetResponse:
    """Reset leaderboard to initial sample data."""
    global leaders
    leaders = [
        Leader(rank=1, id="0", name="Alice", score=100),
        Leader(rank=2, id="1", name="Bob", score=90),
        Leader(rank=3, id="2", name="Charlie", score=80),
        Leader(rank=4, id="3", name="Diana", score=70),
        Leader(rank=5, id="4", name="Eve", score=60),
    ]
    
    top_10 = leaders[:10]
    await broadcast_event('leaderboard', top_10)
    return ResetResponse(status="reset", count=len(leaders))


#implement remaining endpoints, middleware and functions here