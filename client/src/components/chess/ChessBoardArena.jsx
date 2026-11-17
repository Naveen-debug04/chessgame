import React, { useState, useEffect, useCallback } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import PromotionModal from './PromotionModal';
import soundService from '../../services/sound';

export default function ChessBoardArena({
  fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  boardOrientation = 'white',
  isInteractive = true,
  onMove,
  lastMove = null,
  inCheck = false,
  boardTheme = 'emerald'
}) {
  const [game, setGame] = useState(() => new Chess(fen));
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [pendingPromotion, setPendingPromotion] = useState(null); // { from, to }

  // Synchronize internal chess state when external FEN changes
  useEffect(() => {
    try {
      const newGame = new Chess(fen);
      setGame(newGame);
    } catch (e) {
      console.warn('Invalid FEN updated:', fen);
    }
  }, [fen]);

  const getCustomSquareStyles = useCallback(() => {
    const styles = {};

    // 1. Highlight Last Move
    if (lastMove?.from && lastMove?.to) {
      styles[lastMove.from] = { backgroundColor: 'rgba(55, 214, 160, 0.25)' };
      styles[lastMove.to] = { backgroundColor: 'rgba(55, 214, 160, 0.35)' };
    }

    // 2. Selected Square
    if (selectedSquare) {
      styles[selectedSquare] = { backgroundColor: 'rgba(55, 214, 160, 0.5)' };
    }

    // 3. Legal Destination Dots & Captures
    legalMoves.forEach((move) => {
      const isCapture = move.captured || move.flags.includes('c') || move.flags.includes('e');
      styles[move.to] = {
        background: isCapture
          ? 'radial-gradient(circle, rgba(239, 68, 68, 0.5) 0%, rgba(239, 68, 68, 0.3) 60%, transparent 70%)'
          : 'radial-gradient(circle, rgba(55, 214, 160, 0.6) 25%, transparent 26%)',
        borderRadius: isCapture ? '50%' : '0'
      };
    });

    // 4. King in check highlight
    if (inCheck) {
      const turn = game.turn();
      const board = game.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = board[r][c];
          if (piece && piece.type === 'k' && piece.color === turn) {
            const square = `${String.fromCharCode(97 + c)}${8 - r}`;
            styles[square] = {
              background: 'radial-gradient(circle, rgba(239, 68, 68, 0.8) 0%, rgba(239, 68, 68, 0.3) 70%, transparent 100%)'
            };
          }
        }
      }
    }

    return styles;
  }, [selectedSquare, legalMoves, lastMove, inCheck, game]);

  // Handle move validation and submission
  const executeMove = (sourceSquare, targetSquare, promotion = 'q') => {
    if (!isInteractive) return false;
    if (!sourceSquare || !targetSquare) return false;

    try {
      const cloned = new Chess(game.fen());
      const move = cloned.move({
        from: sourceSquare,
        to: targetSquare,
        promotion
      });

      if (move) {
        // Play sound effect
        if (cloned.inCheck()) {
          soundService.playCheck();
        } else if (move.captured) {
          soundService.playCapture();
        } else {
          soundService.playMove();
        }

        const newFen = cloned.fen();
        // Immediately update local chess engine
        setGame(cloned);

        // Notify parent/server
        if (onMove) {
          onMove({
            from: sourceSquare,
            to: targetSquare,
            promotion,
            san: move.san,
            newFen
          });
        }

        setSelectedSquare(null);
        setLegalMoves([]);
        return true;
      }
    } catch (err) {
      return false;
    }

    return false;
  };

  // Drag-and-drop drop handler supporting BOTH react-chessboard v4 and v5 signatures
  const onPieceDrop = (arg1, arg2, arg3) => {
    if (!isInteractive) return false;

    let sourceSquare, targetSquare;
    if (typeof arg1 === 'object' && arg1 !== null && ('sourceSquare' in arg1 || 'targetSquare' in arg1)) {
      sourceSquare = arg1.sourceSquare;
      targetSquare = arg1.targetSquare;
    } else {
      sourceSquare = arg1;
      targetSquare = arg2;
    }

    if (!sourceSquare || !targetSquare) return false;

    // Check if it's a promotion
    const piece = game.get(sourceSquare);
    const isPawn = piece && piece.type === 'p';
    const isPromotionRank = (piece?.color === 'w' && targetSquare[1] === '8') || (piece?.color === 'b' && targetSquare[1] === '1');

    if (isPawn && isPromotionRank) {
      // Check if move is legal
      const legal = game.moves({ square: sourceSquare, verbose: true }).some(m => m.to === targetSquare);
      if (legal) {
        setPendingPromotion({ from: sourceSquare, to: targetSquare });
        return true;
      }
      return false;
    }

    return executeMove(sourceSquare, targetSquare);
  };

  // Unified square or piece click handler
  const handleSquareClick = useCallback(
    (arg1) => {
      if (!isInteractive) return;

      let square;
      if (typeof arg1 === 'object' && arg1 !== null) {
        square = arg1.square || arg1.position || arg1.targetSquare || arg1.sourceSquare;
      } else if (typeof arg1 === 'string') {
        square = arg1;
      }

      if (!square || typeof square !== 'string') return;

      if (!selectedSquare) {
        const piece = game.get(square);
        if (piece && piece.color === game.turn()) {
          setSelectedSquare(square);
          const moves = game.moves({ square, verbose: true });
          setLegalMoves(moves);
        }
      } else {
        if (selectedSquare === square) {
          setSelectedSquare(null);
          setLegalMoves([]);
          return;
        }

        // Check if target square is a legal destination
        const isLegal = legalMoves.some((m) => m.to === square);
        if (isLegal) {
          const piece = game.get(selectedSquare);
          const isPawn = piece && piece.type === 'p';
          const isPromotionRank =
            (piece?.color === 'w' && square[1] === '8') ||
            (piece?.color === 'b' && square[1] === '1');

          if (isPawn && isPromotionRank) {
            setPendingPromotion({ from: selectedSquare, to: square });
            setSelectedSquare(null);
            setLegalMoves([]);
            return;
          }

          executeMove(selectedSquare, square);
        } else {
          // Or select a different piece of the same color
          const piece = game.get(square);
          if (piece && piece.color === game.turn()) {
            setSelectedSquare(square);
            const moves = game.moves({ square, verbose: true });
            setLegalMoves(moves);
          } else {
            setSelectedSquare(null);
            setLegalMoves([]);
          }
        }
      }
    },
    [isInteractive, selectedSquare, legalMoves, game]
  );

  const handlePromotionSelect = (promotionPiece) => {
    if (pendingPromotion) {
      executeMove(pendingPromotion.from, pendingPromotion.to, promotionPiece);
      setPendingPromotion(null);
    }
  };

  // Harmonious theme color schemes for CHESSVERSE
  const customBoardThemes = {
    emerald: {
      lightSquareStyle: { backgroundColor: '#ECEED2' },
      darkSquareStyle: { backgroundColor: '#769656' }
    },
    midnight: {
      lightSquareStyle: { backgroundColor: '#CAD5E2' },
      darkSquareStyle: { backgroundColor: '#2B3856' }
    },
    classic: {
      lightSquareStyle: { backgroundColor: '#F0D9B5' },
      darkSquareStyle: { backgroundColor: '#B58863' }
    }
  };

  const activeTheme = customBoardThemes[boardTheme] || customBoardThemes.emerald;
  const squareStyles = getCustomSquareStyles();

  const boardOptions = {
    position: game.fen(),
    boardOrientation,
    onPieceDrop,
    onSquareClick: handleSquareClick,
    onPieceClick: handleSquareClick,
    squareStyles,
    darkSquareStyle: activeTheme.darkSquareStyle,
    lightSquareStyle: activeTheme.lightSquareStyle,
    animationDurationInMs: 180,
    allowDragging: isInteractive,
    showNotation: true
  };

  return (
    <div className="relative w-full max-w-[440px] sm:max-w-[460px] md:max-w-[480px] aspect-square mx-auto rounded-2xl overflow-hidden shadow-2xl border-4 border-verse-card bg-verse-card">
      <Chessboard
        options={boardOptions}
        position={game.fen()}
        boardOrientation={boardOrientation}
        onPieceDrop={onPieceDrop}
        onSquareClick={handleSquareClick}
        onPieceClick={handleSquareClick}
        squareStyles={squareStyles}
        customSquareStyles={squareStyles}
        darkSquareStyle={activeTheme.darkSquareStyle}
        customDarkSquareStyle={activeTheme.darkSquareStyle}
        lightSquareStyle={activeTheme.lightSquareStyle}
        customLightSquareStyle={activeTheme.lightSquareStyle}
        animationDurationInMs={180}
        animationDuration={180}
        allowDragging={isInteractive}
        arePiecesDraggable={isInteractive}
      />

      <PromotionModal
        isOpen={!!pendingPromotion}
        color={game.turn()}
        onSelect={handlePromotionSelect}
      />
    </div>
  );
}
