import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface MatchStatus {
  status: 'searching' | 'found' | 'error';
  playersFound: number;
  desiredPlayers: number;
  gameId?: string;
  message?: string;
}

export function Lobby() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<MatchStatus>({
    status: 'searching',
    playersFound: 1,
    desiredPlayers: parseInt(localStorage.getItem('desiredPlayers') || '2') as 2 | 3 | 4,
  });
  const [timeWaiting, setTimeWaiting] = useState(0);

  const playerName = localStorage.getItem('playerName') || 'Gast';

  useEffect(() => {
    // Timer für Wartezeit
    const timer = setInterval(() => {
      setTimeWaiting((t) => t + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // WebSocket-Verbindung zum Matchmaking
    const ws = new WebSocket(
      `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws/match`
    );

    ws.onopen = () => {
      // Matchmaking-Anfrage senden
      ws.send(
        JSON.stringify({
          type: 'JOIN_QUEUE',
          playerName,
          desiredPlayers: status.desiredPlayers,
        })
      );
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'QUEUE_UPDATE') {
        setStatus((s) => ({
          ...s,
          playersFound: data.playersFound,
        }));
      }

      if (data.type === 'MATCH_FOUND') {
        setStatus({
          status: 'found',
          playersFound: data.players.length,
          desiredPlayers: status.desiredPlayers,
          gameId: data.gameId,
        });

        // Kurze Verzögerung, dann zum Spiel navigieren
        setTimeout(() => {
          navigate(`/game/${data.gameId}`);
        }, 1500);
      }

      if (data.type === 'ERROR') {
        setStatus((s) => ({
          ...s,
          status: 'error',
          message: data.message,
        }));
      }
    };

    ws.onerror = () => {
      setStatus((s) => ({
        ...s,
        status: 'error',
        message: 'Verbindung zum Server fehlgeschlagen',
      }));
    };

    return () => {
      ws.close();
    };
  }, [navigate, playerName, status.desiredPlayers]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCancel = () => {
    navigate('/');
  };

  // Starte mit KI wenn zu lange gewartet wird
  const handleStartWithAI = () => {
    // TODO: Implementiere Start mit KI
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl p-8 text-center">
        {/* Status */}
        {status.status === 'searching' && (
          <>
            <div className="mb-6">
              {/* Lade-Animation */}
              <div className="w-20 h-20 mx-auto mb-4 border-4 border-senior-accent border-t-transparent rounded-full animate-spin" />
              <h2 className="text-senior-xl font-bold mb-2">
                Suche Mitspieler...
              </h2>
              <p className="text-senior-base text-senior-textLight">
                Wartezeit: {formatTime(timeWaiting)}
              </p>
            </div>

            {/* Spieler-Status */}
            <div className="bg-gray-100 rounded-xl p-6 mb-6">
              <div className="flex justify-center gap-4 mb-4">
                {Array.from({ length: status.desiredPlayers }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-16 h-16 rounded-full flex items-center justify-center text-senior-lg font-bold
                               ${
                                 i < status.playersFound
                                   ? 'bg-senior-success text-white'
                                   : 'bg-gray-300 text-gray-500'
                               }`}
                  >
                    {i < status.playersFound ? (i === 0 ? playerName[0] : '?') : '?'}
                  </div>
                ))}
              </div>
              <p className="text-senior-base">
                {status.playersFound} von {status.desiredPlayers} Spielern gefunden
              </p>
            </div>

            {/* Hinweis */}
            {timeWaiting >= 30 && (
              <div className="info-warning mb-6">
                <p className="font-semibold mb-2">Lange Wartezeit</p>
                <p>
                  Du kannst auch mit KI-Spielern starten, wenn du nicht länger warten möchtest.
                </p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex flex-col gap-3">
              {timeWaiting >= 30 && (
                <button onClick={handleStartWithAI} className="btn-primary">
                  Mit KI-Spielern starten
                </button>
              )}
              <button onClick={handleCancel} className="btn-secondary">
                Abbrechen
              </button>
            </div>
          </>
        )}

        {status.status === 'found' && (
          <>
            <div className="mb-6">
              <div className="w-20 h-20 mx-auto mb-4 bg-senior-success rounded-full flex items-center justify-center">
                <svg
                  className="w-10 h-10 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h2 className="text-senior-xl font-bold text-senior-success mb-2">
                Spiel gefunden!
              </h2>
              <p className="text-senior-base text-senior-textLight">
                Starte Spiel...
              </p>
            </div>
          </>
        )}

        {status.status === 'error' && (
          <>
            <div className="mb-6">
              <div className="w-20 h-20 mx-auto mb-4 bg-senior-error rounded-full flex items-center justify-center">
                <svg
                  className="w-10 h-10 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <h2 className="text-senior-xl font-bold text-senior-error mb-2">
                Fehler
              </h2>
              <p className="text-senior-base text-senior-textLight">
                {status.message || 'Ein Fehler ist aufgetreten'}
              </p>
            </div>
            <button onClick={handleCancel} className="btn-primary">
              Zurück
            </button>
          </>
        )}
      </div>
    </div>
  );
}
