import React, { useEffect, useState, useRef } from "react";
import ReactDOM from "react-dom";

interface Leader {
  id: string;
  name: string;
  score: number;
  rank?: number;
}

const globalStyles = document.createElement("style");
globalStyles.innerHTML = `
  .container {
    display: flex;
    gap: 2rem;
    padding: 1rem;
    max-width: 1200px;
    margin: 0 auto;
  }
  .leaderboard-column {
    flex: 1;
    min-width: 0;
  }
  .form-column {
    flex: 0 0 350px;
  }
  .top10table {
    font-family: Helvetica, Arial, Sans-Serif;
    width: 100%;
    border-spacing: 1;
    margin: 1rem 0;
    border: 1px solid #ccc;
  }
  .top10table td {
    padding: 0.5rem;
  }
  .top10table thead tr {
    background: #ffed86;
    color: #8c6c08;
    font-weight: bold;
    font-size: 14px;
  }
  .top10table tbody tr:nth-child(even) {
    background: #DEDEDE;
  }
  .top10table tbody tr:nth-child(odd) {
    background: #F1F1F1;
  }
  .controls {
    margin: 1rem 0;
    padding: 1rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: #f9f9f9;
    position: sticky;
    top: 1rem;
  }
  .form-group {
    margin-bottom: 0.75rem;
  }
  .form-group label {
    display: block;
    margin-bottom: 0.25rem;
    font-weight: bold;
    font-size: 12px;
  }
  .form-group input {
    width: 100%;
    padding: 0.5rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 14px;
    box-sizing: border-box;
  }
  .button-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 1rem;
  }
  .button-group button {
    width: 100%;
  }
  button {
    padding: 0.5rem 1rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
    font-size: 14px;
    transition: background 0.2s;
  }
  button:hover {
    background: #f0f0f0;
  }
  button.primary {
    background: #4CAF50;
    color: white;
    border-color: #4CAF50;
  }
  button.primary:hover {
    background: #45a049;
  }
  button.danger {
    background: #f44336;
    color: white;
    border-color: #f44336;
  }
  button.danger:hover {
    background: #da190b;
  }
  button.warning {
    background: #ff9800;
    color: white;
    border-color: #ff9800;
  }
  button.warning:hover {
    background: #e68900;
  }
  button.small {
    padding: 0.25rem 0.5rem;
    font-size: 12px;
  }
  .delete-btn {
    margin-left: 0.5rem;
  }
  .error-message {
    background: #ffebee;
    color: #c62828;
    padding: 0.75rem;
    border-radius: 4px;
    margin-bottom: 1rem;
    font-size: 14px;
    border: 1px solid #ef5350;
  }
  .success-message {
    background: #e8f5e9;
    color: #2e7d32;
    padding: 0.75rem;
    border-radius: 4px;
    margin-bottom: 1rem;
    font-size: 14px;
    border: 1px solid #4caf50;
  }
  @media (max-width: 768px) {
    .container {
      flex-direction: column;
    }
    .form-column {
      flex: 1;
    }
    .controls {
      position: static;
    }
  }
`;
document.head.appendChild(globalStyles);

function updateRank(rank: number, current: Leader, index: number, arr: Leader[]): number {
  if (index === 0) {
    current.rank = 1;
    return 1
  }
  const prev = arr[index - 1]
  if (current.score !== prev.score) {
    rank = index + 1
  }  
  current.rank = rank
  return rank
}


interface LeaderRowProps {
  l: Leader;
  prevRank?: number;
  onDelete?: (id: string) => void;
}

const LeaderRow: React.FC<LeaderRowProps> = ({l, prevRank, onDelete}) => {
  const rankChange = prevRank !== undefined && prevRank !== l.rank;
  const rankUp = rankChange && (prevRank === undefined || prevRank > l.rank!);
  const rankDown = rankChange && prevRank < l.rank!;
  
  return <tr>
    <td>
      {l.rank}
      {rankUp && <span style={{ color: 'green' }}> ▲</span>}
      {rankDown && <span style={{ color: 'red' }}> ▼</span>}
    </td>
    <td>{l.name}</td>
    <td>{l.score}</td>
    {onDelete && (
      <td>
        <button 
          className="danger small delete-btn"
          onClick={() => onDelete(l.id)}
          title="Delete leader"
        >
          ×
        </button>
      </td>
    )}
  </tr>
}


const App: React.FC = () => {

  const [leaders, setLeaders] = useState<Leader[]>([])
  const prevRanksRef = useRef<Map<string, number>>(new Map())
  const eventSourceRef = useRef<EventSource | null>(null)
  
  // Form state
  const [formId, setFormId] = useState('')
  const [formName, setFormName] = useState('')
  const [formScore, setFormScore] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    // Connect to FastAPI SSE endpoint
    const eventSource = new EventSource('http://localhost:8000/subscribe')
    eventSourceRef.current = eventSource

    eventSource.onopen = () => {
      console.log('SSE connection opened')
    }

    eventSource.addEventListener('start', (event) => {
      console.log('Received start event:', event.data)
      try {
        const data = JSON.parse(event.data) as Leader[]
        const arr = [...data]
        arr.reduce(updateRank, 1)
        // Initialize previous ranks
        prevRanksRef.current.clear();
        arr.forEach(l => {
          prevRanksRef.current.set(l.id, l.rank || 0);
        });
        setLeaders(arr)
      } catch (err) {
        console.error('Error parsing start event:', err)
      }
    })

    eventSource.addEventListener('update', (event) => {
      console.log('Received update event:', event.data)
      try {
        const update = JSON.parse(event.data) as Leader
        setLeaders(current => {
          if (current.length === 0) {
            return current;
          }
          const minScore = current[current.length -1]?.score ?? 0
          if (update.score > minScore || current.length < 10) {
            // Store previous ranks before updating
            current.forEach(l => {
              prevRanksRef.current.set(l.id, l.rank || 0);
            });
            
            const arr = [...current]
              .filter(l => l.id !== update.id)
              .concat([update])
              .sort((a,b) => b.score - a.score)
              .slice(0, 10)
              .map(l => Object.assign({}, l))
            arr.reduce(updateRank, 1)
            return arr          
          } else {
            return current
          }
        })
      } catch (err) {
        console.error('Error parsing update event:', err)
      }
    })

    eventSource.addEventListener('leaderboard', (event) => {
      console.log('Received leaderboard event:', event.data)
      try {
        const data = JSON.parse(event.data) as Leader[]
        const arr = [...data]
        arr.reduce(updateRank, 1)
        // Store previous ranks before updating
        setLeaders(current => {
          current.forEach(l => {
            prevRanksRef.current.set(l.id, l.rank || 0);
          });
          return arr
        })
      } catch (err) {
        console.error('Error parsing leaderboard event:', err)
      }
    })

    eventSource.onerror = (error) => {
      console.error('SSE error:', {
        error,
        readyState: eventSource.readyState,
        url: eventSource.url
      })
      
      // EventSource.CONNECTING = 0, EventSource.OPEN = 1, EventSource.CLOSED = 2
      if (eventSource.readyState === EventSource.CLOSED) {
        console.error('SSE connection closed. Check if the server is running and CORS is configured.')
      } else if (eventSource.readyState === EventSource.CONNECTING) {
        console.warn('SSE connection is connecting...')
      }
    }

    return () => {
      console.log('Closing SSE connection')
      eventSource.close()
    }
  }, [])

  const handleUpdateLeader = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)
    
    if (!formId || !formName || !formScore) {
      setErrorMessage('Please fill in all fields')
      return
    }
    
    const score = parseInt(formScore, 10)
    if (isNaN(score) || score < 0) {
      setErrorMessage('Score must be a valid non-negative number')
      return
    }
    
    setIsLoading(true)
    try {
      const response = await fetch(`http://localhost:8000/update/${formId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formName,
          score: score,
        }),
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`HTTP error! status: ${response.status}, ${errorText}`)
      }
      
      const result = await response.json()
      console.log('Update result:', result)
      
      // Clear form
      setFormId('')
      setFormName('')
      setFormScore('')
      setSuccessMessage('Leader saved successfully!')
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (error) {
      console.error('Error updating leader:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Failed to update leader. Check console for details.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteLeader = async (id: string) => {
    const leader = leaders.find(l => l.id === id)
    const leaderName = leader ? leader.name : id
    
    setErrorMessage(null)
    setSuccessMessage(null)
    
    setIsLoading(true)
    try {
      const response = await fetch(`http://localhost:8000/leader/${id}`, {
        method: 'DELETE',
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`HTTP error! status: ${response.status}, ${errorText}`)
      }
      
      const result = await response.json()
      console.log('Delete result:', result)
      setSuccessMessage(`Leader "${leaderName}" deleted successfully!`)
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (error) {
      console.error('Error deleting leader:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Failed to delete leader. Check console for details.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleReset = async () => {
    setErrorMessage(null)
    setSuccessMessage(null)
    
    setIsLoading(true)
    try {
      const response = await fetch('http://localhost:8000/reset', {
        method: 'POST',
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`HTTP error! status: ${response.status}, ${errorText}`)
      }
      
      const result = await response.json()
      console.log('Reset result:', result)
      setSuccessMessage('Leaderboard reset successfully!')
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (error) {
      console.error('Error resetting leaderboard:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Failed to reset leaderboard. Check console for details.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRefresh = async () => {
    setErrorMessage(null)
    setSuccessMessage(null)
    setIsLoading(true)
    try {
      const response = await fetch('http://localhost:8000/leaderboard')
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`HTTP error! status: ${response.status}, ${errorText}`)
      }
      
      const data = await response.json()
      const arr = [...data.leaders]
      arr.reduce(updateRank, 1)
      prevRanksRef.current.clear()
      arr.forEach(l => {
        prevRanksRef.current.set(l.id, l.rank || 0)
      })
      setLeaders(arr)
      setSuccessMessage('Leaderboard refreshed!')
      setTimeout(() => setSuccessMessage(null), 2000)
    } catch (error) {
      console.error('Error refreshing leaderboard:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Failed to refresh leaderboard. Check console for details.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="container">
      <div className="leaderboard-column">
        <table className="top10table">
          <thead>
            <tr>
              <td width="60">Rank</td>
              <td width="200">Name</td>
              <td width="60">Score</td>
              <td width="40">Actions</td>
            </tr>
          </thead>
          <tbody>
            {leaders.map((l) => (
              <LeaderRow 
                key={l.id} 
                l={l}
                prevRank={prevRanksRef.current.get(l.id)}
                onDelete={handleDeleteLeader}
              />
            ))}
            {leaders.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', padding: '1rem' }}>
                  No leaders yet. Add one using the form!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="form-column">
        <div className="controls">
          <h3 style={{ marginTop: 0 }}>Add/Update Leader</h3>
          {errorMessage && (
            <div className="error-message">
              {errorMessage}
            </div>
          )}
          {successMessage && (
            <div className="success-message">
              {successMessage}
            </div>
          )}
          <form onSubmit={handleUpdateLeader}>
            <div className="form-group">
              <label>ID:</label>
              <input
                type="text"
                value={formId}
                onChange={(e) => setFormId(e.target.value)}
                placeholder="e.g., abc123"
                disabled={isLoading}
              />
            </div>
            <div className="form-group">
              <label>Name:</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Leader name"
                disabled={isLoading}
              />
            </div>
            <div className="form-group">
              <label>Score:</label>
              <input
                type="number"
                value={formScore}
                onChange={(e) => setFormScore(e.target.value)}
                placeholder="0"
                min="0"
                disabled={isLoading}
              />
            </div>
            <div className="button-group">
              <button type="submit" className="primary" disabled={isLoading}>
                {isLoading ? 'Saving...' : 'Save Leader'}
              </button>
              <button type="button" onClick={handleRefresh} disabled={isLoading}>
                Refresh
              </button>
              <button type="button" className="warning" onClick={handleReset} disabled={isLoading}>
                Reset Leaderboard
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

ReactDOM.render(<App />, document.getElementById("root"));

