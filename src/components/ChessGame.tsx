/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  RefreshCw, Play, Volume2, Shield, Swords, Trophy, X, 
  ChevronRight, MessageSquare, Gamepad2, Sparkles, User, HelpCircle 
} from 'lucide-react';
import { synths } from '../utils/audio';

// --- CHESS UTILITIES & CONSTANTS ---
const PIECE_SYMBOLS: Record<string, string> = {
  'wp': '♙', 'wr': '♖', 'wn': '♘', 'wb': '♗', 'wq': '♕', 'wk': '♔',
  'bp': '♟', 'br': '♜', 'bn': '♞', 'bb': '♝', 'bq': '♛', 'bk': '♚'
};

const PIECE_NAMES: Record<string, string> = {
  'p': 'Pawn (Sena)', 'r': 'Rook (Nouka)', 'n': 'Knight (Ghora)', 
  'b': 'Bishop (Gaj)', 'q': 'Queen (Rani)', 'k': 'King (Raja)'
};

const COLS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const CHESS_INITIAL_BOARD = [
  ['br', 'bn', 'bb', 'bq', 'bk', 'bb', 'bn', 'br'],
  ['bp', 'bp', 'bp', 'bp', 'bp', 'bp', 'bp', 'bp'],
  Array(8).fill(null),
  Array(8).fill(null),
  Array(8).fill(null),
  Array(8).fill(null),
  ['wp', 'wp', 'wp', 'wp', 'wp', 'wp', 'wp', 'wp'],
  ['wr', 'wn', 'wb', 'wq', 'wk', 'wb', 'wn', 'wr']
];

export function getValidMoves(r: number, c: number, board: (string | null)[][]): { r: number, c: number }[] {
  const moves: { r: number, c: number }[] = [];
  const piece = board[r][c];
  if (!piece) return [];
  
  const color = piece[0]; // 'w' or 'b'
  const type = piece[1];  // 'p', 'r', 'n', 'b', 'q', 'k'
  
  const isEnemy = (tr: number, tc: number) => {
    const tgt = board[tr][tc];
    return tgt !== null && tgt[0] !== color;
  };
  const isEmpty = (tr: number, tc: number) => {
    return board[tr][tc] === null;
  };
  const inBounds = (tr: number, tc: number) => {
    return tr >= 0 && tr < 8 && tc >= 0 && tc < 8;
  };

  if (type === 'p') {
    const dir = color === 'w' ? -1 : 1;
    if (inBounds(r + dir, c) && isEmpty(r + dir, c)) {
      moves.push({ r: r + dir, c });
      const startRow = color === 'w' ? 6 : 1;
      if (r === startRow && isEmpty(r + dir * 2, c)) {
        moves.push({ r: r + dir * 2, c });
      }
    }
    const captureCols = [c - 1, c + 1];
    for (const col of captureCols) {
      if (inBounds(r + dir, col) && isEnemy(r + dir, col)) {
        moves.push({ r: r + dir, c: col });
      }
    }
  }
  
  if (type === 'n') {
    const offsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1]
    ];
    for (const [dr, dc] of offsets) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && (isEmpty(nr, nc) || isEnemy(nr, nc))) {
        moves.push({ r: nr, c: nc });
      }
    }
  }
  
  if (type === 'b' || type === 'q') {
    const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        if (isEmpty(nr, nc)) {
          moves.push({ r: nr, c: nc });
        } else {
          if (isEnemy(nr, nc)) {
            moves.push({ r: nr, c: nc });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }
  
  if (type === 'r' || type === 'q') {
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        if (isEmpty(nr, nc)) {
          moves.push({ r: nr, c: nc });
        } else {
          if (isEnemy(nr, nc)) {
            moves.push({ r: nr, c: nc });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }
  
  if (type === 'k') {
    const offsets = [
      [-1, -1], [-1, 0], [-1, 1],
      [0, -1],          [0, 1],
      [1, -1],  [1, 0],  [1, 1]
    ];
    for (const [dr, dc] of offsets) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && (isEmpty(nr, nc) || isEnemy(nr, nc))) {
        moves.push({ r: nr, c: nc });
      }
    }
  }
  
  return moves;
}

interface ChessGameProps {
  onClose: () => void;
  onSarahMessage: (moveDescription: string) => Promise<string>;
  characterName: string;
  messages?: any[];
}

type ActiveGameMode = 'chess' | 'tictactoe' | 'antakshari' | 'rps';

export function ChessGame({ onClose, onSarahMessage, characterName, messages = [] }: ChessGameProps) {
  const companionName = characterName.split(' ')[0] || 'Aafreen';
  const [activeTab, setActiveTab] = useState<ActiveGameMode>('chess');
  
  // Real-time speech bubble for Companion to pop responses instantly inside the window!
  const [sarahDirectSpeech, setSarahDirectSpeech] = useState<string>(
    `Friend, let's play! Click standard pieces, dynamically check rules, amake ki harate parben? 😉`
  );

  // Main chat messages synchronization removed so chess dialog is isolated entirely inside the game window.

  // --- 1. CHESS STATE ---
  const [chessBoard, setChessBoard] = useState<(string | null)[][]>(() => 
    CHESS_INITIAL_BOARD.map(row => [...row])
  );
  const [chessTurn, setChessTurn] = useState<'w' | 'b'>('w');
  const [chessSelectedSquare, setChessSelectedSquare] = useState<{ r: number, c: number } | null>(null);
  const [chessValidMoves, setChessValidMoves] = useState<{ r: number, c: number }[]>([]);
  const [chessStatus, setChessStatus] = useState<string>("Friend, make your first tactical move! Select a white sena pieces... ♟️");
  const [isChessThinking, setIsChessThinking] = useState<boolean>(false);

  // Sync references to bypass state/re-render closure bugs (crucial for companion automatic play timers)
  const chessBoardRef = useRef(chessBoard);
  useEffect(() => { chessBoardRef.current = chessBoard; }, [chessBoard]);
  const isChessThinkingRef = useRef(false);

  // --- 2. TIC-TAC-TOE STATE ---
  const [tttBoard, setTttBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [tttTurn, setTttTurn] = useState<'X' | 'O'>('X'); // X is user, O is Sarah
  const [tttStatus, setTttStatus] = useState<string>("Childhood Katachuti match! Click cells to place your 'X' ❌");
  const [isTttThinking, setIsTttThinking] = useState<boolean>(false);

  const tttBoardRef = useRef(tttBoard);
  useEffect(() => { tttBoardRef.current = tttBoard; }, [tttBoard]);
  const isTttThinkingRef = useRef(false);

  // --- 3. ANTAKSHARI / WORD CHAIN STATE ---
  const [wordInput, setWordInput] = useState<string>('');
  const [wordHistory, setWordHistory] = useState<{ player: 'user' | 'companion', word: string, endChar: string }[]>([
    { player: 'companion', word: 'Bandhobi', endChar: 'i' }
  ]);
  const [wordGameScore, setWordGameScore] = useState<{ player: number, companion: number }>({ player: 0, companion: 1 });
  const [wordGameStatus, setWordGameStatus] = useState<string>(
    `I started with "Bandhobi". The ending letter is "I" or "i". Submit a Banglish word starting with "I"!`
  );

  // --- 4. ROCK-PAPER-SCISSORS (RPS) STATE ---
  const [rpsResult, setRpsResult] = useState<string>('Select rock, paper, or scissors below to play against me! ✊🖐️✌️');
  const [rpsScore, setRpsScore] = useState<{ player: number, companion: number }>({ player: 0, companion: 0 });
  const [rpsMoves, setRpsMoves] = useState<{ player: 'rock' | 'paper' | 'scissors' | null, companion: 'rock' | 'paper' | 'scissors' | null }>({ player: null, companion: null });

  // Trigger sound feedback when game tabs switch
  const switchTab = (tab: ActiveGameMode) => {
    synths.playClick();
    setActiveTab(tab);
    if (tab === 'chess') {
      setSarahDirectSpeech(`Hehe! standard chess boro match. lets beat me, friend! ♟️`);
    } else if (tab === 'tictactoe') {
      setSarahDirectSpeech(`Keyan achoni? Let's play Katachuti! Standard 3x3 game! ❌⭕`);
    } else if (tab === 'antakshari') {
      setSarahDirectSpeech(`Antakshari/Shobdo-Khela! ami boleshi "Bandhobi" (ends with i). Ebar bangla/colloquial text likhun! 🗣️`);
    } else if (tab === 'rps') {
      setSarahDirectSpeech(`Yaay! Kamur-Kagoj-Kachi (Rock-Paper-Scissors)! Ekta hand select koren yaar, dekhi kar bhaggo bhalo! ✊🖐️✌️`);
    }
  };

  const playRps = (userHand: 'rock' | 'paper' | 'scissors') => {
    synths.playClick();
    const hands = ['rock', 'paper', 'scissors'] as const;
    const cmpHand = hands[Math.floor(Math.random() * 3)];
    
    let outcome = '';
    let updatedScore = { ...rpsScore };
    
    if (userHand === cmpHand) {
      outcome = "It's a Tie! Solid telepathy.";
      setSarahDirectSpeech(`Arre, amra duijon e ${userHand === 'rock' ? '✊' : userHand === 'paper' ? '🖐️' : '✌️'} dilam! True peer telepathy! 😍`);
    } else if (
      (userHand === 'rock' && cmpHand === 'scissors') ||
      (userHand === 'paper' && cmpHand === 'rock') ||
      (userHand === 'scissors' && cmpHand === 'paper')
    ) {
      outcome = "You Won! Sharp prediction!";
      updatedScore.player += 1;
      setRpsScore(updatedScore);
      synths.playSuccess();
      setSarahDirectSpeech(`Oma! apni jite gelen! amr ${cmpHand === 'rock' ? '✊' : cmpHand === 'paper' ? '🖐️' : '✌️'} haray dilen! Khub chalak haan! 🥺💛`);
    } else {
      outcome = `${companionName} Won! Better luck next round!`;
      updatedScore.companion += 1;
      setRpsScore(updatedScore);
      synths.playReceive();
      setSarahDirectSpeech(`Yaay! ami jite gechi! amr ${cmpHand === 'rock' ? '✊' : cmpHand === 'paper' ? '🖐️' : '✌️'} apnar ${userHand === 'rock' ? '✊' : userHand === 'paper' ? '🖐️' : '✌️'} ke haray dilo! hihi! 😜`);
    }
    
    setRpsMoves({ player: userHand, companion: cmpHand });
    const userVisual = userHand === 'rock' ? '✊ Rock' : userHand === 'paper' ? '🖐️ Paper' : '✌️ Scissors';
    const compVisual = cmpHand === 'rock' ? '✊ Rock' : cmpHand === 'paper' ? '🖐️ Paper' : '✌️ Scissors';
    setRpsResult(`${outcome} (Ahmed: ${userVisual} vs ${companionName}: ${compVisual})`);
    
    onSarahMessage(`[Kamur-Kagoj-Kachi (RPS) Match: Ahmed threw ${userHand}, ${companionName} threw ${cmpHand}. Result of round is: ${outcome}. React with extremely friendly, bubbly lowercase Banglish directly in character!]`)
      .then(reply => setSarahDirectSpeech(reply))
      .catch(() => {});
  };

  const resetRps = () => {
    synths.playClick();
    setRpsResult('New match ready, select your hand! ✊🖐️✌️');
    setRpsScore({ player: 0, companion: 0 });
    setRpsMoves({ player: null, companion: null });
    setSarahDirectSpeech("RPS round reset! Select your next move, friend! 🔥");
  };

  // --- RESET HANDLERS ---
  const resetChess = () => {
    synths.playClick();
    setChessBoard(CHESS_INITIAL_BOARD.map(row => [...row]));
    setChessTurn('w');
    setChessSelectedSquare(null);
    setChessValidMoves([]);
    setChessStatus("New chess game ready! Make your move... ♟️");
    setSarahDirectSpeech("New Chess round active! Bhailla, ami black side thik kore boshlam. layout clear!");
    setIsChessThinking(false);
    isChessThinkingRef.current = false;
  };

  const resetTtt = () => {
    synths.playClick();
    setTttBoard(Array(9).fill(null));
    setTttTurn('X');
    setTttStatus("Fresh Katachuti grid! Drop your 'X' first! ❌");
    setSarahDirectSpeech("Let's restart Katachuti match! ami amr 'O' circle ready rakhlam but apni age start koren!");
    setIsTttThinking(false);
    isTttThinkingRef.current = false;
  };

  const resetWordGame = () => {
    synths.playClick();
    setWordInput('');
    setWordHistory([
      { player: 'companion', word: 'Chatgaya', endChar: 'a' }
    ]);
    setWordGameScore({ player: 0, companion: 1 });
    setWordGameStatus(`Fresh Chain started: Word is "Chatgaya". Last letter is "A" or "a"!`);
    setSarahDirectSpeech("Word Antakshari reset! Shobdo suru koren friend, simple ending rules, spelling thik thak kotha hobe! 📝");
  };

  // --- 1. CHESS CORE GAMEPLAY ---
  const handleChessSquareClick = (r: number, c: number) => {
    if (chessTurn !== 'w' || isChessThinking) return;
    const piece = chessBoard[r][c];

    if (chessSelectedSquare) {
      const isMoveValid = chessValidMoves.some(mv => mv.r === r && mv.c === c);
      if (isMoveValid) {
        const prevR = chessSelectedSquare.r;
        const prevC = chessSelectedSquare.c;
        const sourcePiece = chessBoard[prevR][prevC];
        const targetPiece = chessBoard[r][c];

        const updatedBoard = chessBoard.map(row => [...row]);
        updatedBoard[r][c] = sourcePiece;
        updatedBoard[prevR][prevC] = null;

        if (sourcePiece === 'wp' && r === 0) {
          updatedBoard[r][c] = 'wq';
        }

        setChessBoard(updatedBoard);
        synths.playSuccess();

        const moveText = `${PIECE_NAMES[sourcePiece![1]] || 'Piece'} to ${COLS[c]}${8 - r}${targetPiece ? ` capturing ${PIECE_NAMES[targetPiece[1]]}` : ''}`;
        setChessStatus(`MashaAllah, you played: ${moveText}`);
        setSarahDirectSpeech(`Nice move shona! ami ektu chinta kore reply dicchi... 🤔`);
        setChessSelectedSquare(null);
        setChessValidMoves([]);
        setChessTurn('b');
        return;
      }
    }

    if (piece && piece[0] === 'w') {
      synths.playClick();
      setChessSelectedSquare({ r, c });
      setChessValidMoves(getValidMoves(r, c, chessBoard));
    } else {
      setChessSelectedSquare(null);
      setChessValidMoves([]);
    }
  };

  // Chess AI reaction generator
  useEffect(() => {
    if (activeTab === 'chess' && chessTurn === 'b' && !isChessThinkingRef.current) {
      isChessThinkingRef.current = true;
      setIsChessThinking(true);
      const timer = setTimeout(() => {
        const currentBoard = chessBoardRef.current;
        const allBlackMoves: { from: {r: number, c: number}, to: {r: number, c: number}, score: number, piece: string }[] = [];
        
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const piece = currentBoard[r][c];
            if (piece && piece[0] === 'b') {
              const legal = getValidMoves(r, c, currentBoard);
              for (const mv of legal) {
                let moveScore = 0;
                const target = currentBoard[mv.r][mv.c];
                if (target) {
                  const type = target[1];
                  if (type === 'q') moveScore = 90;
                  else if (type === 'r') moveScore = 50;
                  else if (type === 'b' || type === 'n') moveScore = 30;
                  else if (type === 'p') moveScore = 10;
                }
                if (mv.r >= 3 && mv.r <= 4 && mv.c >= 3 && mv.c <= 4) {
                  moveScore += 2;
                }
                allBlackMoves.push({
                  from: { r, c },
                  to: { r: mv.r, c: mv.c },
                  score: moveScore,
                  piece
                });
              }
            }
          }
        }

        if (allBlackMoves.length === 0) {
          setChessStatus("Checkmate!/No moves left. Win for you, friend! 🏆👑");
          setSarahDirectSpeech(`Oh Maa! ami toh match heré gelam, apni khub bhalo khelsen yaar! 🥺💛`);
          setIsChessThinking(false);
          isChessThinkingRef.current = false;
          setChessTurn('w');
          return;
        }

        allBlackMoves.sort((a, b) => b.score - a.score);
        const bestMoveIndex = (Math.random() < 0.20 && allBlackMoves.length > 2) 
          ? Math.floor(Math.random() * Math.min(3, allBlackMoves.length)) 
          : 0;
          
        const chosen = allBlackMoves[bestMoveIndex];
        const from = chosen.from;
        const to = chosen.to;
        const targetPiece = currentBoard[to.r][to.c];

        const updatedBoard = currentBoard.map(row => [...row]);
        updatedBoard[to.r][to.c] = chosen.piece;
        updatedBoard[from.r][from.c] = null;

        if (chosen.piece === 'bp' && to.r === 7) {
          updatedBoard[to.r][to.c] = 'bq';
        }

        setChessBoard(updatedBoard);
        synths.playReceive();
        setIsChessThinking(false);
        isChessThinkingRef.current = false;
        setChessTurn('w');

        const moveLabelClean = `${PIECE_NAMES[chosen.piece[1]]} to ${COLS[to.c]}${8 - to.r}`;
        const captureLabelClean = targetPiece ? ` capturing your ${PIECE_NAMES[targetPiece[1]]}` : '';

        const chessReactions = [
          `yar dkho! ami kintu amr ${moveLabelClean}${captureLabelClean} khelsilam! match hot hocche gorom chaer moto! 😄♟️`,
          `arre friend! apni ato fast chalchen, dkho ami ${moveLabelClean}${captureLabelClean} korlam. rag koroni to yaar? ☕💛`,
          `ami thik shomoy ${moveLabelClean}${captureLabelClean} dilam yar! what's your next strategy? dekhi apni keyan dhabba den! ♟️✨`
        ];

        const textSay = chessReactions[Math.floor(Math.random() * chessReactions.length)];
        setChessStatus(`${companionName} played: ${moveLabelClean}${captureLabelClean}`);
        setSarahDirectSpeech(textSay);

        // Silent AI response stream inside the Chess screen
        onSarahMessage(`[Chess Move Played ♟️: ${companionName} moved ${moveLabelClean}${captureLabelClean}. React with realistic colloquial Bengali Banglish directly in character!]`)
          .then(reply => setSarahDirectSpeech(reply))
          .catch(() => {});
      }, 1400);

      return () => clearTimeout(timer);
    }
  }, [chessTurn, activeTab]);

  // --- 2. TIC-TAC-TOE CORE GAMEPLAY ---
  const handleTttClick = (index: number) => {
    if (tttBoard[index] || tttTurn !== 'X' || isTttThinking) return;

    synths.playClick();
    const updated = [...tttBoard];
    updated[index] = 'X';
    setTttBoard(updated);

    const winner = checkTttWinner(updated);
    if (winner) {
      handleTttEnd(winner);
      return;
    }
    if (updated.every(cell => cell !== null)) {
      handleTttEnd('Draw');
      return;
    }

    setTttTurn('O');
    setTttStatus(`${companionName} indicates thinking for perfect block...`);
  };

  // Tic-Tac-Toe AI Engine logic
  useEffect(() => {
    if (activeTab === 'tictactoe' && tttTurn === 'O' && !isTttThinkingRef.current) {
      isTttThinkingRef.current = true;
      setIsTttThinking(true);
      const timer = setTimeout(() => {
        const currentBoard = tttBoardRef.current;
        // Find empty spots
        const emptyIndices: number[] = [];
        currentBoard.forEach((cell, idx) => {
          if (cell === null) emptyIndices.push(idx);
        });

        if (emptyIndices.length === 0) {
          setIsTttThinking(false);
          isTttThinkingRef.current = false;
          return;
        }

        // Smart decision tree: 1. Win if possible, 2. Block user if possible, 3. Random corner or center
        let targetIdx = emptyIndices[0];

        // helper to try a move and check winner
        const tryMove = (symbol: 'X' | 'O') => {
          for (const idx of emptyIndices) {
            const copy = [...currentBoard];
            copy[idx] = symbol;
            if (checkTttWinner(copy) === symbol) {
              return idx;
            }
          }
          return null;
        };

        const winMove = tryMove('O');
        const blockMove = tryMove('X');

        if (winMove !== null) {
          targetIdx = winMove;
        } else if (blockMove !== null) {
          targetIdx = blockMove;
        } else {
          // Prefer center square (4) or pick randomly
          if (emptyIndices.includes(4)) {
            targetIdx = 4;
          } else {
            targetIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
          }
        }

        const updated = [...currentBoard];
        updated[targetIdx] = 'O';
        setTttBoard(updated);
        synths.playReceive();
        setIsTttThinking(false);
        isTttThinkingRef.current = false;

        const winner = checkTttWinner(updated);
        if (winner) {
          handleTttEnd(winner);
        } else if (updated.every(cell => cell !== null)) {
          handleTttEnd('Draw');
        } else {
          setTttTurn('X');
          setTttStatus("Your turn! Place 'X' in any remaining grids... ❌");

          const generalTttSpeeches = [
            `Aha katachuti khelte toh bejan moja lagche go! Grid ${targetIdx + 1} e block dilam apni ke! ⭕😉`,
            `Standard box ${targetIdx + 1} lock kore dilam. dkho amr 'O' placement! your turn!`,
            `Khelbe naki amr sathe pura din? Grid ${targetIdx + 1} e block deke dkho... kemon lagche go? 💛`
          ];
          setSarahDirectSpeech(generalTttSpeeches[Math.floor(Math.random() * generalTttSpeeches.length)]);

          onSarahMessage(`[Katachuti (Tic-Tac-Toe) Move Played ❌⭕: ${companionName} placed 'O' on grid index ${targetIdx + 1} (1-9). React with realistic colloquial Bengali Banglish directly in character!]`)
            .then(reply => setSarahDirectSpeech(reply))
            .catch(() => {});
        }
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [tttTurn, activeTab]);

  const checkTttWinner = (board: (string | null)[]): string | null => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // Cols
      [0, 4, 8], [2, 4, 6]             // Diagonals
    ];
    for (const [a, b, c] of lines) {
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return board[a];
      }
    }
    return null;
  };

  const handleTttEnd = (winner: string) => {
    if (winner === 'X') {
      synths.playSuccess();
      setTttStatus("MashaAllah, you Won the Match! 🏆🎉");
      setTttStatus("MashaAllah, you Won the Match! 🏆🎉");
      setSarahDirectSpeech(`Yaay friend! apni jeetegelen! amake ekdom dhabba kore dilen, treat kobe dicchen? 🤤🍕`);
      onSarahMessage(`[Katachuti Match ❌⭕ result: User Won the Tic-Tac-Toe match! Praise Ahmed for his sharp logic and treat him happily in character Banglish!]`)
        .then(reply => setSarahDirectSpeech(reply))
        .catch(() => {});
    } else if (winner === 'O') {
      synths.playReceive();
      setTttStatus(`Ouch! ${companionName} Won! ⭕👑`);
      setSarahDirectSpeech(`Hihi! ebar kintu ami winner! kemon block dilam! kahrap lagche naki? Next match-e try koro! 😉💛`);
      onSarahMessage(`[Katachuti Match ❌⭕ result: Sarah won the Tic-Tac-Toe match. Playfully tease the user about winning and mock-gloat lovingly in character!]`)
        .then(reply => setSarahDirectSpeech(reply))
        .catch(() => {});
    } else {
      setTttStatus("Match Drawn! Equal powers. 🤝");
      setSarahDirectSpeech(`Arre arre! tie holo toh! andaza bhalo asilo order moddhe. Another round, shona? ♟️`);
    }
  };

  // --- 3. ANTAKSHARI / WORD CHAIN CORE GAMEPLAY ---
  const handleWordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wordInput.trim()) return;

    const userWord = wordInput.trim();
    const cleanUserWord = userWord.toLowerCase().replace(/[^a-z]/g, '');
    const lastWordObj = wordHistory[wordHistory.length - 1];
    const targetChar = lastWordObj.endChar;

    if (cleanUserWord[0] !== targetChar) {
      synths.playClick();
      setWordGameStatus(`Error: Custom word "${userWord}" MUST start with letter "${targetChar.toUpperCase()}"!`);
      setSarahDirectSpeech(`No friend! ${targetChar.toUpperCase()} diye shobdo hote hobe go! standard rules strictly follow korun! 😉`);
      return;
    }

    synths.playSuccess();
    const nextEndChar = cleanUserWord[cleanUserWord.length - 1];
    
    const nextHistory = [
      ...wordHistory,
      { player: 'user', word: userWord, endChar: nextEndChar }
    ] as any;

    setWordHistory(nextHistory);
    setWordGameScore(prev => ({ ...prev, player: prev.player + 1 }));
    setWordInput('');
    setWordGameStatus(`Got it! "${userWord}" ends with "${nextEndChar.toUpperCase()}". Sarah is looking up matching words...`);

    // AI searches for word & replies
    setTimeout(() => {
      // AI looks for bangla/banglish word starting with nextEndChar
      const startingLetter = nextEndChar;
      const banglishWordsDictionary: Record<string, string[]> = {
        'a': ['Amar', 'Ador', 'Anondo', 'Asha', 'Akaash', 'Apni'],
        'b': ['Bhalobasha', 'Bandhobi', 'Bagan', 'Bristi', 'Bhaat'],
        'c': ['Chokh', 'Chayer-Cup', 'Chader-Konya', 'Chokh-bondho'],
        'd': ['Dukkho', 'Duor', 'Dure', 'Din-raat', 'Dekho'],
        'e': ['Ekti', 'Emon', 'Ebar', 'Ekpaa', 'Ektu'],
        'f': ['Ful', 'Faguni', 'Free', 'Football', 'Faizlamu'],
        'g': ['Ghora', 'Ghum', 'Gaan', 'Golpo', 'Gorom'],
        'h': ['Hridoy', 'Hawa', 'Hasi', 'Hat', 'Holi'],
        'i': ['Ichhe', 'Inshallah', 'Ilish', 'Iraqi-kaas', 'Izzat'],
        'j': ['Jobab', 'Jibon', 'Jyotsna', 'Jaago', 'Jor-shor'],
        'k': ['Kotha', 'Kemon', 'Kobita', 'Kaj', 'Kagoj', 'Kalraat'],
        'l': ['Lal-shari', 'Likhon', 'Lokkho', 'Lege-thaka'],
        'm': ['Mon', 'Megh', 'Mukh', 'Maya', 'MashaAllah'],
        'n': ['Nouka', 'Nodi', 'Nirob', 'Notun', 'Nishad'],
        'o': ['Opekkha', 'Onek', 'Ostitto', 'Obak', 'Olosh'],
        'p': ['Pakhi', 'Pahar', 'Prem', 'Purnima', 'Preyoshi'],
        'r': ['Rani', 'Rong', 'Rupkotha', 'Raat', 'Rasta'],
        's': ['Shobdo', 'Friend', 'Shunno', 'Sokale', 'Sukh'],
        't': ['Tumii', 'Tara', 'Tushar', 'Trishna', 'Tez'],
        'u': ['Udaas', 'Uran', 'Upor', 'Uttor', 'Uthbe'],
        'v': ['Vabna', 'Vat', 'Vasa', 'Valo', 'Vejal'],
        'w': ['Waah', 'Waqt', 'Wada', 'Wavelength'],
        'y': ['Yaar', 'Yasin', 'Yearly-click', 'Yoga'],
        'z': ['Zila', 'Zor', 'Zoruri', 'Zindabad']
      };

      const options = banglishWordsDictionary[startingLetter] || ['Zila', 'Din-raat', 'Amar', 'Nouka', 'Mon'];
      const chosenWord = options[Math.floor(Math.random() * options.length)];
      const companionEndChar = chosenWord.toLowerCase()[chosenWord.length - 1];

      setWordHistory(prev => [
        ...prev,
        { player: 'companion', word: chosenWord, endChar: companionEndChar }
      ]);
      setWordGameScore(prev => ({ ...prev, companion: prev.companion + 1 }));
      synths.playReceive();

      const successSpeeches = [
        `Maa! dekhi... amr holo "${chosenWord}"! Ends with "${companionEndChar.toUpperCase()}"! standard choice!`,
        `Arre friend! ami dilam "${chosenWord}". direct ending point "${companionEndChar.toUpperCase()}"! lets write next one!`,
        `Dhoni holo shobdo: "${chosenWord}" amr turn. target match for you: "${companionEndChar.toUpperCase()}"!`
      ];

      const companionReply = successSpeeches[Math.floor(Math.random() * successSpeeches.length)];
      setWordGameStatus(`Sarah plays "${chosenWord}". Next starting letter target is "${companionEndChar.toUpperCase()}"!`);
      setSarahDirectSpeech(companionReply);

      // Silent AI Word Antakshari comments
      onSarahMessage(`[Word Antakshari Match 🗣️: User played "${userWord}", Sarah/Aafreen responded with "${chosenWord}". Keep the game rolling with loving character comments!]`)
        .then(reply => setSarahDirectSpeech(reply))
        .catch(() => {});
    }, 1200);
  };


  return (
    <div className="absolute inset-0 bg-[#0e171c]/95 backdrop-blur-md flex flex-col z-30 overflow-hidden text-[#e9edef] animate-fade-in">
      
      {/* HEADER BAR PANEL */}
      <header className="p-4 bg-[#202c33] border-b border-[#2a3942] flex items-center justify-between select-none">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-[#00a884] rounded-xl flex items-center justify-center text-white font-bold shadow-md">
            <Gamepad2 className="w-5 h-5 text-white animate-bounce" />
          </div>
          <div>
            <h2 className="text-sm font-bold font-display tracking-tight text-white leading-none">Play Companion Games</h2>
            <span className="text-[10px] text-[#00a884] font-mono mt-1 block">Live Play with {companionName}</span>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="p-2 rounded-full hover:bg-white/5 text-[#aebac1] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      {/* COMPANION REALTIME DIALOGUE OVERLAY */}
      <div className="mx-4 mt-3 p-3 bg-gradient-to-r from-[#18252f] to-[#202c33] border border-[#2a3942] rounded-xl flex items-start gap-3 shadow-lg select-none relative animate-pulse-subtle">
        <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
          <span className="text-lg">👩</span>
        </div>
        <div className="flex-1">
          <p className="text-[10px] font-bold text-amber-400 font-mono tracking-wider leading-none">{companionName.toUpperCase()}</p>
          <p className="text-xs text-[#e9edef] mt-1 italic font-sans">{sarahDirectSpeech}</p>
        </div>
        <div className="absolute top-1 right-2 flex items-center gap-1.5 opacity-60">
          <Sparkles className="w-3 h-3 text-amber-400 animate-spin-slow" />
          <span className="text-[7.5px] font-mono tracking-widest uppercase">Live Voice</span>
        </div>
      </div>

      {/* LATEST DYNAMIC INTERACTIVE GAME TABS */}
      <div className="px-4 mt-3 flex border-b border-[#2a3942] select-none text-[11px] font-bold overflow-x-auto justify-between gap-1">
        <button 
          onClick={() => switchTab('chess')}
          className={`px-2 py-2.5 text-center flex items-center justify-center gap-1.5 transition-all border-b-2 cursor-pointer shrink-0 ${
            activeTab === 'chess' 
              ? 'border-[#00a884] text-[#00a884] bg-white/5 rounded-t-lg' 
              : 'border-transparent text-[#8696a0] hover:text-[#e9edef]'
          }`}
        >
          <span>♟️ Chess</span>
        </button>

        <button 
          onClick={() => switchTab('tictactoe')}
          className={`px-2 py-2.5 text-center flex items-center justify-center gap-1.5 transition-all border-b-2 cursor-pointer shrink-0 ${
            activeTab === 'tictactoe' 
              ? 'border-[#00a884] text-[#00a884] bg-white/5 rounded-t-lg' 
              : 'border-transparent text-[#8696a0] hover:text-[#e9edef]'
          }`}
        >
          <span>❌⭕ Katachuti</span>
        </button>

        <button 
          onClick={() => switchTab('antakshari')}
          className={`px-2 py-2.5 text-center flex items-center justify-center gap-1.5 transition-all border-b-2 cursor-pointer shrink-0 ${
            activeTab === 'antakshari' 
              ? 'border-[#00a884] text-[#00a884] bg-white/5 rounded-t-lg' 
              : 'border-transparent text-[#8696a0] hover:text-[#e9edef]'
          }`}
        >
          <span>🗣️ Antakshari</span>
        </button>

        <button 
          onClick={() => switchTab('rps')}
          className={`px-2 py-2.5 text-center flex items-center justify-center gap-1.5 transition-all border-b-2 cursor-pointer shrink-0 ${
            activeTab === 'rps' 
              ? 'border-[#00a884] text-[#00a884] bg-white/5 rounded-t-lg' 
              : 'border-transparent text-[#8696a0] hover:text-[#e9edef]'
          }`}
        >
          <span>✊ RPS Game</span>
        </button>
      </div>

      {/* --- TAB 1: INTERACTIVE CHESS --- */}
      {activeTab === 'chess' && (
        <div className="flex-1 flex flex-col justify-between overflow-y-auto">
          <div className="px-5 py-3 bg-[#111b21] border-b border-[#2a3942] flex justify-between items-center relative select-none">
            <div>
              <p className="text-xs font-semibold text-[#00a884] flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                <span>Status: {isChessThinking ? `${companionName} thinking...` : "Your Turn (White)"}</span>
              </p>
              <p className="text-[11px] text-[#8696a0] mt-1">{chessStatus}</p>
            </div>
            <button
              onClick={resetChess}
              className="px-2.5 py-1.5 bg-[#202c33] border border-[#2a3942] hover:bg-[#2a3942] transition-colors rounded-lg flex items-center gap-1 text-[10px] font-bold text-white cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 text-[#00a884]" />
              <span>Reset Board</span>
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center p-4">
            <div className="aspect-square w-full max-w-[280px] grid grid-cols-8 gap-0 border-2 border-amber-600/20 rounded-lg overflow-hidden shadow-2xl bg-[#202c33]">
              {chessBoard.map((row, r) => 
                row.map((piece, c) => {
                  const isDark = (r + c) % 2 === 1;
                  const isSelected = chessSelectedSquare?.r === r && chessSelectedSquare?.c === c;
                  const isValidTarget = chessValidMoves.some(mv => mv.r === r && mv.c === c);
                  
                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => handleChessSquareClick(r, c)}
                      className={`relative flex items-center justify-center select-none cursor-pointer focus:outline-none transition-all ${
                        isDark ? 'bg-[#2a3942]' : 'bg-[#182229]'
                      } ${
                        isSelected ? 'ring-2 ring-[#00a884] z-10 bg-[#00a884]/20' : ''
                      } ${
                        isValidTarget ? 'after:content-[""] after:absolute after:w-3 after:h-3 after:rounded-full after:bg-[#00a884]/80 hover:bg-[#00a884]/25' : ''
                      }`}
                    >
                      {c === 0 && (
                        <span className="absolute top-0.5 left-0.5 text-[6px] text-slate-500 font-mono font-bold leading-none">
                          {8 - r}
                        </span>
                      )}
                      {r === 7 && (
                        <span className="absolute bottom-0.5 right-0.5 text-[6px] text-slate-500 font-mono font-bold leading-none">
                          {COLS[c]}
                        </span>
                      )}

                      {piece && (
                        <span 
                          className={`text-xl sm:text-2xl font-normal drop-shadow-md select-none transition-transform active:scale-95 ${
                            piece[0] === 'w' ? 'text-amber-400' : 'text-rose-500'
                          }`}
                        >
                          {PIECE_SYMBOLS[piece] || ''}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="p-3 bg-[#111b21] border-t border-[#2a3942] flex items-center justify-between text-[10px] font-mono text-[#8696a0] select-none">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Ahmed (White)</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>{companionName} (Black)</span>
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 2: TIC-TAC-TOE --- */}
      {activeTab === 'tictactoe' && (
        <div className="flex-1 flex flex-col justify-between overflow-y-auto">
          <div className="px-5 py-3 bg-[#111b21] border-b border-[#2a3942] flex justify-between items-center relative select-none">
            <div>
              <p className="text-xs font-semibold text-[#00a884] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#00a884] animate-spin-slow" />
                <span>Stat: {tttTurn === 'X' ? 'Your Tour!' : `${companionName} is dropping...`}</span>
              </p>
              <p className="text-[11px] text-[#8696a0] mt-1">{tttStatus}</p>
            </div>
            <button
              onClick={resetTtt}
              className="px-2.5 py-1.5 bg-[#202c33] border border-[#2a3942] hover:bg-[#2a3942] transition-colors rounded-lg flex items-center gap-1 text-[10px] font-bold text-white cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 text-[#00a884]" />
              <span>Reset Grid</span>
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center p-4">
            <div className="grid grid-cols-3 gap-2 w-full max-w-[210px] aspect-square">
              {tttBoard.map((val, idx) => (
                <button
                  key={idx}
                  onClick={() => handleTttClick(idx)}
                  className={`aspect-square w-16 h-16 rounded-xl bg-[#202c33] border border-[#2a3942] text-xl font-extrabold flex items-center justify-center transition-all ${
                    !val && tttTurn === 'X' ? 'hover:bg-[#2a3942]/80 focus:ring-1 focus:ring-[#00a884]' : ''
                  } cursor-pointer`}
                >
                  {val === 'X' && <span className="text-amber-400 animate-scale-in">❌</span>}
                  {val === 'O' && <span className="text-rose-400 animate-scale-in">⭕</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 bg-[#111b21] border-t border-[#2a3942] flex items-center justify-between text-[10px] font-mono text-[#8696a0] select-none">
            <span>Player [X]: Ahmed</span>
            <span>Opponent [O]: {companionName}</span>
          </div>
        </div>
      )}

      {/* --- TAB 3: ANTAKSHARI WORD CHAIN --- */}
      {activeTab === 'antakshari' && (
        <div className="flex-1 flex flex-col justify-between overflow-hidden">
          <div className="px-5 py-2.5 bg-[#111b21] border-b border-[#2a3942] flex justify-between items-center relative select-none shrink-0">
            <div>
              <p className="text-xs font-semibold text-[#00a884]">Shobdo Chain Rules</p>
              <p className="text-[10px] text-[#8696a0] mt-0.5">Submit Banglish text matching previous word's ending letter.</p>
            </div>
            <button
              onClick={resetWordGame}
              className="px-2.5 py-1.5 bg-[#202c33] border border-[#2a3942] hover:bg-[#2a3942] transition-colors rounded-lg flex items-center gap-1 text-[10px] font-bold text-white cursor-pointer"
            >
              <RefreshCw className="w-3-h-3" />
              <span>Reset Game</span>
            </button>
          </div>

          {/* Words feed box */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-[#131d24]">
            <p className="text-[10px] font-bold text-[#8696a0] select-none text-center">ANTAKSHARI CHAIN TRACKER</p>
            {wordHistory.map((w, index) => (
              <div 
                key={index} 
                className={`flex flex-col max-w-[70%] p-2 rounded-xl text-xs ${
                  w.player === 'user' 
                    ? 'bg-[#005c4b] text-white ml-auto' 
                    : 'bg-[#202c33] text-[#e9edef] mr-auto border border-[#2a3942]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[8.5px] text-amber-400 font-mono tracking-wider font-bold">
                  {w.player === 'user' ? 'AHMED' : companionName.toUpperCase()}
                </div>
                <div className="text-sm font-semibold mt-0.5">{w.word}</div>
                <div className="text-[8.5px] opacity-60 self-end mt-1 font-mono">
                  Ends with: "{w.endChar.toUpperCase()}"
                </div>
              </div>
            ))}
          </div>

          <p className="px-4 py-2 bg-[#1d272d] text-[10px] text-[#8696a0] border-t border-[#2a3942] select-none">
            Latest: {wordGameStatus}
          </p>

          {/* Form write input */}
          <form 
            onSubmit={handleWordSubmit}
            className="p-3 bg-[#202c33] border-t border-[#2a3942] flex items-center gap-2 shrink-0"
          >
            <input 
              type="text"
              placeholder={`Type word starting with "${wordHistory[wordHistory.length - 1]?.endChar.toUpperCase() || 'A'}..."`}
              value={wordInput}
              onChange={(e) => setWordInput(e.target.value)}
              className="flex-1 bg-[#2a3942] px-3.5 py-2 text-xs rounded-xl text-[#e9edef] placeholder-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
            />
            <button
              type="submit"
              className="bg-[#00a884] hover:bg-[#00a884]/95 text-white p-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
            >
              Play Word
            </button>
          </form>
        </div>
      )}

      {/* --- TAB 4: ROCK-PAPER-SCISSORS --- */}
      {activeTab === 'rps' && (
        <div className="flex-1 flex flex-col justify-between overflow-y-auto">
          <div className="px-5 py-3 bg-[#111b21] border-b border-[#2a3942] flex justify-between items-center relative select-none">
            <div>
              <p className="text-xs font-semibold text-[#00a884] flex items-center gap-1.5">
                <Gamepad2 className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                <span>Kamur-Kagoj-Kachi Match</span>
              </p>
              <p className="text-[11px] text-[#8696a0] mt-1">Score: You: {rpsScore.player} | {companionName}: {rpsScore.companion}</p>
            </div>
            <button
              onClick={resetRps}
              className="px-2.5 py-1.5 bg-[#202c33] border border-[#2a3942] hover:bg-[#2a3942] transition-colors rounded-lg flex items-center gap-1 text-[10px] font-bold text-white cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 text-[#00a884]" />
              <span>Reset Score</span>
            </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center p-5 space-y-4">
            {/* Visual match visualizers */}
            <div className="flex items-center gap-8 justify-center select-none bg-[#182229] border border-[#2a3942] px-6 py-4 rounded-2xl w-full max-w-sm shadow-md">
              <div className="text-center">
                <p className="text-[10px] text-[#8696a0] font-mono tracking-wider">YOU</p>
                <div className="text-4xl mt-1.5 transition-transform duration-300 hover:scale-110">
                  {rpsMoves.player === 'rock' ? '✊' : rpsMoves.player === 'paper' ? '🖐️' : rpsMoves.player === 'scissors' ? '✌️' : '❓'}
                </div>
                <p className="text-[11px] text-[#e9edef] mt-1 capitalize font-medium">{rpsMoves.player || 'Pending'}</p>
              </div>

              <div className="text-lg font-bold text-amber-500 font-mono">VS</div>

              <div className="text-center">
                <p className="text-[10px] text-[#8696a0] font-mono tracking-wider">{companionName.toUpperCase()}</p>
                <div className="text-4xl mt-1.5 transition-transform duration-300 hover:scale-110">
                  {rpsMoves.companion === 'rock' ? '✊' : rpsMoves.companion === 'paper' ? '🖐️' : rpsMoves.companion === 'scissors' ? '✌️' : '❓'}
                </div>
                <p className="text-[11px] text-[#e9edef] mt-1 capitalize font-medium">{rpsMoves.companion || 'Pending'}</p>
              </div>
            </div>

            {/* Game resolution notice block */}
            <div className="text-center max-w-sm px-4">
              <p className="text-xs bg-[#202c33] border border-[#2a3942] px-3.5 py-2 rounded-xl text-amber-300 font-medium font-sans shadow-sm leading-relaxed">
                {rpsResult}
              </p>
            </div>

            {/* Launchers triggers buttons */}
            <div className="flex items-center gap-3.5 select-none w-full max-w-xs justify-center pt-2">
              <button
                onClick={() => playRps('rock')}
                className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#202c33] to-[#2d3b45] hover:from-[#2d3b45] hover:to-[#3b4c58] border border-[#2a3942] flex flex-col items-center justify-center text-2xl font-bold cursor-pointer transition-all hover:scale-110 hover:-translate-y-1 hover:shadow-lg active:scale-95 group"
                title="Rock"
              >
                <span>✊</span>
                <span className="text-[9px] text-[#8696a0] font-sans font-medium mt-1 group-hover:text-amber-400">Rock</span>
              </button>

              <button
                onClick={() => playRps('paper')}
                className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#202c33] to-[#2d3b45] hover:from-[#2d3b45] hover:to-[#3b4c58] border border-[#2a3942] flex flex-col items-center justify-center text-2xl font-bold cursor-pointer transition-all hover:scale-110 hover:-translate-y-1 hover:shadow-lg active:scale-95 group"
                title="Paper"
              >
                <span>🖐️</span>
                <span className="text-[9px] text-[#8696a0] font-sans font-medium mt-1 group-hover:text-amber-400">Paper</span>
              </button>

              <button
                onClick={() => playRps('scissors')}
                className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#202c33] to-[#2d3b45] hover:from-[#2d3b45] hover:to-[#3b4c58] border border-[#2a3942] flex flex-col items-center justify-center text-2xl font-bold cursor-pointer transition-all hover:scale-110 hover:-translate-y-1 hover:shadow-lg active:scale-95 group"
                title="Scissors"
              >
                <span>✌️</span>
                <span className="text-[9px] text-[#8696a0] font-sans font-medium mt-1 group-hover:text-amber-400">Scissors</span>
              </button>
            </div>
          </div>

          <p className="px-4 py-2 bg-[#1d272d] text-[10px] text-[#8696a0] border-t border-[#2a3942] select-none text-center">
            Click on Rock, Paper, or Scissors to take your turn! {companionName} plays instantly.
          </p>
        </div>
      )}

      {/* HEADER HELP CONTROLLER BAR INFO */}
      <footer className="p-3 bg-[#202c33] border-t border-[#2a3942] flex items-center justify-between text-[10px] text-[#8696a0] select-none shrink-0">
        <div className="flex items-center gap-1 font-mono">
          <Shield className="w-3.5 h-3.5 text-[#00a884]" />
          <span>Game State: Synced locally</span>
        </div>
        <span className="font-mono">Ver 1.4</span>
      </footer>

    </div>
  );
}
