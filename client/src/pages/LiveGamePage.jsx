import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/ToastProvider';
import ChessBoardArena from '../components/chess/ChessBoardArena';
import ChessClock from '../components/chess/ChessClock';
import MoveHistory from '../components/chess/MoveHistory';
import CapturedPieces from '../components/chess/CapturedPieces';
import GameChat from '../components/chess/GameChat';
import GameResultModal from '../components/chess/GameResultModal';
import PlayerAvatar from '../components/ui/PlayerAvatar';
import RatingBadge from '../components/ui/RatingBadge';
import {
  RotateCcw,
  Flag,
  Handshake,
  Share2,
  Copy,
  Check,
  Eye,
  MessageSquare,
  ListOrdered,
  Sparkles,
  Bot,
  UserCheck,
  Play
} from 'lucide-react';
import soundService from '../services/sound';

export default function LiveGamePage() {
  const { id: gameId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { socket, isConnected } = useSocket();
  const { user } = useAuth();
  const { success, error: toastError, info } = useToast();

  // Authoritative Game State from server
  const [gameState, setGameState] = useState({
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    status: 'waiting', // waiting, active, completed
    turn: 'w',
    whitePlayer: null,
    blackPlayer: null,
    moves: [],
    pgn: '',
    whiteTimeLeft: 600000,
    blackTimeLeft: 600000,
    timeControl: { name: 'Rapid 10+0', type: 'rapid', initialSeconds: 600, incrementSeconds: 0 },
    inCheck: false,
    drawOfferedBy: null,
    gameVersion: 0
  });

  const [playerColor, setPlayerColor] = useState(location.state?.playerColor || null); // 'white', 'black', or null (spectator)
  const [boardOrientation, setBoardOrientation] = useState('white');
  const [lastMove, setLastMove] = useState(null);
  const [activeTab, setActiveTab] = useState('moves'); // 'moves' | 'chat'
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSoloMode, setIsSoloMode] = useState(Boolean(location.state?.isSolo || gameId?.startsWith('local_')));
  const [showResignConfirm, setShowResignConfirm] = useState(false);
  const [gameOverModal, setGameOverModal] = useState({
    isOpen: false,
    result: '*',
    terminationReason: '',
    ratingChanges: null
  });

  // Reconcile board orientation once color is established
  useEffect(() => {
    if (playerColor === 'black') {
      setBoardOrientation('black');
    } else {
      setBoardOrientation('white');
    }
  }, [playerColor]);

  // Connect & listen to Socket.IO game events
  useEffect(() => {
    if (!socket || !gameId) return;

    // Join room
    socket.emit('game:join', { gameId });

    // Helper to resolve player color accurately
    const resolveColor = (state) => {
      if (state.playerColor) return state.playerColor;
      const myId = user?.id || user?._id;
      if (myId) {
        if (state.whitePlayer?.id === myId || state.whitePlayer?.id?.toString() === myId?.toString()) return 'white';
        if (state.blackPlayer?.id === myId || state.blackPlayer?.id?.toString() === myId?.toString()) return 'black';
      }
      if (user?.username) {
        if (state.whitePlayer?.username === user.username) return 'white';
        if (state.blackPlayer?.username === user.username) return 'black';
      }
      return null;
    };

    // 1. Authoritative State Sync (on initial join or reconnect)
    const handleState = (state) => {
      setGameState(state);
      const col = resolveColor(state);
      if (col) {
        setPlayerColor(col);
      }
      if (state.moves && state.moves.length > 0) {
        const last = state.moves[state.moves.length - 1];
        setLastMove({ from: last.from, to: last.to });
      }
      if (state.status === 'completed') {
        setGameOverModal({
          isOpen: true,
          result: state.result,
          terminationReason: state.terminationReason || 'completed',
          ratingChanges: state.ratingChanges || null
        });
      }
    };

    // 2. Broadcasted Move
    const handleMove = (data) => {
      setGameState((prev) => ({
        ...prev,
        fen: data.fen,
        turn: data.turn,
        inCheck: data.inCheck,
        whiteTimeLeft: data.whiteTimeLeft,
        blackTimeLeft: data.blackTimeLeft,
        gameVersion: data.gameVersion,
        pgn: data.pgn,
        moves: [...prev.moves, data.move]
      }));
      setLastMove({ from: data.move.from, to: data.move.to });

      if (data.inCheck) {
        soundService.playCheck();
      } else if (data.move.piece && data.move.san.includes('x')) {
        soundService.playCapture();
      } else {
        soundService.playMove();
      }
    };

    // 3. Move rejected
    const handleMoveRejected = (data) => {
      toastError(data.error || 'Move rejected by server.');
    };

    // 4. Clocks Ticking update
    const handleClocks = (data) => {
      setGameState((prev) => ({
        ...prev,
        whiteTimeLeft: data.whiteTimeLeft,
        blackTimeLeft: data.blackTimeLeft,
        turn: data.turn
      }));
    };

    // 5. Game Over
    const handleGameOver = (data) => {
      setGameState((prev) => ({
        ...prev,
        status: 'completed'
      }));
      setGameOverModal({
        isOpen: true,
        result: data.result,
        terminationReason: data.terminationReason,
        ratingChanges: data.ratingChanges
      });
    };

    // 6. Draw Offers
    const handleDrawOffered = (data) => {
      const isOpponent = data.offeredBy !== (user?.id || user?._id);
      if (isOpponent) {
        info(`${data.offeredByName} offered a draw!`);
      }
      setGameState((prev) => ({ ...prev, drawOfferedBy: data.offeredBy }));
    };

    const handleDrawDeclined = () => {
      info('Draw offer was declined.');
      setGameState((prev) => ({ ...prev, drawOfferedBy: null }));
    };

    // 7. Rematch events
    const handleRematchOffered = (data) => {
      if (data.offeredBy !== (user?.id || user?._id)) {
        info(`${data.offeredByName} requested a rematch!`);
      }
    };

    const handleRematchStarted = (data) => {
      success('Rematch initiated! Switching arenas...');
      navigate(`/game/${data.newGameId}`);
    };

    const handleGameStarted = (state) => {
      success('Game Started! The clock is running.');
      setGameState(state);
      const col = resolveColor(state);
      if (col) setPlayerColor(col);
    };

    socket.on('game:state', handleState);
    socket.on('game:move', handleMove);
    socket.on('game:move_rejected', handleMoveRejected);
    socket.on('game:clocks', handleClocks);
    socket.on('game:over', handleGameOver);
    socket.on('game:draw_offered', handleDrawOffered);
    socket.on('game:draw_declined', handleDrawDeclined);
    socket.on('game:rematch_offered', handleRematchOffered);
    socket.on('game:rematch_started', handleRematchStarted);
    socket.on('game:started', handleGameStarted);

    return () => {
      socket.off('game:state', handleState);
      socket.off('game:move', handleMove);
      socket.off('game:move_rejected', handleMoveRejected);
      socket.off('game:clocks', handleClocks);
      socket.off('game:over', handleGameOver);
      socket.off('game:draw_offered', handleDrawOffered);
      socket.off('game:draw_declined', handleDrawDeclined);
      socket.off('game:rematch_offered', handleRematchOffered);
      socket.off('game:rematch_started', handleRematchStarted);
      socket.off('game:started', handleGameStarted);
    };
  }, [socket, gameId, user, navigate, success, info, toastError]);

  // Submit Move to Socket with optimistic feedback
  const handleMoveSubmit = useCallback(
    (moveData) => {
      // Optimistically update local game state
      setGameState((prev) => ({
        ...prev,
        fen: moveData.newFen || prev.fen,
        turn: prev.turn === 'w' ? 'b' : 'w'
      }));
      setLastMove({ from: moveData.from, to: moveData.to });

      if (socket) {
        socket.emit('game:move', {
          gameId,
          from: moveData.from,
          to: moveData.to,
          promotion: moveData.promotion
        });
      }
    },
    [socket, gameId]
  );

  // Bot & Practice triggers
  const handleStartBotMatch = (difficulty = 'Grandmaster') => {
    if (socket) {
      socket.emit('game:add_bot', { gameId, difficulty });
      success(`CHESSVERSE Bot (${difficulty}) entered the arena!`);
    }
  };

  const handleEnableSolo = () => {
    setIsSoloMode(true);
    setGameState((prev) => ({ ...prev, status: 'active' }));
    if (socket) {
      socket.emit('game:start_solo', { gameId });
    }
    success('Solo Practice activated! You can now move both sides.');
  };

  // Draw & Resign actions
  const handleOfferDraw = () => {
    if (!socket) return;
    socket.emit('game:offer_draw', { gameId });
    info('Draw offer sent to opponent.');
  };

  const handleRespondDraw = (accept) => {
    if (!socket) return;
    socket.emit('game:respond_draw', { gameId, accept });
  };

  const handleResign = () => {
    if (!socket) return;
    socket.emit('game:resign', { gameId });
    setShowResignConfirm(false);
  };

  const handleRematchRequest = () => {
    if (!socket) return;
    socket.emit('game:rematch_request', { gameId });
    info('Rematch offer dispatched.');
  };

  const copyRoomLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    success('Room link copied to clipboard!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const flipBoard = () => {
    setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'));
  };

  // Determine top/bottom player based on board orientation
  const isTopBlack = boardOrientation === 'white';
  const topPlayer = isTopBlack ? gameState.blackPlayer : gameState.whitePlayer;
  const bottomPlayer = isTopBlack ? gameState.whitePlayer : gameState.blackPlayer;

  const topTime = isTopBlack ? gameState.blackTimeLeft : gameState.whiteTimeLeft;
  const bottomTime = isTopBlack ? gameState.whiteTimeLeft : gameState.blackTimeLeft;

  const isTopTurn = (isTopBlack && gameState.turn === 'b') || (!isTopBlack && gameState.turn === 'w');
  const isBottomTurn = (!isTopBlack && gameState.turn === 'b') || (isTopBlack && gameState.turn === 'w');

  // Interactive determination: Active and it's my turn, or in Solo Practice mode!
  const myId = user?.id || user?._id;
  const effectiveColor = playerColor ||
    (myId && (gameState.whitePlayer?.id === myId || gameState.whitePlayer?.id?.toString() === myId?.toString()) ? 'white' :
     myId && (gameState.blackPlayer?.id === myId || gameState.blackPlayer?.id?.toString() === myId?.toString()) ? 'black' :
     user?.username && gameState.whitePlayer?.username === user.username ? 'white' :
     user?.username && gameState.blackPlayer?.username === user.username ? 'black' : null);

  const isMyTurn = isSoloMode ||
    (!effectiveColor && gameState.status === 'active' && !gameState.whitePlayer?.isBot && !gameState.blackPlayer?.isBot) ||
    (effectiveColor === 'white' && gameState.turn === 'w') ||
    (effectiveColor === 'black' && gameState.turn === 'b');

  const isInteractive = (gameState.status === 'active' && isMyTurn) || isSoloMode;

  const capturedCalc = CapturedPieces({ currentFen: gameState.fen });

  return (
    <div className="flex flex-col gap-3.5 max-w-5xl mx-auto pb-10 animate-fade-in">
      {/* Top Banner: Arena Details & Controls */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-verse-card border border-verse-border text-xs shadow-card">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-verse-emerald">{gameState.timeControl?.name || 'Rapid 10+0'}</span>
          <span className="text-verse-slate">•</span>
          <span className="text-verse-slate font-mono">Room #{gameId.substring(0, 8)}</span>
          {gameState.status === 'waiting' && !isSoloMode && (
            <span className="px-2 py-0.5 rounded bg-amber-400/10 text-amber-300 font-medium text-[11px] border border-amber-400/20">
              Waiting for opponent...
            </span>
          )}
          {isSoloMode && (
            <span className="px-2 py-0.5 rounded bg-verse-emerald/10 text-verse-emerald font-medium text-[11px]">
              Solo Practice
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={copyRoomLink}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-verse-surface hover:bg-verse-surface/80 border border-verse-border text-verse-slate hover:text-verse-ivory transition-colors"
            title="Share Room Link"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-verse-emerald" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Copied' : 'Invite'}</span>
          </button>
          <button
            onClick={flipBoard}
            className="p-1.5 rounded-lg bg-verse-surface hover:bg-verse-surface/80 border border-verse-border text-verse-slate hover:text-verse-ivory transition-colors"
            title="Flip Board Orientation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Waiting State: Clean Instant Actions */}
      {gameState.status === 'waiting' && !isSoloMode && (
        <div className="p-4 rounded-xl bg-verse-card border border-verse-border flex flex-col sm:flex-row items-center justify-between gap-3 shadow-card">
          <div className="text-left">
            <h3 className="text-sm font-semibold text-verse-ivory">Waiting for opponent to connect</h3>
            <p className="text-xs text-verse-slate mt-0.5">
              Share the invite link with a friend or play immediately against computer.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => handleStartBotMatch('Grandmaster')}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-lg bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Play vs Bot</span>
            </button>
            <button
              onClick={handleEnableSolo}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-lg bg-verse-surface hover:bg-verse-surface/80 border border-verse-border text-xs font-medium text-verse-ivory flex items-center justify-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 text-verse-slate" />
              <span>Solo Practice</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Arena Layout: Board Center + Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left & Center Column: Opponent Card + Chessboard + Player Card */}
        <div className="lg:col-span-8 flex flex-col items-center gap-2.5">
          {/* Top Player Card (Opponent or Black) */}
          <div className="w-full max-w-[460px] flex items-center justify-between p-2.5 rounded-xl bg-verse-card border border-verse-border shadow-card">
            <div className="flex items-center gap-2.5">
              <PlayerAvatar
                avatar={topPlayer?.avatar || (isSoloMode ? 'avatar-2' : 'avatar-6')}
                size="md"
                isOnline={true}
              />
              <div className="text-left">
                <span className="text-sm font-semibold text-verse-ivory block leading-tight">
                  {topPlayer?.username || (isSoloMode ? 'Black (Solo)' : gameState.status === 'waiting' ? 'Waiting...' : 'Opponent')}
                </span>
                <RatingBadge rating={topPlayer?.rating || 1200} size="sm" />
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {isTopBlack ? capturedCalc.renderBlackCaptured : capturedCalc.renderWhiteCaptured}
              <ChessClock
                timeLeftMs={topTime}
                isActive={gameState.status === 'active' && isTopTurn && !isSoloMode}
                playerColor={isTopBlack ? 'black' : 'white'}
              />
            </div>
          </div>

          {/* Interactive Chessboard */}
          <div className="w-full flex justify-center">
            <ChessBoardArena
              fen={gameState.fen}
              boardOrientation={boardOrientation}
              isInteractive={isInteractive}
              onMove={handleMoveSubmit}
              lastMove={lastMove}
              inCheck={gameState.inCheck}
              boardTheme={user?.preferences?.boardTheme || 'emerald'}
            />
          </div>

          {/* Bottom Player Card (User or White) */}
          <div className="w-full max-w-[460px] flex items-center justify-between p-2.5 rounded-xl bg-verse-card border border-verse-border shadow-card">
            <div className="flex items-center gap-2.5">
              <PlayerAvatar
                avatar={bottomPlayer?.avatar || user?.avatar || 'avatar-1'}
                size="md"
                isOnline={true}
              />
              <div className="text-left">
                <span className="text-sm font-semibold text-verse-ivory block leading-tight">
                  {bottomPlayer?.username || user?.username || 'White'}
                </span>
                <RatingBadge rating={bottomPlayer?.rating || user?.rating || 1200} size="sm" />
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {!isTopBlack ? capturedCalc.renderBlackCaptured : capturedCalc.renderWhiteCaptured}
              <ChessClock
                timeLeftMs={bottomTime}
                isActive={gameState.status === 'active' && isBottomTurn && !isSoloMode}
                playerColor={!isTopBlack ? 'black' : 'white'}
              />
            </div>
          </div>

          {/* Game Action Buttons for Players */}
          {gameState.status === 'active' && !isSoloMode && (
            <div className="w-full max-w-[460px] grid grid-cols-2 gap-2 mt-0.5">
              <button
                onClick={handleOfferDraw}
                disabled={!!gameState.drawOfferedBy}
                className="py-2 px-3 rounded-lg bg-verse-surface hover:bg-verse-surface/80 border border-verse-border text-verse-ivory text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
              >
                <Handshake className="w-3.5 h-3.5 text-verse-gold" />
                <span>Offer Draw</span>
              </button>

              <button
                onClick={() => setShowResignConfirm(true)}
                className="py-2 px-3 rounded-lg bg-verse-surface hover:bg-rose-950/20 border border-verse-border hover:border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Resign Match</span>
              </button>
            </div>
          )}

          {/* Draw Offered Action Banner */}
          {gameState.drawOfferedBy && gameState.drawOfferedBy !== (user?.id || user?._id) && (
            <div className="w-full max-w-[440px] sm:max-w-[460px] md:max-w-[480px] p-3 rounded-2xl bg-verse-gold/15 border border-verse-gold/40 flex items-center justify-between text-xs animate-scale-in">
              <span className="text-verse-ivory font-semibold">Opponent offered a draw. Accept?</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleRespondDraw(true)}
                  className="px-3 py-1 rounded-xl bg-verse-emerald text-verse-navy font-bold hover:bg-verse-emeraldDark"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleRespondDraw(false)}
                  className="px-3 py-1 rounded-xl bg-verse-surface text-verse-slate hover:text-verse-ivory"
                >
                  Decline
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Tabbed Panel (Move History & In-Game Chat) */}
        <div className="lg:col-span-4 flex flex-col h-[520px] lg:h-[580px]">
          {/* Tab Selector */}
          <div className="flex rounded-2xl bg-verse-surface p-1 mb-2 border border-verse-border">
            <button
              onClick={() => setActiveTab('moves')}
              className={`flex-1 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'moves'
                  ? 'bg-verse-card text-verse-emerald shadow-sm'
                  : 'text-verse-slate hover:text-verse-ivory'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>Moves ({gameState.moves.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'chat'
                  ? 'bg-verse-card text-verse-emerald shadow-sm'
                  : 'text-verse-slate hover:text-verse-ivory'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Live Chat</span>
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 min-h-0">
            {activeTab === 'moves' ? (
              <MoveHistory moves={gameState.moves} pgn={gameState.pgn} />
            ) : (
              <GameChat socket={socket} gameId={gameId} currentUser={user} />
            )}
          </div>
        </div>
      </div>

      {/* Resign Confirmation Dialog */}
      {showResignConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-verse-card border border-verse-border rounded-3xl p-6 max-w-xs w-full text-center shadow-glass">
            <Flag className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-verse-ivory mb-1">Resign this match?</h3>
            <p className="text-xs text-verse-slate mb-5">
              This will immediately award victory to your opponent and adjust your Elo rating.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setShowResignConfirm(false)}
                className="py-2.5 rounded-xl bg-verse-surface text-verse-ivory font-semibold text-xs"
              >
                Continue
              </button>
              <button
                onClick={handleResign}
                className="py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs"
              >
                Yes, Resign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      <GameResultModal
        isOpen={gameOverModal.isOpen}
        result={gameOverModal.result}
        terminationReason={gameOverModal.terminationReason}
        ratingChanges={gameOverModal.ratingChanges}
        playerColor={playerColor}
        onRematch={handleRematchRequest}
        onAnalyze={() => navigate(`/analysis/${gameId}`)}
        onClose={() => setGameOverModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
