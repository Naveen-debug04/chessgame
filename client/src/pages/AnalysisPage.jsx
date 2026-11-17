import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Chess } from 'chess.js';
import { api } from '../services/api';
import ChessBoardArena from '../components/chess/ChessBoardArena';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RotateCcw,
  Sparkles,
  Copy,
  Check,
  Play,
  Share2
} from 'lucide-react';
import soundService from '../services/sound';

export default function AnalysisPage() {
  const { id: gameId } = useParams();

  const [chess, setChess] = useState(() => new Chess());
  const [fen, setFen] = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const [movesList, setMovesList] = useState([]); // array of moves
  const [currentMoveIndex, setCurrentMoveIndex] = useState(-1);
  const [boardOrientation, setBoardOrientation] = useState('white');
  const [gameInfo, setGameInfo] = useState(null);
  const [copiedFen, setCopiedFen] = useState(false);

  // Load replay if gameId is present
  useEffect(() => {
    if (!gameId) return;

    async function loadReplay() {
      try {
        const res = await api.getAnalysis(gameId);
        if (res.analysis) {
          setGameInfo(res.analysis);
          if (res.analysis.moves && res.analysis.moves.length > 0) {
            setMovesList(res.analysis.moves);
            // Replay from beginning
            const replayEngine = new Chess();
            res.analysis.moves.forEach((m) => {
              replayEngine.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
            });
            setChess(replayEngine);
            setFen(replayEngine.fen());
            setCurrentMoveIndex(res.analysis.moves.length - 1);
          }
        }
      } catch (err) {
        console.warn('Failed to load analysis game:', err);
      }
    }
    loadReplay();
  }, [gameId]);

  // Jump to specific move index
  const goToMove = (index) => {
    const replayEngine = new Chess();
    for (let i = 0; i <= index; i++) {
      if (movesList[i]) {
        replayEngine.move({
          from: movesList[i].from,
          to: movesList[i].to,
          promotion: movesList[i].promotion || 'q'
        });
      }
    }
    setChess(replayEngine);
    setFen(replayEngine.fen());
    setCurrentMoveIndex(index);
    soundService.playMove();
  };

  const handleNext = () => {
    if (currentMoveIndex < movesList.length - 1) {
      goToMove(currentMoveIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentMoveIndex >= 0) {
      goToMove(currentMoveIndex - 1);
    }
  };

  const handleFirst = () => {
    goToMove(-1);
  };

  const handleLast = () => {
    goToMove(movesList.length - 1);
  };

  // Allow manual local moves during practice
  const handleManualMove = (moveData) => {
    try {
      const c = new Chess(fen);
      const res = c.move({ from: moveData.from, to: moveData.to, promotion: moveData.promotion || 'q' });
      if (res) {
        setChess(c);
        setFen(c.fen());
        setMovesList((prev) => [
          ...prev.slice(0, currentMoveIndex + 1),
          { from: res.from, to: res.to, san: res.san, piece: res.piece, color: res.color }
        ]);
        setCurrentMoveIndex((prev) => prev + 1);
      }
    } catch (e) {
      // invalid move
    }
  };

  const resetBoard = () => {
    const fresh = new Chess();
    setChess(fresh);
    setFen(fresh.fen());
    setMovesList([]);
    setCurrentMoveIndex(-1);
  };

  const copyCurrentFen = () => {
    navigator.clipboard.writeText(fen);
    setCopiedFen(true);
    setTimeout(() => setCopiedFen(false), 2000);
  };

  const flipOrientation = () => {
    setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'));
  };

  // Group moves into numbered pairs
  const movePairs = [];
  for (let i = 0; i < movesList.length; i += 2) {
    movePairs.push({
      num: Math.floor(i / 2) + 1,
      white: { move: movesList[i], index: i },
      black: movesList[i + 1] ? { move: movesList[i + 1], index: i + 1 } : null
    });
  }

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto pb-12 animate-fade-in">
      <div className="flex flex-col gap-1">
        <div className="inline-flex items-center gap-2 text-verse-emerald text-xs font-mono font-bold uppercase tracking-wider">
          <Sparkles className="w-4 h-4" />
          <span>Post-Game Analysis & Interactive Study</span>
        </div>
        <h1 className="text-3xl font-black text-verse-ivory">
          {gameInfo ? `Review: ${gameInfo.whitePlayer?.username} vs ${gameInfo.blackPlayer?.username}` : 'Game Analysis & Sandbox'}
        </h1>
        <p className="text-xs text-verse-slate">
          Step through moves, test alternative paths, and verify engine-level tactical positions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Board View */}
        <div className="lg:col-span-8 flex flex-col items-center gap-4">
          <ChessBoardArena
            fen={fen}
            boardOrientation={boardOrientation}
            isInteractive={true}
            onMove={handleManualMove}
            inCheck={chess.inCheck()}
            boardTheme="emerald"
          />

          {/* Stepper Controls Bar */}
          <div className="w-full max-w-[440px] sm:max-w-[460px] md:max-w-[480px] p-2.5 sm:p-3 rounded-2xl bg-verse-card border border-verse-border shadow-md flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleFirst}
                disabled={currentMoveIndex === -1}
                className="p-2 rounded-xl bg-verse-surface hover:bg-verse-surface/80 text-verse-slate hover:text-verse-ivory disabled:opacity-30 transition-colors"
                title="First Move"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handlePrev}
                disabled={currentMoveIndex === -1}
                className="p-2 rounded-xl bg-verse-surface hover:bg-verse-surface/80 text-verse-slate hover:text-verse-ivory disabled:opacity-30 transition-colors"
                title="Previous Move"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNext}
                disabled={currentMoveIndex >= movesList.length - 1}
                className="p-2 rounded-xl bg-verse-surface hover:bg-verse-surface/80 text-verse-slate hover:text-verse-ivory disabled:opacity-30 transition-colors"
                title="Next Move"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={handleLast}
                disabled={currentMoveIndex >= movesList.length - 1}
                className="p-2 rounded-xl bg-verse-surface hover:bg-verse-surface/80 text-verse-slate hover:text-verse-ivory disabled:opacity-30 transition-colors"
                title="Last Move"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>

            <div className="font-mono text-xs font-bold text-verse-slate">
              {currentMoveIndex + 1} / {movesList.length} Moves
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={flipOrientation}
                className="p-2 rounded-xl bg-verse-surface hover:bg-verse-surface/80 text-verse-slate hover:text-verse-ivory transition-colors"
                title="Flip Board"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={resetBoard}
                className="px-3 py-1.5 rounded-xl bg-verse-surface hover:bg-rose-500/15 border border-verse-border hover:border-rose-500/30 text-rose-400 font-semibold text-xs transition-colors"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Moves Tree & Position Details */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="p-4 rounded-3xl bg-verse-card border border-verse-border shadow-md flex flex-col h-[480px]">
            <div className="flex items-center justify-between pb-3 border-b border-verse-border mb-2">
              <span className="text-xs font-mono font-bold uppercase text-verse-slate">Move List</span>
              <button
                onClick={copyCurrentFen}
                className="text-[10px] font-mono text-verse-slate hover:text-verse-emerald flex items-center gap-1"
                title="Copy FEN String"
              >
                {copiedFen ? <Check className="w-3.5 h-3.5 text-verse-emerald" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedFen ? 'Copied' : 'FEN'}</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 font-mono text-xs p-1">
              {movePairs.length === 0 ? (
                <div className="h-full flex items-center justify-center text-verse-slate/60 text-xs italic">
                  Make a move on the board to begin analysis.
                </div>
              ) : (
                movePairs.map((pair, pIdx) => (
                  <div key={pIdx} className="grid grid-cols-7 py-1 px-2 rounded-lg hover:bg-verse-surface/50">
                    <span className="col-span-1 text-verse-slate/60 font-semibold">{pair.num}.</span>
                    <button
                      onClick={() => goToMove(pair.white.index)}
                      className={`col-span-3 text-left px-1.5 py-0.5 rounded ${
                        currentMoveIndex === pair.white.index
                          ? 'bg-verse-emerald text-verse-navy font-bold'
                          : 'text-verse-ivory hover:text-verse-emerald'
                      }`}
                    >
                      {pair.white.move.san}
                    </button>
                    {pair.black ? (
                      <button
                        onClick={() => goToMove(pair.black.index)}
                        className={`col-span-3 text-left px-1.5 py-0.5 rounded ${
                          currentMoveIndex === pair.black.index
                            ? 'bg-verse-emerald text-verse-navy font-bold'
                            : 'text-verse-ivory/80 hover:text-verse-emerald'
                        }`}
                      >
                        {pair.black.move.san}
                      </button>
                    ) : (
                      <span className="col-span-3" />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
