import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocket, WebSocketServer } from 'ws';
import { runAssistantChat, runTranslationPipeline } from './server/geminiService';
import {
  createInitialSeedState,
  loadAppState,
  saveAppState,
  updateSettings,
} from './server/store';
import { getLexiconCount } from './src/signLanguages/registry';
import {
  BotCharacterId,
  SignLanguageCode,
  SpokenLanguageCode,
} from './src/signLanguages/types';

const PORT = Number(process.env.PORT) || 3000;
const VALID_SIGN_LANGS: SignLanguageCode[] = ['ISL', 'ASL', 'BSL'];
const VALID_BOTS: BotCharacterId[] = ['kai', 'mina', 'maya', 'oliver'];
const VALID_SPOKEN: SpokenLanguageCode[] = [
  'auto',
  'en',
  'hi',
  'kn',
  'ta',
  'te',
  'ml',
  'es',
  'fr',
];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & config status (never exposes secrets)
  app.get('/api/health', (_req, res) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    const geminiConfigured = Boolean(key && key !== 'MY_GEMINI_API_KEY');
    res.json({
      ok: true,
      geminiConfigured,
      lexiconCount: getLexiconCount(),
      timestamp: new Date().toISOString(),
    });
  });

  // Load persisted state
  app.get('/api/state', (_req, res) => {
    res.json(loadAppState());
  });

  // Update settings (including bot character, sign language, spoken language, playback speed)
  app.put('/api/settings', (req, res) => {
    const body = req.body || {};
    const patch: Record<string, unknown> = {};

    if (typeof body.displayName === 'string' && body.displayName.trim()) {
      patch.displayName = body.displayName.trim().slice(0, 48);
    }
    if (VALID_SPOKEN.includes(body.spokenLanguage)) {
      patch.spokenLanguage = body.spokenLanguage;
    }
    if (VALID_SIGN_LANGS.includes(body.signLanguage)) {
      patch.signLanguage = body.signLanguage;
    }
    if (VALID_BOTS.includes(body.activeBot)) {
      patch.activeBot = body.activeBot;
    }
    if ([0.5, 0.75, 1, 1.25].includes(body.playbackSpeed)) {
      patch.playbackSpeed = body.playbackSpeed;
    }
    if (typeof body.highContrastCaptions === 'boolean') {
      patch.highContrastCaptions = body.highContrastCaptions;
    }
    if (typeof body.showGlossOverlay === 'boolean') {
      patch.showGlossOverlay = body.showGlossOverlay;
    }

    const updated = updateSettings(patch);
    res.json(updated);
  });

  // Translation pipeline endpoint
  app.post('/api/translate', async (req, res) => {
    const { text, spokenLanguage = 'auto', signLanguage = 'ASL', recordHistory = true } =
      req.body || {};

    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Please provide spoken or typed text to translate.' });
      return;
    }
    if (text.trim().length > 600) {
      res.status(400).json({ error: 'Input text must be 600 characters or fewer.' });
      return;
    }
    const targetSignLang: SignLanguageCode = VALID_SIGN_LANGS.includes(signLanguage)
      ? signLanguage
      : 'ASL';
    const sourceSpoken: SpokenLanguageCode = VALID_SPOKEN.includes(spokenLanguage)
      ? spokenLanguage
      : 'auto';

    try {
      const result = await runTranslationPipeline({
        text: text.trim(),
        spokenLanguage: sourceSpoken,
        signLanguage: targetSignLang,
      });

      if (recordHistory) {
        const state = loadAppState();
        state.recentTranslations = [result, ...state.recentTranslations].slice(0, 12);
        state.recentActivity = [
          {
            id: `tr-${Date.now()}`,
            type: 'translate' as const,
            title: `Translated: "${result.englishPivot.slice(0, 56)}"`,
            detail: `${result.detectedLanguageName} → ${targetSignLang} Gloss: ${result.glossSequence.join(' ')}`,
            signLanguage: targetSignLang,
            timestamp: result.timestamp,
            isSample: false,
          },
          ...state.recentActivity,
        ].slice(0, 16);
        saveAppState(state);
      }

      res.json(result);
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode ?? 500;
      const message = err instanceof Error ? err.message : 'Translation failed.';
      res.status(status).json({ error: message });
    }
  });

  // Conversational AI Assistant endpoint
  app.post('/api/assistant', async (req, res) => {
    const { message, signLanguage = 'ASL', activeBot = 'maya', context, history } = req.body || {};

    if (typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Assistant prompt cannot be empty.' });
      return;
    }

    const safeSignLang: SignLanguageCode = VALID_SIGN_LANGS.includes(signLanguage)
      ? signLanguage
      : 'ASL';
    const safeBot: BotCharacterId = VALID_BOTS.includes(activeBot) ? activeBot : 'maya';

    try {
      const result = await runAssistantChat({
        message: message.trim().slice(0, 500),
        signLanguage: safeSignLang,
        activeBot: safeBot,
        context,
        history: Array.isArray(history) ? history : [],
      });
      res.json(result);
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode ?? 500;
      const msg = err instanceof Error ? err.message : 'Assistant request failed.';
      res.status(status).json({ error: msg });
    }
  });

  // Learning progress & webcam practice score update
  app.post('/api/progress', (req, res) => {
    const { lessonId, lessonWord, score, signLanguage = 'ASL', markComplete = false } =
      req.body || {};
    if (typeof lessonId !== 'string' || !lessonId.trim()) {
      res.status(400).json({ error: 'lessonId is required.' });
      return;
    }

    const safeLang: SignLanguageCode = VALID_SIGN_LANGS.includes(signLanguage)
      ? signLanguage
      : 'ASL';
    const state = loadAppState();

    const wasCompleted = state.completedLessonIds.includes(lessonId);
    if (markComplete && !wasCompleted) {
      state.completedLessonIds.push(lessonId);
      state.dailyStreak = Math.max(1, state.dailyStreak + 1);
    }

    if (typeof score === 'number' && Number.isFinite(score)) {
      const clamped = Math.max(0, Math.min(100, Math.round(score)));
      state.practiceScores[lessonId] = Math.max(state.practiceScores[lessonId] ?? 0, clamped);
    }

    state.recentActivity = [
      {
        id: `lrn-${Date.now()}`,
        type: 'learn' as const,
        title: markComplete
          ? `Completed Lesson: ${lessonWord || lessonId}`
          : `Practiced Sign: ${lessonWord || lessonId}`,
        detail:
          typeof score === 'number'
            ? `${safeLang} · Webcam similarity ${Math.round(score)}%`
            : `${safeLang} · Lesson progress updated`,
        signLanguage: safeLang,
        timestamp: new Date().toISOString(),
        isSample: false,
      },
      ...state.recentActivity,
    ].slice(0, 16);

    saveAppState(state);
    res.json(state);
  });

  // Toggle favorite sign
  app.post('/api/favorites/toggle', (req, res) => {
    const { signId, signWord, signLanguage = 'ASL' } = req.body || {};
    if (typeof signId !== 'string' || !signId.trim()) {
      res.status(400).json({ error: 'signId is required.' });
      return;
    }

    const safeLang: SignLanguageCode = VALID_SIGN_LANGS.includes(signLanguage)
      ? signLanguage
      : 'ASL';
    const state = loadAppState();
    const exists = state.favoriteSignIds.includes(signId);

    if (exists) {
      state.favoriteSignIds = state.favoriteSignIds.filter((id) => id !== signId);
    } else {
      state.favoriteSignIds = [signId, ...state.favoriteSignIds];
      state.recentActivity = [
        {
          id: `fav-${Date.now()}`,
          type: 'favorite' as const,
          title: `Saved Favorite: ${signWord || signId}`,
          detail: `${safeLang} · Pinned to Dashboard favorites`,
          signLanguage: safeLang,
          timestamp: new Date().toISOString(),
          isSample: false,
        },
        ...state.recentActivity,
      ].slice(0, 16);
    }

    saveAppState(state);
    res.json(state);
  });

  // Reset state back to labeled sample defaults
  app.post('/api/state/reset', (_req, res) => {
    const fresh = createInitialSeedState();
    saveAppState(fresh);
    res.json(fresh);
  });

  // HTTP server + WebSocket signaling for Mode Two: Live Call
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  interface RoomPeer {
    peerId: string;
    displayName: string;
    signLanguage: SignLanguageCode;
    ws: WebSocket;
  }

  const rooms = new Map<string, Map<string, RoomPeer>>();

  function broadcastToRoom(roomId: string, senderPeerId: string | null, payload: unknown) {
    const room = rooms.get(roomId);
    if (!room) return;
    const raw = JSON.stringify(payload);
    for (const [pid, peer] of room.entries()) {
      if (senderPeerId && pid === senderPeerId) continue;
      if (peer.ws.readyState === WebSocket.OPEN) {
        peer.ws.send(raw);
      }
    }
  }

  wss.on('connection', (ws) => {
    let joinedRoomId: string | null = null;
    let currentPeerId: string | null = null;

    ws.on('message', (rawMsg) => {
      try {
        const msg = JSON.parse(String(rawMsg)) as {
          type: string;
          roomId?: string;
          peerId?: string;
          displayName?: string;
          signLanguage?: SignLanguageCode;
          payload?: unknown;
        };

        if (msg.type === 'join-room' && msg.roomId && msg.peerId) {
          const roomId = msg.roomId.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
          const peerId = msg.peerId.slice(0, 48);
          if (!roomId || !peerId) return;

          joinedRoomId = roomId;
          currentPeerId = peerId;

          if (!rooms.has(roomId)) {
            rooms.set(roomId, new Map());
          }
          const room = rooms.get(roomId)!;
          room.set(peerId, {
            peerId,
            displayName: (msg.displayName || 'Participant').slice(0, 32),
            signLanguage: VALID_SIGN_LANGS.includes(msg.signLanguage as SignLanguageCode)
              ? (msg.signLanguage as SignLanguageCode)
              : 'ASL',
            ws,
          });

          const peerList = Array.from(room.values()).map((p) => ({
            peerId: p.peerId,
            displayName: p.displayName,
            signLanguage: p.signLanguage,
          }));

          // Send room state to joining peer
          ws.send(
            JSON.stringify({
              type: 'room-joined',
              roomId,
              peerId,
              peers: peerList,
            })
          );

          // Notify other peers
          broadcastToRoom(roomId, peerId, {
            type: 'peer-joined',
            roomId,
            peerId,
            displayName: (msg.displayName || 'Participant').slice(0, 32),
            peers: peerList,
          });
          return;
        }

        if (!joinedRoomId || !currentPeerId) return;

        // Forward WebRTC SDP/ICE and caption-relay events within the same room
        if (
          ['rtc-offer', 'rtc-answer', 'rtc-ice', 'caption-relay', 'peer-meta'].includes(msg.type)
        ) {
          broadcastToRoom(joinedRoomId, currentPeerId, {
            type: msg.type,
            roomId: joinedRoomId,
            fromPeerId: currentPeerId,
            payload: msg.payload,
          });
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', () => {
      if (joinedRoomId && currentPeerId) {
        const room = rooms.get(joinedRoomId);
        if (room) {
          room.delete(currentPeerId);
          if (room.size === 0) {
            rooms.delete(joinedRoomId);
          } else {
            const peerList = Array.from(room.values()).map((p) => ({
              peerId: p.peerId,
              displayName: p.displayName,
              signLanguage: p.signLanguage,
            }));
            broadcastToRoom(joinedRoomId, null, {
              type: 'peer-left',
              roomId: joinedRoomId,
              peerId: currentPeerId,
              peers: peerList,
            });
          }
        }
      }
    });
  });

  // Vite dev middleware vs production dist static serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const transformed = await vite.transformRequest('/@vite/client');
        if (transformed?.code) {
          const cleanCode = transformed.code
            .replace('console.debug("[vite] connecting...");', '/* [vite] HMR disabled */')
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR WebSocket disabled */'
            );
          res.type('application/javascript').send(cleanCode);
          return;
        }
      } catch {
        // Fall through to default middleware
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`SignBridge AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
