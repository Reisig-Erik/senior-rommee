import { memo } from 'react';
import { motion } from 'framer-motion';
import { useVoiceChat } from '@/hooks/useVoiceChat';
import { MicrophoneIcon, MicrophoneOffIcon, PhoneOffIcon } from './VoiceChatIcons';

interface VoiceChatProps {
  gameId: string;
  playerId: string;
}

export const VoiceChat = memo(function VoiceChat({ gameId, playerId }: VoiceChatProps) {
  const {
    state,
    isMuted,
    remoteStreams,
    error,
    connect,
    disconnect,
    toggleMute,
  } = useVoiceChat({ gameId, playerId });

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      {/* Main Button */}
      <MainButton
        state={state}
        isMuted={isMuted}
        onConnect={connect}
        onToggleMute={toggleMute}
      />

      {/* Disconnect Button */}
      {state !== 'disconnected' && (
        <DisconnectButton onDisconnect={disconnect} />
      )}

      {/* Connection Status */}
      {state !== 'disconnected' && (
        <ConnectionStatus state={state} connectedCount={remoteStreams.size} />
      )}

      {/* Error */}
      {error && <ErrorDisplay error={error} />}
    </div>
  );
});

// Sub-components

interface MainButtonProps {
  state: string;
  isMuted: boolean;
  onConnect: () => void;
  onToggleMute: () => void;
}

const MainButton = memo(function MainButton({
  state,
  isMuted,
  onConnect,
  onToggleMute,
}: MainButtonProps) {
  if (state === 'disconnected') {
    return (
      <motion.button
        onClick={onConnect}
        className="voice-btn-inactive"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        title="Voice Chat starten"
        aria-label="Voice Chat starten"
      >
        <MicrophoneIcon className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8" />
      </motion.button>
    );
  }

  if (state === 'connecting') {
    return (
      <div className="voice-btn-inactive animate-pulse">
        <div className="w-5 h-5 sm:w-6 sm:h-6 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.button
      onClick={onToggleMute}
      className={isMuted ? 'voice-btn-muted' : 'voice-btn-active'}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      title={isMuted ? 'Mikrofon aktivieren' : 'Mikrofon stumm'}
      aria-label={isMuted ? 'Mikrofon aktivieren' : 'Mikrofon stumm'}
    >
      {isMuted ? (
        <MicrophoneOffIcon className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8" />
      ) : (
        <MicrophoneIcon className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8" />
      )}
    </motion.button>
  );
});

interface DisconnectButtonProps {
  onDisconnect: () => void;
}

const DisconnectButton = memo(function DisconnectButton({
  onDisconnect,
}: DisconnectButtonProps) {
  return (
    <motion.button
      onClick={onDisconnect}
      className="voice-btn bg-gray-600 text-white hover:bg-gray-700"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      title="Voice Chat beenden"
      aria-label="Voice Chat beenden"
    >
      <PhoneOffIcon className="w-5 h-5 sm:w-6 sm:h-6" />
    </motion.button>
  );
});

interface ConnectionStatusProps {
  state: string;
  connectedCount: number;
}

const ConnectionStatus = memo(function ConnectionStatus({
  state,
  connectedCount,
}: ConnectionStatusProps) {
  const statusColor =
    state === 'connected' || state === 'speaking'
      ? 'bg-green-500'
      : state === 'muted'
      ? 'bg-red-500'
      : 'bg-yellow-500';

  return (
    <div className="text-white text-[10px] sm:text-xs hidden sm:block">
      <div className="flex items-center gap-1">
        <span className={`w-2 h-2 rounded-full ${statusColor}`} />
        {connectedCount > 0 && <span>{connectedCount} verbunden</span>}
      </div>
    </div>
  );
});

interface ErrorDisplayProps {
  error: string;
}

const ErrorDisplay = memo(function ErrorDisplay({ error }: ErrorDisplayProps) {
  return (
    <div className="text-red-400 text-[10px] sm:text-xs">
      {error}
    </div>
  );
});
