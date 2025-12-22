import { useReducer, useEffect, useState, useCallback, useRef } from 'react';
// @ts-expect-error - lodash.samplesize doesn't have type definitions
import sampleSize from 'lodash.samplesize';
import { Config } from './MinesweeperConfig';
import MinesweeperView from './MinesweeperView';
import { useWindows } from '../../../contexts/WindowContext';

type Difficulty = 'Beginner' | 'Intermediate' | 'Expert';

type CeilState = 'cover' | 'flag' | 'unknown' | 'open' | 'die' | 'misflagged' | 'mine';

type Ceil = {
  state: CeilState;
  minesAround: number; // negative for mine itself
  opening: boolean;
  walked?: boolean;
};

type GameState = {
  difficulty: Difficulty;
  status: 'new' | 'started' | 'died' | 'won';
  rows: number;
  columns: number;
  mines: number;
  ceils: Ceil[];
};

type MinesweeperProps = {
  windowId: string;
  defaultDifficulty?: Difficulty;
};

type GameAction =
  | { type: 'CLEAR_MAP'; payload?: Difficulty }
  | { type: 'START_GAME'; payload: number }
  | { type: 'OPEN_CEIL'; payload: number }
  | { type: 'CHANGE_CEIL_STATE'; payload: number }
  | { type: 'GAME_OVER'; payload: number }
  | { type: 'WON' }
  | { type: 'OPENING_CEIL'; payload: number }
  | { type: 'OPENING_CEILS'; payload: number };

function getInitState(difficulty: Difficulty = 'Beginner'): GameState {
  return {
    difficulty,
    status: 'new',
    ...genGameConfig(Config[difficulty]),
  };
}

function reducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'CLEAR_MAP': {
      const difficulty = action.payload || state.difficulty;
      return getInitState(difficulty);
    }
    case 'START_GAME': {
      const exclude = action.payload;
      return {
        ...state,
        ...insertMines({ ...Config[state.difficulty], exclude }, state.ceils),
        status: 'started',
      };
    }
    case 'OPEN_CEIL': {
      const indexes = autoCeils(state, action.payload);
      const ceils = [...state.ceils];
      indexes.forEach(i => {
        const ceil = ceils[i];
        ceils[i] = { ...ceil, state: 'open' };
      });
      
      const newState = {
        ...state,
        ceils,
      };
      
      // Check for win condition after opening ceils
      if (newState.status === 'started') {
        const safeCeils = ceils.filter(ceil => ceil.minesAround >= 0);
        const openSafeCeils = ceils.filter(ceil => ceil.state === 'open' && ceil.minesAround >= 0);
        if (openSafeCeils.length === safeCeils.length && safeCeils.length > 0) {
          // Win condition met - mark all safe ceils as open and mines as flagged
          const wonCeils = ceils.map(ceil => {
            if (ceil.minesAround >= 0) {
              return { ...ceil, state: 'open' as CeilState };
            } else {
              return { ...ceil, state: 'flag' as CeilState };
            }
          });
          return {
            ...newState,
            status: 'won',
            ceils: wonCeils,
          };
        }
      }
      
      return newState;
    }
    case 'CHANGE_CEIL_STATE': {
      const index = action.payload;
      const ceils = [...state.ceils];
      const ceil = state.ceils[index];
      let newState: CeilState;
      switch (ceil.state) {
        case 'cover':
          newState = 'flag';
          break;
        case 'flag':
          newState = 'unknown';
          break;
        case 'unknown':
          newState = 'cover';
          break;
        default:
          throw new Error(`Unknown ceil state ${ceil.state}`);
      }
      ceils[index] = { ...ceil, state: newState };
      return {
        ...state,
        ceils,
      };
    }
    case 'GAME_OVER': {
      const ceils = state.ceils.map(ceil => {
        if (ceil.minesAround < 0 && ceil.state !== 'flag') {
          return {
            ...ceil,
            state: 'mine' as CeilState,
          };
        } else if (ceil.state === 'flag' && ceil.minesAround >= 0) {
          return {
            ...ceil,
            state: 'misflagged' as CeilState,
          };
        } else {
          return {
            ...ceil,
            opening: false,
          };
        }
      });
      ceils[action.payload].state = 'die';
      return {
        ...state,
        status: 'died',
        ceils,
      };
    }
    case 'WON': {
      const ceils = state.ceils.map(ceil => {
        if (ceil.minesAround >= 0) {
          return {
            ...ceil,
            state: 'open' as CeilState,
          };
        } else {
          return {
            ...ceil,
            state: 'flag' as CeilState,
          };
        }
      });
      return {
        ...state,
        status: 'won',
        ceils,
      };
    }
    case 'OPENING_CEIL': {
      const ceil = state.ceils[action.payload];
      const ceils = state.ceils.map(ceil => ({
        ...ceil,
        opening: false,
      }));
      ceils[action.payload] = { ...ceil, opening: true };
      return {
        ...state,
        ceils,
      };
    }
    case 'OPENING_CEILS': {
      const indexes = getNearIndexes(action.payload, state.rows, state.columns);
      const ceils = state.ceils.map(ceil => ({
        ...ceil,
        opening: false,
      }));
      [...indexes, action.payload].forEach(index => {
        const ceil = { ...ceils[index] };
        ceil.opening = true;
        ceils[index] = ceil;
      });
      return {
        ...state,
        ceils,
      };
    }
    default:
      return state;
  }
}

export function Minesweeper({ windowId, defaultDifficulty = 'Beginner' }: MinesweeperProps) {
  const { updateWindowSize } = useWindows();
  const [state, dispatch] = useReducer(reducer, getInitState(defaultDifficulty));
  const seconds = useTimer(state.status);

  // Update window size when difficulty changes
  useEffect(() => {
    const config = Config[state.difficulty];
    // Calculate window size: title bar + content area (top bar + score bar + game grid) + window borders
    const cellSize = 16;
    const contentPadding = 5; // padding on .mine__content
    const contentBorderLeft = 3; // border-left on .mine__content
    const contentBorderTop = 3; // border-top on .mine__content
    const innerBorder = 3; // borders on .mine__content__inner (all 4 sides)
    const topBarHeight = 20; // .mine__top-bar height
    const scoreBarHeight = 34; // .mine__score-bar height
    const scoreBarMargin = 5; // margin-bottom on .mine__score-bar
    const titleBarHeight = 30; // .title-bar min-height
    const windowBorderTop = 1.5; // .app-window border-top-width
    const windowBorderBottom = 2; // .app-window border-bottom
    const windowBorderSides = 2; // .app-window border-left/right
    
    // Content area width: left border (3px) + left padding (5px) + inner left border (3px) + cells + inner right border (3px) + right padding (5px)
    // = 3 + 5 + 3 + (columns * 16) + 3 + 5 = 19 + (columns * 16)
    const contentWidth = contentBorderLeft + contentPadding + innerBorder + config.columns * cellSize + innerBorder + contentPadding;
    
    // Content area height: top bar + score bar + score bar margin + top border (3px) + top padding (5px) + inner top border (3px) + cells + inner bottom border (3px) + bottom padding (5px)
    // = 20 + 34 + 5 + 3 + 5 + 3 + (rows * 16) + 3 + 5 = 78 + (rows * 16)
    const contentHeight = topBarHeight + scoreBarHeight + scoreBarMargin + contentBorderTop + contentPadding + innerBorder + config.rows * cellSize + innerBorder + contentPadding;
    
    // Total window width: content width + window borders (left + right)
    // With box-sizing: border-box, borders are included in the size
    const width = contentWidth + windowBorderSides * 2;
    
    // Total window height: title bar + content height + window borders (top + bottom)
    // With box-sizing: border-box, borders are included in the size
    // Adding 2px buffer to account for any rounding/spacing issues and ensure content isn't clipped
    const height = titleBarHeight + contentHeight + windowBorderTop + windowBorderBottom + 2;
    
    updateWindowSize(windowId, width, height);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.difficulty, windowId]);

  function changeCeilState(index: number) {
    const ceil = state.ceils[index];
    if (ceil.state === 'open' || ['won', 'died'].includes(state.status)) return;
    dispatch({ type: 'CHANGE_CEIL_STATE', payload: index });
  }

  function openCeil(index: number) {
    switch (state.status) {
      case 'new':
        dispatch({ type: 'START_GAME', payload: index });
        dispatch({ type: 'OPEN_CEIL', payload: index });
        break;
      case 'started': {
        const ceil = state.ceils[index];
        if (['flag', 'open'].includes(ceil.state)) {
          break;
        } else if (ceil.minesAround < 0) {
          dispatch({ type: 'GAME_OVER', payload: index });
        } else {
          dispatch({ type: 'OPEN_CEIL', payload: index });
        }
        break;
      }
      default:
        // console.log(state.status);
    }
  }

  function openCeils(index: number) {
    const ceil = state.ceils[index];
    if (
      ceil.state !== 'open' ||
      ceil.minesAround <= 0 ||
      state.status !== 'started'
    )
      return;
    const indexes = getNearIndexes(index, state.rows, state.columns);
    const nearCeils = indexes.map(i => state.ceils[i]);
    if (
      nearCeils.filter(ceil => ceil.state === 'flag').length !==
      ceil.minesAround
    )
      return;
    const mineIndex = indexes.find(
      i => state.ceils[i].minesAround < 0 && state.ceils[i].state !== 'flag',
    );
    if (mineIndex !== undefined) {
      dispatch({ type: 'GAME_OVER', payload: mineIndex });
    } else {
      indexes.forEach(i => dispatch({ type: 'OPEN_CEIL', payload: i }));
    }
  }


  function onReset(difficulty?: Difficulty) {
    dispatch({ type: 'CLEAR_MAP', payload: difficulty });
  }

  // function checkRemains() {
  //   const safeCeils = state.ceils
  //     .filter(ceil => ceil.state !== 'open')
  //     .filter(ceil => ceil.minesAround >= 0);
  //   return safeCeils.length;
  // }

  const openingCeil = useCallback((index: number) => {
    if (['died', 'won'].includes(state.status)) return;
    dispatch({ type: 'OPENING_CEIL', payload: index });
  }, [state.status]);

  const openingCeils = useCallback((index: number) => {
    if (['died', 'won'].includes(state.status)) return;
    dispatch({ type: 'OPENING_CEILS', payload: index });
  }, [state.status]);

  return (
    <MinesweeperView
      {...state}
      changeCeilState={changeCeilState}
      openCeil={openCeil}
      openCeils={openCeils}
      onReset={onReset}
      seconds={seconds}
      openingCeil={openingCeil}
      openingCeils={openingCeils}
    />
  );
}

function genGameConfig(config: typeof Config.Beginner) {
  const { rows, columns, mines } = config;
  const ceils: Ceil[] = Array(rows * columns)
    .fill(null)
    .map(() => ({
      state: 'cover',
      minesAround: 0,
      opening: false,
    }));

  return {
    rows,
    columns,
    ceils,
    mines,
  };
}

function insertMines(
  config: typeof Config.Beginner & { exclude?: number },
  originCeils: Ceil[]
) {
  const { rows, columns, mines, exclude } = config;
  const ceils = originCeils.map(ceil => ({ ...ceil }));

  if (rows * columns !== ceils.length)
    throw new Error('rows and columns not equal to ceils');

  const indexArray = [...Array(rows * columns).keys()];
  sampleSize(indexArray.filter(i => i !== exclude), mines).forEach((chosen: number) => {
    ceils[chosen].minesAround = -10;
    getNearIndexes(chosen, rows, columns).forEach(nearIndex => {
      ceils[nearIndex].minesAround += 1;
    });
  });

  return {
    rows,
    columns,
    ceils,
    mines,
  };
}

function autoCeils(state: GameState, index: number): number[] {
  const { rows, columns } = state;
  const ceils = state.ceils.map(ceil => ({
    ...ceil,
    walked: false,
  }));

  return walkCeils(index);

  function walkCeils(index: number): number[] {
    const ceil = ceils[index];
    if (ceil.walked || ceil.minesAround < 0 || ceil.state === 'flag') return [];
    ceil.walked = true;
    if (ceil.minesAround > 0) return [index];

    return [
      index,
      ...getNearIndexes(index, rows, columns).reduce(
        (lastIndexes, ceilIndex) => {
          return [...lastIndexes, ...walkCeils(ceilIndex)];
        },
        [] as number[],
      ),
    ];
  }
}

function getNearIndexes(index: number, rows: number, columns: number): number[] {
  if (index < 0 || index >= rows * columns) return [];

  const row = Math.floor(index / columns);
  const column = index % columns;

  return [
    index - columns - 1,
    index - columns,
    index - columns + 1,
    index - 1,
    index + 1,
    index + columns - 1,
    index + columns,
    index + columns + 1,
  ].filter((_, arrayIndex) => {
    if (row === 0 && arrayIndex < 3) return false;
    if (row === rows - 1 && arrayIndex > 4) return false;
    if (column === 0 && [0, 3, 5].includes(arrayIndex)) return false;
    if (column === columns - 1 && [2, 4, 7].includes(arrayIndex)) return false;
    return true;
  });
}

function useTimer(status: string) {
  const [seconds, setSeconds] = useState(0);
  const prevStatusRef = useRef<string>(status);

  function addSecond() {
    setSeconds(sec => sec + 1);
  }

  // Reset timer when game status changes to 'new'
  // Note: This is a valid use case - resetting timer state when game resets
  // The linter warning can be ignored as this is necessary for proper timer behavior
  useEffect(() => {
    const shouldReset = status === 'new' && prevStatusRef.current !== 'new';
    prevStatusRef.current = status;
    
    if (shouldReset) {
      // Resetting timer state when game resets is necessary
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      setSeconds(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Start/stop timer based on game status
  useEffect(() => {
    if (status !== 'started') {
      return;
    }
    
    const timer = window.setInterval(addSecond, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [status]);

  return seconds;
}

