import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

// Floating Card Component
function FloatingCard({ suit, delay = 0, className = '' }: { suit: string; delay?: number; className?: string }) {
  return (
    <motion.div
      className={`absolute text-4xl sm:text-5xl opacity-10 pointer-events-none ${className}`}
      initial={{ y: 0 }}
      animate={{ y: [-10, 10, -10] }}
      transition={{ duration: 4, repeat: Infinity, delay, ease: 'easeInOut' }}
    >
      {suit}
    </motion.div>
  );
}

export function Home() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(2);
  const [isLoading, setIsLoading] = useState(false);

  const handlePlay = async () => {
    if (!name.trim()) return;

    setIsLoading(true);
    localStorage.setItem('playerName', name.trim());
    localStorage.setItem('desiredPlayers', String(playerCount));
    navigate('/lobby');
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Warm Background with Wood Border Effect */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#f8f4eb] via-[#f5efe3] to-[#ebe3d5]" />

      {/* Decorative Top Border - Wood Style */}
      <div className="absolute top-0 left-0 right-0 h-3 bg-wood" />

      {/* Ambient Light Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-radial from-[rgba(212,165,74,0.15)] to-transparent rounded-full blur-3xl" />

      {/* Floating Decorative Cards */}
      <FloatingCard suit="♠" delay={0} className="top-[15%] left-[8%] text-[#3d2314]" />
      <FloatingCard suit="♥" delay={1} className="top-[25%] right-[10%] text-[#b22234]" />
      <FloatingCard suit="♣" delay={2} className="bottom-[30%] left-[12%] text-[#3d2314]" />
      <FloatingCard suit="♦" delay={1.5} className="bottom-[20%] right-[8%] text-[#b22234]" />

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-start px-4 py-6 sm:justify-center sm:px-6 sm:py-12">

        {/* Logo & Title Section */}
        <motion.div
          className="text-center mb-4 sm:mb-10 mt-4 sm:mt-0"
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          {/* Logo - Generated with fal.ai */}
          <div className="relative inline-block mb-3 sm:mb-6">
            <motion.div
              className="w-24 h-24 sm:w-36 sm:h-36 md:w-48 md:h-48 mx-auto rounded-xl sm:rounded-2xl overflow-hidden"
              style={{
                border: '4px solid #d4a54a',
                boxShadow: '0 8px 32px rgba(61, 35, 20, 0.3), 0 0 0 2px #3d2314',
              }}
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.3 }}
            >
              <img
                src="/assets/generated/logo-v1.png"
                alt="Rommee Club Logo"
                className="w-full h-full object-cover"
              />
            </motion.div>

            {/* Decorative Corner Accents */}
            <div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-[#d4a54a]" />
            <div className="absolute -top-2 -right-2 w-4 h-4 border-t-2 border-r-2 border-[#d4a54a]" />
            <div className="absolute -bottom-2 -left-2 w-4 h-4 border-b-2 border-l-2 border-[#d4a54a]" />
            <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2 border-[#d4a54a]" />
          </div>

          {/* Title */}
          <h1 className="font-display text-2xl sm:text-4xl md:text-5xl font-bold text-[#3d2314] mb-1 sm:mb-3">
            Rommee Club
          </h1>
          <p className="text-base sm:text-xl text-[#5d3a1a] font-medium">
            Kostenloses Kartenspiel mit Sprachchat
          </p>
          <p className="text-sm sm:text-lg text-[#8b5a2b] mt-1 hidden sm:block">
            Für gemütliche Spieleabende mit Freunden
          </p>
        </motion.div>

        {/* Main Card - Form */}
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
        >
          <div
            className="relative rounded-2xl p-5 sm:p-8"
            style={{
              background: 'linear-gradient(145deg, #fdfbf7 0%, #f5efe3 100%)',
              border: '2px solid #d4c9b8',
              boxShadow: '0 12px 40px rgba(61, 35, 20, 0.15), 0 4px 12px rgba(61, 35, 20, 0.1)',
            }}
          >
            {/* Decorative Header */}
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-6 py-1 rounded-full"
                 style={{ background: 'linear-gradient(90deg, #d4a54a, #b8860b)', boxShadow: '0 2px 8px rgba(184, 134, 11, 0.3)' }}>
              <span className="text-white text-sm font-semibold tracking-wide">Willkommen</span>
            </div>

            {/* Name Input */}
            <div className="mb-6 mt-2">
              <label htmlFor="name" className="block text-lg font-semibold text-[#3d2314] mb-3">
                Dein Spielername
              </label>
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && name.trim() && handlePlay()}
                placeholder="z.B. Helga oder Werner"
                className="input-field text-lg"
                maxLength={20}
                autoComplete="off"
              />
            </div>

            {/* Player Count Selection */}
            <div className="mb-8">
              <label className="block text-lg font-semibold text-[#3d2314] mb-3">
                Anzahl Mitspieler
              </label>
              <div className="flex gap-3">
                {([2, 3, 4] as const).map((count) => (
                  <motion.button
                    key={count}
                    onClick={() => setPlayerCount(count)}
                    className={`flex-1 py-4 text-lg font-semibold rounded-xl transition-all duration-300 ${
                      playerCount === count
                        ? 'text-white'
                        : 'text-[#3d2314] hover:border-[#d4a54a]'
                    }`}
                    style={{
                      background: playerCount === count
                        ? 'linear-gradient(180deg, #2d7a46 0%, #1a5c2e 100%)'
                        : 'linear-gradient(180deg, #fdfbf7 0%, #f5efe3 100%)',
                      border: playerCount === count
                        ? '2px solid #0d3d1a'
                        : '2px solid #d4c9b8',
                      boxShadow: playerCount === count
                        ? '0 4px 12px rgba(26, 92, 46, 0.3)'
                        : '0 2px 8px rgba(61, 35, 20, 0.1)',
                    }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {count}
                  </motion.button>
                ))}
              </div>
              <p className="text-[#8b5a2b] text-base mt-3 text-center">
                Freie Plätze werden mit freundlichen KI-Spielern besetzt
              </p>
            </div>

            {/* Play Button */}
            <motion.button
              onClick={handlePlay}
              disabled={!name.trim() || isLoading}
              className="w-full py-5 text-xl font-bold text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: name.trim()
                  ? 'linear-gradient(180deg, #d4a54a 0%, #b8860b 100%)'
                  : 'linear-gradient(180deg, #a0a0a0 0%, #808080 100%)',
                border: '2px solid ' + (name.trim() ? '#8b6914' : '#606060'),
                boxShadow: name.trim()
                  ? '0 6px 20px rgba(184, 134, 11, 0.4)'
                  : 'none',
                textShadow: '0 1px 2px rgba(0,0,0,0.2)',
              }}
              whileHover={name.trim() ? { scale: 1.02, boxShadow: '0 8px 30px rgba(184, 134, 11, 0.5)' } : {}}
              whileTap={name.trim() ? { scale: 0.98 } : {}}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-3">
                  <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Tisch wird vorbereitet...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <span>🎴</span>
                  Jetzt spielen
                </span>
              )}
            </motion.button>
          </div>
        </motion.div>

        {/* Info Section - Hidden on Mobile */}
        <motion.div
          className="mt-4 sm:mt-8 text-center max-w-md px-4 hidden sm:block"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <div className="flex justify-center gap-6 mb-4">
            <div className="text-center">
              <div className="text-2xl mb-1">🎤</div>
              <p className="text-sm text-[#5d3a1a]">Sprachchat</p>
            </div>
            <div className="text-center">
              <div className="text-2xl mb-1">🤖</div>
              <p className="text-sm text-[#5d3a1a]">Nette KI-Spieler</p>
            </div>
            <div className="text-center">
              <div className="text-2xl mb-1">💰</div>
              <p className="text-sm text-[#5d3a1a]">Kostenlos</p>
            </div>
          </div>

          <p className="text-[#8b5a2b] text-base">
            Kein Konto nötig — einfach Namen eingeben und losspielen!
          </p>
        </motion.div>

        {/* Mobile Info */}
        <p className="mt-3 text-center text-sm text-[#8b5a2b] sm:hidden">
          Kein Konto nötig!
        </p>

        {/* Rules Link */}
        <motion.button
          className="mt-3 sm:mt-6 text-[#1a5c2e] font-semibold text-base sm:text-lg hover:text-[#2d7a46] transition-colors underline underline-offset-4 decoration-2 decoration-[#d4a54a]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          whileHover={{ scale: 1.05 }}
        >
          Spielregeln
        </motion.button>
      </div>

      {/* Bottom Decorative Border */}
      <div className="absolute bottom-0 left-0 right-0 h-3 bg-wood" />
    </div>
  );
}
