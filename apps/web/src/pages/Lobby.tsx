import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getWsUrl } from '@/lib/config';

interface MatchStatus {
  status: 'searching' | 'found' | 'error';
  playersFound: number;
  desiredPlayers: number;
  gameId?: string;
  message?: string;
}

// Animated Card Stack Component
function CardStack() {
  return (
    <div className="relative w-24 h-32 sm:w-32 sm:h-40">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="absolute inset-0 rounded-xl"
          style={{
            background: `repeating-linear-gradient(45deg, #1e3a5f 0px, #1e3a5f 2px, #1a4a6f 2px, #1a4a6f 4px)`,
            border: '3px solid #f5efe3',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            transformOrigin: 'center bottom',
          }}
          animate={{
            rotate: [i * 5 - 5, i * 5, i * 5 - 5],
            y: [0, -5, 0],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            delay: i * 0.2,
            ease: 'easeInOut',
          }}
        />
      ))}
      {/* Top card with shimmer */}
      <motion.div
        className="absolute inset-0 rounded-xl overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #1e3a5f 0%, #2d5a8f 100%)',
          border: '3px solid #f5efe3',
        }}
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="absolute inset-0 animate-shimmer" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-3xl sm:text-4xl text-white/30">♠</span>
        </div>
      </motion.div>
    </div>
  );
}

// Player Slot Component
function PlayerSlot({
  filled,
  name,
  isYou,
  index,
}: {
  filled: boolean;
  name?: string;
  isYou?: boolean;
  index: number;
}) {
  return (
    <motion.div
      className="flex flex-col items-center gap-2"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.15, duration: 0.4 }}
    >
      <motion.div
        className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center text-xl sm:text-2xl font-bold transition-all duration-500 ${
          filled
            ? 'text-white'
            : 'text-[#8b5a2b]'
        }`}
        style={{
          background: filled
            ? 'linear-gradient(135deg, #2d7a46 0%, #1a5c2e 100%)'
            : 'linear-gradient(135deg, #ebe3d5 0%, #d4c9b8 100%)',
          border: filled ? '3px solid #0d3d1a' : '3px dashed #8b5a2b',
          boxShadow: filled
            ? '0 4px 16px rgba(26, 92, 46, 0.4), inset 0 2px 4px rgba(255,255,255,0.1)'
            : 'inset 0 2px 8px rgba(0,0,0,0.05)',
        }}
        animate={!filled ? { scale: [1, 1.05, 1] } : {}}
        transition={{ duration: 2, repeat: Infinity }}
      >
        {filled ? (
          name?.[0]?.toUpperCase() || '?'
        ) : (
          <motion.span
            animate={{ opacity: [0.4, 0.8, 0.4] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            ?
          </motion.span>
        )}
      </motion.div>
      <span className={`text-sm sm:text-base font-medium ${filled ? 'text-[#1a5c2e]' : 'text-[#8b5a2b]'}`}>
        {filled ? (isYou ? 'Du' : name || 'Spieler') : 'Wartend...'}
      </span>
    </motion.div>
  );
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
    const timer = setInterval(() => {
      setTimeWaiting((t) => t + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const ws = new WebSocket(getWsUrl('/ws/match'));

    ws.onopen = () => {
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
        setStatus((s) => ({ ...s, playersFound: data.playersFound }));
      }

      if (data.type === 'MATCH_FOUND') {
        setStatus({
          status: 'found',
          playersFound: data.players.length,
          desiredPlayers: status.desiredPlayers,
          gameId: data.gameId,
        });
        setTimeout(() => navigate(`/game/${data.gameId}`), 1500);
      }

      if (data.type === 'ERROR') {
        setStatus((s) => ({ ...s, status: 'error', message: data.message }));
      }
    };

    ws.onerror = () => {
      setStatus((s) => ({
        ...s,
        status: 'error',
        message: 'Verbindung zum Server fehlgeschlagen',
      }));
    };

    return () => ws.close();
  }, [navigate, playerName, status.desiredPlayers]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#f8f4eb] via-[#f5efe3] to-[#ebe3d5]" />
      <div className="absolute top-0 left-0 right-0 h-3 bg-wood" />
      <div className="absolute bottom-0 left-0 right-0 h-3 bg-wood" />

      {/* Ambient Light */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gradient-radial from-[rgba(212,165,74,0.12)] to-transparent rounded-full blur-3xl" />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 py-8">
        <AnimatePresence mode="wait">
          {status.status === 'searching' && (
            <motion.div
              key="searching"
              className="w-full max-w-lg text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {/* Card Animation */}
              <div className="flex justify-center mb-8">
                <CardStack />
              </div>

              {/* Title */}
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3d2314] mb-2">
                Suche Mitspieler...
              </h1>
              <p className="text-lg text-[#5d3a1a] mb-8">
                Wartezeit: <span className="font-mono font-semibold">{formatTime(timeWaiting)}</span>
              </p>

              {/* Player Slots */}
              <div
                className="rounded-2xl p-6 sm:p-8 mb-6"
                style={{
                  background: 'linear-gradient(145deg, #fdfbf7 0%, #f5efe3 100%)',
                  border: '2px solid #d4c9b8',
                  boxShadow: '0 8px 32px rgba(61, 35, 20, 0.12)',
                }}
              >
                <div className="flex justify-center gap-4 sm:gap-6 mb-6">
                  {Array.from({ length: status.desiredPlayers }).map((_, i) => (
                    <PlayerSlot
                      key={i}
                      filled={i < status.playersFound}
                      name={i === 0 ? playerName : undefined}
                      isYou={i === 0}
                      index={i}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-center gap-2 text-[#5d3a1a]">
                  <motion.div
                    className="w-2 h-2 rounded-full bg-[#d4a54a]"
                    animate={{ scale: [1, 1.3, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                  />
                  <span className="text-lg font-medium">
                    {status.playersFound} von {status.desiredPlayers} Spielern am Tisch
                  </span>
                </div>
              </div>

              {/* AI Start Option */}
              <AnimatePresence>
                {timeWaiting >= 30 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-6"
                  >
                    <div
                      className="rounded-xl p-4 mb-4"
                      style={{
                        background: 'linear-gradient(135deg, #fff3cd, #ffeeba)',
                        border: '2px solid #bc6c25',
                      }}
                    >
                      <p className="text-[#856404] font-medium">
                        ⏰ Lange Wartezeit? Du kannst auch mit unseren freundlichen KI-Spielern starten!
                      </p>
                    </div>
                    <button
                      onClick={() => navigate('/')}
                      className="btn-gold w-full"
                    >
                      🤖 Mit KI-Spielern starten
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Cancel Button */}
              <button onClick={() => navigate('/')} className="btn-secondary w-full">
                Abbrechen
              </button>
            </motion.div>
          )}

          {status.status === 'found' && (
            <motion.div
              key="found"
              className="text-center"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <motion.div
                className="w-24 h-24 sm:w-28 sm:h-28 mx-auto mb-6 rounded-full flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, #2d7a46 0%, #1a5c2e 100%)',
                  border: '4px solid #0d3d1a',
                  boxShadow: '0 0 40px rgba(45, 122, 70, 0.4)',
                }}
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 0.6, repeat: Infinity }}
              >
                <svg className="w-12 h-12 sm:w-14 sm:h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </motion.div>

              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1a5c2e] mb-3">
                Spieler gefunden!
              </h1>
              <p className="text-xl text-[#5d3a1a]">
                Der Tisch wird vorbereitet...
              </p>

              {/* Loading dots */}
              <div className="flex justify-center gap-2 mt-6">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="w-3 h-3 rounded-full bg-[#d4a54a]"
                    animate={{ y: [0, -10, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {status.status === 'error' && (
            <motion.div
              key="error"
              className="text-center max-w-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div
                className="w-24 h-24 mx-auto mb-6 rounded-full flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, #c53030 0%, #9b2226 100%)',
                  border: '4px solid #7f1d1d',
                  boxShadow: '0 4px 20px rgba(155, 34, 38, 0.3)',
                }}
              >
                <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#9b2226] mb-3">
                Verbindungsfehler
              </h1>
              <p className="text-lg text-[#5d3a1a] mb-6">
                {status.message || 'Ein Fehler ist aufgetreten'}
              </p>

              <button onClick={() => navigate('/')} className="btn-primary w-full">
                Zurück zur Startseite
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
