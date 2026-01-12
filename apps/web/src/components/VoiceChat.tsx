import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';

interface VoiceChatProps {
  gameId: string;
  playerId: string;
}

type VoiceState = 'disconnected' | 'connecting' | 'connected' | 'speaking' | 'muted';

export function VoiceChat({ gameId, playerId }: VoiceChatProps) {
  const [state, setState] = useState<VoiceState>('disconnected');
  const [isMuted, setIsMuted] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [error, setError] = useState<string | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map());
  const wsRef = useRef<WebSocket | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());

  // Cleanup bei Unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  const disconnect = useCallback(() => {
    // Stoppe lokalen Stream
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;

    // Schließe alle Peer-Verbindungen
    peersRef.current.forEach((peer) => peer.close());
    peersRef.current.clear();

    // Schließe WebSocket
    wsRef.current?.close();
    wsRef.current = null;

    // Stoppe alle Audio-Elemente
    audioRefs.current.forEach((audio) => {
      audio.srcObject = null;
      audio.remove();
    });
    audioRefs.current.clear();

    setRemoteStreams(new Map());
    setState('disconnected');
  }, []);

  const connect = async () => {
    try {
      setState('connecting');
      setError(null);

      // Mikrofon-Zugriff anfordern
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      localStreamRef.current = stream;

      // WebSocket für Signaling
      const ws = new WebSocket(
        `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws/voice/${gameId}`
      );

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'JOIN', playerId }));
        setState('connected');
      };

      ws.onmessage = async (event) => {
        const message = JSON.parse(event.data);

        switch (message.type) {
          case 'PEER_JOINED':
            // Neuer Spieler - initiiere Verbindung
            await createPeerConnection(message.peerId, true, ws);
            break;

          case 'PEER_LEFT':
            // Spieler hat verlassen
            const peer = peersRef.current.get(message.peerId);
            if (peer) {
              peer.close();
              peersRef.current.delete(message.peerId);
            }
            setRemoteStreams((prev) => {
              const next = new Map(prev);
              next.delete(message.peerId);
              return next;
            });
            break;

          case 'OFFER':
            // Angebot erhalten
            await handleOffer(message.fromId, message.sdp, ws);
            break;

          case 'ANSWER':
            // Antwort erhalten
            await handleAnswer(message.fromId, message.sdp);
            break;

          case 'ICE_CANDIDATE':
            // ICE Candidate erhalten
            await handleIceCandidate(message.fromId, message.candidate);
            break;
        }
      };

      ws.onerror = () => {
        setError('Verbindung fehlgeschlagen');
        disconnect();
      };

      ws.onclose = () => {
        if (state !== 'disconnected') {
          disconnect();
        }
      };

      wsRef.current = ws;
    } catch (err) {
      console.error('Voice connect error:', err);
      setError('Mikrofon-Zugriff verweigert');
      setState('disconnected');
    }
  };

  const createPeerConnection = async (
    peerId: string,
    isInitiator: boolean,
    ws: WebSocket
  ) => {
    const peer = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.cloudflare.com:3478' },
        { urls: 'stun:stun.l.google.com:19302' },
      ],
    });

    // Lokalen Stream hinzufügen
    localStreamRef.current?.getTracks().forEach((track) => {
      if (localStreamRef.current) {
        peer.addTrack(track, localStreamRef.current);
      }
    });

    // Remote Stream empfangen
    peer.ontrack = (event) => {
      const [stream] = event.streams;
      setRemoteStreams((prev) => new Map(prev).set(peerId, stream));

      // Audio-Element erstellen und abspielen
      let audio = audioRefs.current.get(peerId);
      if (!audio) {
        audio = new Audio();
        audio.autoplay = true;
        audioRefs.current.set(peerId, audio);
      }
      audio.srcObject = stream;
    };

    // ICE Candidates senden
    peer.onicecandidate = (event) => {
      if (event.candidate) {
        ws.send(
          JSON.stringify({
            type: 'ICE_CANDIDATE',
            targetId: peerId,
            candidate: event.candidate,
          })
        );
      }
    };

    peersRef.current.set(peerId, peer);

    // Wenn wir der Initiator sind, Angebot erstellen
    if (isInitiator) {
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      ws.send(
        JSON.stringify({
          type: 'OFFER',
          targetId: peerId,
          sdp: offer.sdp,
        })
      );
    }
  };

  const handleOffer = async (fromId: string, sdp: string, ws: WebSocket) => {
    await createPeerConnection(fromId, false, ws);
    const peer = peersRef.current.get(fromId)!;

    await peer.setRemoteDescription({ type: 'offer', sdp });
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);

    ws.send(
      JSON.stringify({
        type: 'ANSWER',
        targetId: fromId,
        sdp: answer.sdp,
      })
    );
  };

  const handleAnswer = async (fromId: string, sdp: string) => {
    const peer = peersRef.current.get(fromId);
    if (peer) {
      await peer.setRemoteDescription({ type: 'answer', sdp });
    }
  };

  const handleIceCandidate = async (fromId: string, candidate: RTCIceCandidateInit) => {
    const peer = peersRef.current.get(fromId);
    if (peer) {
      await peer.addIceCandidate(new RTCIceCandidate(candidate));
    }
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
        setState(audioTrack.enabled ? 'connected' : 'muted');
      }
    }
  };

  return (
    <div className="flex items-center gap-2">
      {/* Hauptbutton */}
      {state === 'disconnected' ? (
        <motion.button
          onClick={connect}
          className="voice-btn-inactive"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          title="Voice Chat starten"
          aria-label="Voice Chat starten"
        >
          <MicrophoneIcon className="w-8 h-8" />
        </motion.button>
      ) : state === 'connecting' ? (
        <div className="voice-btn-inactive animate-pulse">
          <div className="w-6 h-6 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <motion.button
          onClick={toggleMute}
          className={isMuted ? 'voice-btn-muted' : 'voice-btn-active'}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          title={isMuted ? 'Mikrofon aktivieren' : 'Mikrofon stumm'}
          aria-label={isMuted ? 'Mikrofon aktivieren' : 'Mikrofon stumm'}
        >
          {isMuted ? (
            <MicrophoneOffIcon className="w-8 h-8" />
          ) : (
            <MicrophoneIcon className="w-8 h-8" />
          )}
        </motion.button>
      )}

      {/* Disconnect Button */}
      {state !== 'disconnected' && (
        <motion.button
          onClick={disconnect}
          className="voice-btn bg-gray-600 text-white hover:bg-gray-700"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          title="Voice Chat beenden"
          aria-label="Voice Chat beenden"
        >
          <PhoneOffIcon className="w-6 h-6" />
        </motion.button>
      )}

      {/* Verbindungsstatus */}
      {state !== 'disconnected' && (
        <div className="text-white text-xs">
          <div className="flex items-center gap-1">
            <span
              className={`w-2 h-2 rounded-full ${
                state === 'connected' || state === 'speaking'
                  ? 'bg-green-500'
                  : state === 'muted'
                  ? 'bg-red-500'
                  : 'bg-yellow-500'
              }`}
            />
            {remoteStreams.size > 0 && (
              <span>{remoteStreams.size} verbunden</span>
            )}
          </div>
        </div>
      )}

      {/* Fehler */}
      {error && (
        <div className="text-red-400 text-xs">
          {error}
        </div>
      )}
    </div>
  );
}

// Icons
function MicrophoneIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
      <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
    </svg>
  );
}

function MicrophoneOffIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z" />
    </svg>
  );
}

function PhoneOffIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M17 17H7V7h10m-5-4A10 10 0 0 0 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10A10 10 0 0 0 12 2z" />
      <path d="M14.59 8L12 10.59 9.41 8 8 9.41 10.59 12 8 14.59 9.41 16 12 13.41 14.59 16 16 14.59 13.41 12 16 9.41 14.59 8z" />
    </svg>
  );
}
