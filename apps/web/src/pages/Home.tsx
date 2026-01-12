import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function Home() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(2);
  const [isLoading, setIsLoading] = useState(false);

  const handlePlay = async () => {
    if (!name.trim()) {
      return;
    }

    setIsLoading(true);

    // Speichere Namen im localStorage
    localStorage.setItem('playerName', name.trim());
    localStorage.setItem('desiredPlayers', String(playerCount));

    // Navigiere zur Lobby
    navigate('/lobby');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      {/* Logo/Titel */}
      <div className="text-center mb-12">
        <h1 className="text-senior-2xl font-bold text-senior-text mb-4">
          Senior Rommee
        </h1>
        <p className="text-senior-lg text-senior-textLight">
          Kostenloses Online-Kartenspiel mit Voice Chat
        </p>
      </div>

      {/* Spieler-Formular */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        {/* Name */}
        <div className="mb-6">
          <label
            htmlFor="name"
            className="block text-senior-base font-semibold mb-3"
          >
            Dein Name
          </label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="z.B. Helga"
            className="w-full px-4 py-4 text-senior-lg border-2 border-gray-300 rounded-lg
                       focus:border-senior-accent focus:ring-2 focus:ring-senior-accent/20
                       outline-none transition-all"
            maxLength={20}
            autoComplete="off"
          />
        </div>

        {/* Spieleranzahl */}
        <div className="mb-8">
          <label className="block text-senior-base font-semibold mb-3">
            Anzahl Spieler
          </label>
          <div className="flex gap-3">
            {([2, 3, 4] as const).map((count) => (
              <button
                key={count}
                onClick={() => setPlayerCount(count)}
                className={`flex-1 py-4 text-senior-lg font-semibold rounded-lg
                           transition-all border-2 ${
                             playerCount === count
                               ? 'bg-senior-accent text-white border-senior-accent'
                               : 'bg-white text-senior-text border-gray-300 hover:border-senior-accent'
                           }`}
              >
                {count} Spieler
              </button>
            ))}
          </div>
          <p className="text-senior-sm text-senior-textLight mt-2">
            Freie Plätze werden mit KI-Spielern aufgefüllt
          </p>
        </div>

        {/* Spielen Button */}
        <button
          onClick={handlePlay}
          disabled={!name.trim() || isLoading}
          className="btn-primary w-full text-senior-xl disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Wird gestartet...' : 'Jetzt spielen'}
        </button>
      </div>

      {/* Info */}
      <div className="mt-8 text-center text-senior-sm text-senior-textLight max-w-md">
        <p>
          Kein Account nötig - einfach Namen eingeben und losspielen!
        </p>
        <p className="mt-2">
          Mit Voice Chat kannst du mit anderen Spielern sprechen.
        </p>
      </div>

      {/* Regeln Link */}
      <button className="mt-6 text-senior-accent underline text-senior-base hover:text-blue-700">
        Spielregeln anzeigen
      </button>
    </div>
  );
}
