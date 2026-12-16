import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Workout = { title: string; focus: string; minutes: number; difficulty: string; reason: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const userEmail = 'mona@example.com';
    getJson<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${encodeURIComponent(userEmail)}`)
      .then((data) => setSuggestions(data.suggestions))
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <section className="card h-100">
        <div className="card-body">
          <h2 className="h4">Workout suggestions</h2>
          <p role="alert">Unable to load workout suggestions: {error}</p>
        </div>
      </section>
    );
  }

  if (suggestions === null) {
    return (
      <section className="card h-100">
        <div className="card-body">
          <h2 className="h4">Workout suggestions</h2>
          <p role="status">Loading workout suggestions...</p>
        </div>
      </section>
    );
  }

  if (suggestions.length === 0) {
    return (
      <section className="card h-100">
        <div className="card-body">
          <h2 className="h4">Workout suggestions</h2>
          <p>No workout suggestions available.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <ul className="list-unstyled">
          {suggestions.map((workout, index) => (
            <li key={index} className="mb-3">
              <strong>{workout.title}</strong>
              <p className="mb-1 small text-muted">{workout.focus} • {workout.minutes} min • {workout.difficulty}</p>
              <p className="mb-0 small">{workout.reason}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
