import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Copy,
  Check,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  UserPlus,
  Video,
  VideoOff,
  Wifi,
} from 'lucide-react';
import { BotSelectorBar } from '../components/BotSelectorBar';
import { SignAvatar3D } from '../components/SignAvatar3D';
import { useSignPlayer } from '../hooks/useSignPlayer';
import {
  createSpeechRecognizer,
  SpeechController,
} from '../services/speechRecognition';
import { translateSpeechOrText } from '../services/translationEngine';
import { SIGN_LANGUAGE_LIST } from '../signLanguages/registry';
import {
  BotCharacterId,
  SignLanguageCode,
  SpokenLanguageCode,
  TranslationResponse,
} from '../signLanguages/types';

interface LiveCallPageProps {
  displayName: string;
  spokenLanguage: SpokenLanguageCode;
  signLanguage: SignLanguageCode;
  activeBot: BotCharacterId;
  highContrastCaptions: boolean;
  showGlossOverlay: boolean;
  initialRoomId?: string | null;
  onChangeSignLanguage: (lang: SignLanguageCode) => void;
  onSelectBot: (bot: BotCharacterId) => void;
}

interface CallCaptionMessage {
  id: string;
  sender: string;
  direction: 'outgoing' | 'incoming';
  text: string;
  gloss?: string;
  timestamp: string;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export const LiveCallPage: React.FC<LiveCallPageProps> = ({
  displayName,
  spokenLanguage,
  signLanguage,
  activeBot,
  highContrastCaptions,
  showGlossOverlay,
  initialRoomId,
  onChangeSignLanguage,
  onSelectBot,
}) => {
  const [roomInput, setRoomInput] = useState(initialRoomId || '');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<
    'idle' | 'waiting' | 'connecting' | 'connected'
  >('idle');
  const [dataChannelReady, setDataChannelReady] = useState(false);
  const [peers, setPeers] = useState<{ peerId: string; displayName: string }[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);

  const [camEnabled, setCamEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [speechCaptionsOn, setSpeechCaptionsOn] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [translationStatus, setTranslationStatus] = useState<string>('Ready for incoming speech');

  const [outgoingDraft, setOutgoingDraft] = useState('');
  const [captionFeed, setCaptionFeed] = useState<CallCaptionMessage[]>([]);
  const [incomingTranslation, setIncomingTranslation] = useState<TranslationResponse | null>(null);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const peerIdRef = useRef<string>(`peer-${Math.random().toString(36).slice(2, 9)}`);
  const speechCtrlRef = useRef<SpeechController | null>(null);
  const signLangRef = useRef<SignLanguageCode>(signLanguage);
  signLangRef.current = signLanguage;

  const player = useSignPlayer(incomingTranslation?.steps ?? [], 1);

  const handleIncomingUtterance = useCallback(
    async (senderName: string, text: string) => {
      if (!text.trim()) return;
      setTranslationStatus(`Translating "${text.slice(0, 32)}" to ${signLangRef.current}...`);
      try {
        const res = await translateSpeechOrText({
          text,
          spokenLanguage: 'auto',
          signLanguage: signLangRef.current,
          recordHistory: false,
        });
        setIncomingTranslation(res);
        setTranslationStatus(`Signing ${res.glossSequence.join(' ')} (${res.signLanguage})`);
        setCaptionFeed((prev) => [
          ...prev.slice(-14),
          {
            id: `in-${Date.now()}-${Math.random()}`,
            sender: senderName,
            direction: 'incoming',
            text,
            gloss: res.glossSequence.join(' '),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } catch (err) {
        setTranslationStatus(
          err instanceof Error ? err.message : 'Translation failed for incoming message.'
        );
      }
    },
    []
  );

  const cleanupCall = useCallback(() => {
    speechCtrlRef.current?.stop();
    speechCtrlRef.current = null;
    setSpeechCaptionsOn(false);

    dcRef.current?.close();
    dcRef.current = null;
    pcRef.current?.close();
    pcRef.current = null;
    wsRef.current?.close();
    wsRef.current = null;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;

    setActiveRoomId(null);
    setConnectionState('idle');
    setDataChannelReady(false);
    setPeers([]);
  }, []);

  useEffect(() => {
    return () => cleanupCall();
  }, [cleanupCall]);

  const startLocalMedia = async () => {
    setMediaError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setCamEnabled(true);
      setMicEnabled(true);
      return stream;
    } catch {
      setMediaError(
        'Camera or microphone permission unavailable. You can still join rooms and exchange live text-to-sign captions over the data channel.'
      );
      setCamEnabled(false);
      setMicEnabled(false);
      return null;
    }
  };

  const setupPeerConnection = (roomId: string, isInitiator: boolean, ws: WebSocket) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    pcRef.current = pc;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    pc.ontrack = (event) => {
      if (remoteVideoRef.current && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'rtc-ice',
            roomId,
            peerId: peerIdRef.current,
            payload: event.candidate,
          })
        );
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setConnectionState('connected');
      } else if (pc.connectionState === 'connecting') {
        setConnectionState('connecting');
      }
    };

    const bindDataChannel = (channel: RTCDataChannel) => {
      dcRef.current = channel;
      channel.onopen = () => {
        setDataChannelReady(true);
        setConnectionState('connected');
      };
      channel.onclose = () => {
        setDataChannelReady(false);
      };
      channel.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data) as { sender: string; text: string };
          if (data.text) {
            handleIncomingUtterance(data.sender || 'Remote Peer', data.text);
          }
        } catch {
          // Ignore invalid packet
        }
      };
    };

    if (isInitiator) {
      const dc = pc.createDataChannel('signbridge-captions');
      bindDataChannel(dc);
      pc.createOffer()
        .then((offer) => pc.setLocalDescription(offer))
        .then(() => {
          if (ws.readyState === WebSocket.OPEN && pc.localDescription) {
            ws.send(
              JSON.stringify({
                type: 'rtc-offer',
                roomId,
                peerId: peerIdRef.current,
                payload: pc.localDescription,
              })
            );
          }
        })
        .catch(() => {});
    } else {
      pc.ondatachannel = (ev) => bindDataChannel(ev.channel);
    }

    return pc;
  };

  const joinRoom = async (roomCodeRaw: string) => {
    const cleanRoom = roomCodeRaw.toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
    if (!cleanRoom) return;

    cleanupCall();
    setActiveRoomId(cleanRoom);
    setRoomInput(cleanRoom);
    setConnectionState('waiting');

    await startLocalMedia();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'join-room',
          roomId: cleanRoom,
          peerId: peerIdRef.current,
          displayName,
          signLanguage,
        })
      );
    };

    ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          type: string;
          peerId?: string;
          peers?: { peerId: string; displayName: string }[];
          payload?: unknown;
        };

        if (msg.type === 'room-joined') {
          setPeers(msg.peers || []);
        } else if (msg.type === 'peer-joined') {
          setPeers(msg.peers || []);
          setConnectionState('connecting');
          setupPeerConnection(cleanRoom, true, ws);
        } else if (msg.type === 'peer-left') {
          setPeers(msg.peers || []);
          setConnectionState('waiting');
          setDataChannelReady(false);
          if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
        } else if (msg.type === 'rtc-offer') {
          const pc = setupPeerConnection(cleanRoom, false, ws);
          await pc.setRemoteDescription(new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          ws.send(
            JSON.stringify({
              type: 'rtc-answer',
              roomId: cleanRoom,
              peerId: peerIdRef.current,
              payload: pc.localDescription,
            })
          );
        } else if (msg.type === 'rtc-answer' && pcRef.current) {
          await pcRef.current.setRemoteDescription(
            new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit)
          );
        } else if (msg.type === 'rtc-ice' && pcRef.current) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.payload as RTCIceCandidateInit));
        } else if (msg.type === 'caption-relay') {
          const p = msg.payload as { sender: string; text: string };
          if (p?.text) {
            handleIncomingUtterance(p.sender || 'Peer', p.text);
          }
        }
      } catch {
        // Ignore transient signaling error
      }
    };
  };

  const sendOutgoingSpeechOrText = (text: string) => {
    const clean = text.trim();
    if (!clean) return;

    const payload = { sender: displayName, text: clean };

    // Prefer WebRTC DataChannel; fallback to WebSocket signaling relay if NAT blocks P2P
    if (dcRef.current && dcRef.current.readyState === 'open') {
      dcRef.current.send(JSON.stringify(payload));
    } else if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && activeRoomId) {
      wsRef.current.send(
        JSON.stringify({
          type: 'caption-relay',
          roomId: activeRoomId,
          peerId: peerIdRef.current,
          payload,
        })
      );
    }

    setCaptionFeed((prev) => [
      ...prev.slice(-14),
      {
        id: `out-${Date.now()}`,
        sender: `${displayName} (You)`,
        direction: 'outgoing',
        text: clean,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setOutgoingDraft('');
  };

  const toggleMediaTrack = (kind: 'video' | 'audio') => {
    const stream = localStreamRef.current;
    if (!stream) return;
    if (kind === 'video') {
      const next = !camEnabled;
      stream.getVideoTracks().forEach((t) => (t.enabled = next));
      setCamEnabled(next);
    } else {
      const next = !micEnabled;
      stream.getAudioTracks().forEach((t) => (t.enabled = next));
      setMicEnabled(next);
    }
  };

  const toggleLiveSpeechCaptions = () => {
    if (speechCaptionsOn) {
      speechCtrlRef.current?.stop();
      setSpeechCaptionsOn(false);
      return;
    }

    const ctrl = createSpeechRecognizer({
      spokenLanguage,
      continuous: true,
      onTranscript: (text, isFinal) => {
        setOutgoingDraft(text);
        if (isFinal && text.trim()) {
          sendOutgoingSpeechOrText(text);
        }
      },
      onError: (msg) => {
        setMediaError(msg);
        setSpeechCaptionsOn(false);
      },
      onEnd: () => setSpeechCaptionsOn(false),
    });

    if (!ctrl) {
      setMediaError('Browser speech recognition is unavailable; use the caption box below.');
      return;
    }
    speechCtrlRef.current = ctrl;
    setSpeechCaptionsOn(true);
    ctrl.start();
  };

  const copyInviteLink = () => {
    if (!activeRoomId) return;
    const url = `${window.location.origin}/?mode=call&room=${activeRoomId}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const triggerDemoPartner = () => {
    const demoLines = [
      'Hello! Nice to meet you today. How are you?',
      'Please tell me where the school library is.',
      'I need water and coffee, thank you!',
    ];
    const pick = demoLines[Math.floor(Math.random() * demoLines.length)];
    handleIncomingUtterance('Demo Partner (Prototype)', pick);
  };

  return (
    <div className="space-y-5">
      {/* Room Header & Controls */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-white">
            Live Call Mode — Accessible WebRTC Studio
          </h1>
          <p className="text-xs text-slate-400">
            Transmits speech captions & gloss metadata over WebRTC DataChannel; renders 3D sign
            output locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!activeRoomId ? (
            <>
              <button
                type="button"
                onClick={() => joinRoom(generateRoomCode())}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Create Call Room
              </button>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                  placeholder="Room ID (e.g. AB12CD)"
                  className="w-40 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!roomInput.trim()}
                  onClick={() => joinRoom(roomInput)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap"
                >
                  Join
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs">
                <Wifi
                  className={`h-3.5 w-3.5 ${
                    connectionState === 'connected' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                />
                <span className="font-mono font-semibold text-white">{activeRoomId}</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-300">
                  {dataChannelReady
                    ? 'DataChannel Open'
                    : peers.length > 1
                    ? 'Signaling Connected'
                    : 'Waiting for Peer'}
                </span>
              </div>

              <button
                type="button"
                onClick={copyInviteLink}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedLink ? 'Link Copied' : 'Copy Invite'}
              </button>

              <button
                type="button"
                onClick={cleanupCall}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500 whitespace-nowrap"
              >
                <PhoneOff className="h-3.5 w-3.5" />
                Leave Call
              </button>
            </>
          )}
        </div>
      </div>

      {/* Bot / Character + Target Sign Language */}
      <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-8">
          <BotSelectorBar activeBot={activeBot} onSelectBot={onSelectBot} compact />
        </div>
        <div className="lg:col-span-4 lg:text-right">
          <div className="mb-1.5 text-xs text-slate-400">Incoming Sign Output Language</div>
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1">
            {SIGN_LANGUAGE_LIST.map((mod) => (
              <button
                key={mod.code}
                type="button"
                onClick={() => onChangeSignLanguage(mod.code)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  signLanguage === mod.code
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {mod.code}
              </button>
            ))}
          </div>
        </div>
      </div>

      {mediaError && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-950/30 px-4 py-2.5 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{mediaError}</span>
        </div>
      )}

      {/* Main Call Grid: Participant Videos + Local AI Signing Avatar */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Video Tiles + Controls */}
        <div className="space-y-4 lg:col-span-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Local Video */}
            <div className="relative aspect-video overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full object-cover"
              />
              {(!activeRoomId || !camEnabled) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-slate-950/90 text-xs text-slate-400">
                  <VideoOff className="h-5 w-5 text-slate-500" />
                  <span>{activeRoomId ? 'Camera muted' : 'Local preview inactive'}</span>
                </div>
              )}
              <div className="absolute bottom-2 left-2 rounded-md bg-slate-950/85 px-2 py-1 text-[11px] font-medium text-white">
                {displayName} (You)
              </div>
            </div>

            {/* Remote Video */}
            <div className="relative aspect-video overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />
              {peers.length < 2 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/90 p-3 text-center text-xs text-slate-400">
                  <span>
                    {activeRoomId
                      ? 'Open this invite link in a second tab or test with Demo Partner below.'
                      : 'Create or join a room to start a WebRTC video call.'}
                  </span>
                </div>
              )}
              <div className="absolute bottom-2 left-2 rounded-md bg-slate-950/85 px-2 py-1 text-[11px] font-medium text-white">
                Remote Participant
              </div>
            </div>
          </div>

          {/* Webcam/Mic + Outgoing Speech Captions */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!localStreamRef.current}
                  onClick={() => toggleMediaTrack('video')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-40"
                >
                  {camEnabled ? <Video className="h-3.5 w-3.5" /> : <VideoOff className="h-3.5 w-3.5 text-rose-400" />}
                  {camEnabled ? 'Cam On' : 'Cam Off'}
                </button>
                <button
                  type="button"
                  disabled={!localStreamRef.current}
                  onClick={() => toggleMediaTrack('audio')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-40"
                >
                  {micEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5 text-rose-400" />}
                  {micEnabled ? 'Mic On' : 'Mic Off'}
                </button>
                <button
                  type="button"
                  onClick={toggleLiveSpeechCaptions}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    speechCaptionsOn
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  {speechCaptionsOn ? 'Live Captions On' : 'Auto Speech Captions'}
                </button>
              </div>

              <button
                type="button"
                onClick={triggerDemoPartner}
                className="rounded-lg border border-indigo-500/40 bg-indigo-950/40 px-3 py-2 text-xs font-semibold text-indigo-300 hover:bg-indigo-900/60 whitespace-nowrap"
              >
                Simulate Partner Speech
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendOutgoingSpeechOrText(outgoingDraft);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={outgoingDraft}
                onChange={(e) => setOutgoingDraft(e.target.value)}
                placeholder="Send live speech caption over WebRTC DataChannel..."
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!outgoingDraft.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </form>

            {/* Live Caption Transcript */}
            <div className="max-h-44 space-y-2 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              {captionFeed.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Live captions will appear here. Use “Simulate Partner Speech” or join with a second
                  browser tab to test incoming speech-to-sign translation.
                </p>
              ) : (
                captionFeed.map((msg) => (
                  <div key={msg.id} className="text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-200">{msg.sender}</span>
                      <span className="tabular-nums">{msg.timestamp}</span>
                    </div>
                    <p className="mt-0.5 text-slate-100">{msg.text}</p>
                    {msg.gloss && (
                      <p className="font-mono text-[11px] text-blue-400">{msg.gloss}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: AI Signing Assistant Rendering Incoming Speech Locally */}
        <div className="space-y-3 lg:col-span-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                Local AI Signing Interpreter ({signLanguage})
              </span>
              <span className="text-slate-400">{translationStatus}</span>
            </div>

            <SignAvatar3D
              activeBot={activeBot}
              pose={player.activePose}
              isPlaying={player.isPlaying}
              speed={player.speed}
              activeToken={player.activeTokenLabel}
              isFingerspelling={player.currentStep?.type === 'FINGERSPELL'}
              nonManualCue={player.currentStep?.nonManualCue}
              caption={
                incomingTranslation
                  ? `${incomingTranslation.englishPivot || ''} — [${(incomingTranslation.glossSequence ?? []).join(' ')}]`
                  : 'Incoming participant speech will be signed locally here.'
              }
              highContrastCaptions={highContrastCaptions}
              showGlossOverlay={showGlossOverlay}
            />

            <p className="text-[11px] leading-relaxed text-slate-400">
              Architecture note: This prototype uses WebSocket signaling (<code className="font-mono text-slate-300">/ws</code>)
              with public Google STUN for peer-to-peer WebRTC media and DataChannel captions. Cross-firewall enterprise deployments require adding a TURN relay server.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
