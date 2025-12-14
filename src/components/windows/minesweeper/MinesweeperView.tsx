import React, { useEffect, useRef, useState } from 'react';
import './Minesweeper.css';

const dead = '/assets/gui/minesweaper/dead.png';
const smile = '/assets/gui/minesweaper/smile.png';
const win = '/assets/gui/minesweaper/win.png';
const ohh = '/assets/gui/minesweaper/ohh.png';
const empty = '/assets/gui/minesweaper/empty.png';
const open1 = '/assets/gui/minesweaper/open1.png';
const open2 = '/assets/gui/minesweaper/open2.png';
const open3 = '/assets/gui/minesweaper/open3.png';
const open4 = '/assets/gui/minesweaper/open4.png';
const open5 = '/assets/gui/minesweaper/open5.png';
const open6 = '/assets/gui/minesweaper/open6.png';
const open7 = '/assets/gui/minesweaper/open7.png';
const open8 = '/assets/gui/minesweaper/open8.png';
const flag = '/assets/gui/minesweaper/flag.png';
const mine = '/assets/gui/minesweaper/mine.png';
const mineDeath = '/assets/gui/minesweaper/mine-death.png';
const misFlagged = '/assets/gui/minesweaper/misflagged.png';
const question = '/assets/gui/minesweaper/question.png';
const checked = '/assets/gui/minesweaper/checked.png';
const digit0 = '/assets/gui/minesweaper/digit0.png';
const digit1 = '/assets/gui/minesweaper/digit1.png';
const digit2 = '/assets/gui/minesweaper/digit2.png';
const digit3 = '/assets/gui/minesweaper/digit3.png';
const digit4 = '/assets/gui/minesweaper/digit4.png';
const digit5 = '/assets/gui/minesweaper/digit5.png';
const digit6 = '/assets/gui/minesweaper/digit6.png';
const digit7 = '/assets/gui/minesweaper/digit7.png';
const digit8 = '/assets/gui/minesweaper/digit8.png';
const digit9 = '/assets/gui/minesweaper/digit9.png';
const digit_ = '/assets/gui/minesweaper/digit-.png';

type CeilState = 'cover' | 'flag' | 'unknown' | 'open' | 'die' | 'misflagged' | 'mine';

type Ceil = {
  state: CeilState;
  minesAround: number;
  opening: boolean;
};

type MinesweeperViewProps = {
  ceils: Ceil[];
  changeCeilState: (index: number) => void;
  onReset: (difficulty?: 'Beginner' | 'Intermediate' | 'Expert') => void;
  openCeil: (index: number) => void;
  openCeils: (index: number) => void;
  mines: number;
  status: 'new' | 'started' | 'died' | 'won';
  seconds: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Expert';
  rows: number;
  columns: number;
  openingCeil: (index: number) => void;
  openingCeils: (index: number) => void;
};

const digits = [
  digit0,
  digit1,
  digit2,
  digit3,
  digit4,
  digit5,
  digit6,
  digit7,
  digit8,
  digit9,
];

function renderDigits(number: number) {
  let numberStr: string;
  if (number < 0) {
    const _number = -number % 100;
    if (_number === 0) {
      numberStr = '00';
    } else if (_number < 10) {
      numberStr = '0' + _number;
    } else {
      numberStr = String(_number);
    }
    return (
      <>
        <img src={digit_} alt="-" />
        {numberStr.split('').map((n, i) => (
          <img src={digits[parseInt(n)]} key={i} alt={n} />
        ))}
      </>
    );
  }

  numberStr = number < 999 ? String(number) : '999';
  if (number < 10) numberStr = '00' + numberStr;
  else if (number < 100) numberStr = '0' + numberStr;
  return numberStr
    .split('')
    .map((n, i) => <img key={i} src={digits[parseInt(n)]} alt={n} />);
}

function MinesweeperView({
  ceils,
  changeCeilState,
  onReset,
  openCeil,
  openCeils,
  mines,
  status,
  seconds,
  difficulty,
  rows,
  columns,
  openingCeil,
  openingCeils,
}: MinesweeperViewProps) {
  const face = useRef<HTMLButtonElement>(null);
  const dropDown = useRef<HTMLDivElement>(null);
  const topBar = useRef<HTMLDivElement>(null);
  const [mouseDownContent, setMouseDownContent] = useState(false);
  const [openOption, setOpenOption] = useState<string | null>(null);
  const [openBehavior, setOpenBehavior] = useState({ index: -1, behavior: '' });

  function remainMines() {
    return (
      mines -
      ceils.filter(ceil => ceil.state === 'flag' || ceil.state === 'misflagged')
        .length
    );
  }

  function statusFace() {
    if (mouseDownContent) return <img alt="ohh" src={ohh} />;
    switch (status) {
      case 'died':
        return <img alt="dead" src={dead} />;
      case 'won':
        return <img alt="win" src={win} />;
      default:
        return <img alt="smile" src={smile} />;
    }
  }

  function onMouseDownContent(e: React.MouseEvent) {
    if (e.button !== 0) return;
    if (
      face.current?.contains(e.target as Node) ||
      status === 'won' ||
      status === 'died'
    )
      return;
    setMouseDownContent(true);
  }

  useEffect(() => {
    const { index, behavior } = openBehavior;
    if (index === -1) return;
    switch (behavior) {
      case 'single':
        openingCeil(index);
        break;
      case 'multi':
        openingCeils(index);
        break;
      default:
        openingCeil(-1);
        break;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openBehavior.index, openBehavior.behavior]);

  function onMouseDownCeils(e: React.MouseEvent, index: number) {
    if (e.button === 2 && e.buttons === 2 && index !== -1) {
      changeCeilState(index);
    } else if (e.button === 0 && e.buttons === 1) {
      setOpenBehavior({
        index,
        behavior: 'single',
      });
    } else if (e.buttons === 3) {
      setOpenBehavior({
        index,
        behavior: 'multi',
      });
    }
  }

  function onMouseOverCeils(index: number) {
    setOpenBehavior({
      index,
      behavior: openBehavior.behavior,
    });
  }

  function onMouseUpCeils() {
    const { behavior, index } = openBehavior;
    if (index === -1) return;
    if (behavior === 'single') {
      openCeil(index);
    } else if (behavior === 'multi') {
      openCeils(index);
    }
  }

  function hoverOption(option: string) {
    if (openOption) setOpenOption(option);
  }

  function onMouseUp(e: MouseEvent) {
    setOpenBehavior({ index: -1, behavior: '' });
    setMouseDownContent(false);
    if (!dropDown.current?.contains(e.target as Node)) setOpenOption(null);
  }

  function onTouchEndDropdown(e: TouchEvent) {
    if (
      !dropDown.current?.contains(e.target as Node) &&
      !topBar.current?.contains(e.target as Node)
    )
      setOpenOption(null);
  }

  useEffect(() => {
    window.addEventListener('touchend', onTouchEndDropdown);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchend', onTouchEndDropdown);
    };
  }, []);

  return (
    <div 
      className="minesweeper" 
      onContextMenu={e => e.preventDefault()}
      onMouseDown={(e) => {
        // Prevent right-clicks from affecting window focus
        if (e.button === 2) {
          e.stopPropagation();
        }
      }}
    >
      <div className="mine__drop-downs" ref={dropDown}>
        <div
          style={{ visibility: openOption === 'Game' ? 'visible' : 'hidden' }}
          className="mine__drop-down"
        >
          <div className="mine__drop-down__title">Game</div>
          <div className="mine__drop-down__menu">
            <div className="mine__drop-down__row" onMouseUp={() => onReset()}>
              <div className="mine__drop-down__check" />
              <div className="mine__drop-down__text">New</div>
              <span className="mine__drop-down__hot-key">F2</span>
              <div className="mine__drop-down__arrow" />
            </div>
            <div className="mine__drop-down__separator" />
            <div
              className="mine__drop-down__row"
              onMouseUp={() => onReset('Beginner')}
              onTouchStart={() => onReset('Beginner')}
            >
              <div className="mine__drop-down__check">
                {difficulty === 'Beginner' && (
                  <img src={checked} alt="checked" />
                )}
              </div>
              <span>Beginner</span>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div>
            <div
              className="mine__drop-down__row"
              onMouseUp={() => onReset('Intermediate')}
              onTouchStart={() => onReset('Intermediate')}
            >
              <div className="mine__drop-down__check">
                {difficulty === 'Intermediate' && (
                  <img src={checked} alt="checked" />
                )}
              </div>
              <span>Intermediate</span>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div>
            <div
              className="mine__drop-down__row mine__drop-down__row--expert"
              onMouseUp={() => onReset('Expert')}
              onTouchStart={() => onReset('Expert')}
            >
              <div className="mine__drop-down__check">
                {difficulty === 'Expert' && <img src={checked} alt="checked" />}
              </div>
              <span>Expert</span>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div>
            {/* <div className="mine__drop-down__row">
              <div className="mine__drop-down__check" />
              <span>Custom...</span>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div>
            <div className="mine__drop-down__separator" />
            <div className="mine__drop-down__row">
              <div className="mine__drop-down__check">
                <img src={checked} alt="checked" />
              </div>
              <span>Marks (?)</span>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div>
            <div className="mine__drop-down__row">
              <div className="mine__drop-down__check">
                <img src={checked} alt="checked" />
              </div>
              <span>Color</span>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div>
            <div className="mine__drop-down__row">
              <div className="mine__drop-down__check" />
              <span>Sound</span>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div>
            <div className="mine__drop-down__separator" />
            <div className="mine__drop-down__row">
              <div className="mine__drop-down__check" />
              <span>Best Times...</span>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div> */}
          </div>
        </div>
        {/* <div
          style={{ visibility: openOption === 'Help' ? 'visible' : 'hidden' }}
          className="mine__drop-down"
        >
          <div className="mine__drop-down__title">Help</div>
          <div className="mine__drop-down__menu">
            <div className="mine__drop-down__row">
              <div className="mine__drop-down__check" />
              <div className="mine__drop-down__text">Contents</div>
              <span className="mine__drop-down__hot-key">F1</span>
              <div className="mine__drop-down__arrow" />
            </div>
            <div className="mine__drop-down__row">
              <div className="mine__drop-down__check" />
              <div className="mine__drop-down__text">Search for Help on...</div>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div>
            <div className="mine__drop-down__row">
              <div className="mine__drop-down__check" />
              <div className="mine__drop-down__text">Using Help</div>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div>
            <div className="mine__drop-down__separator" />
            <div className="mine__drop-down__row">
              <div className="mine__drop-down__check" />
              <div className="mine__drop-down__text">About Minesweeper...</div>
              <span className="mine__drop-down__hot-key" />
              <div className="mine__drop-down__arrow" />
            </div>
          </div>
        </div> */}
      </div>

      <div className="mine__top-bar" ref={topBar}>
        <div
          onMouseDown={() => setOpenOption('Game')}
          onTouchStart={() => setOpenOption(openOption ? null : 'Game')}
          onMouseOver={() => hoverOption('Game')}
          className="mine__top-bar__text"
        >
          Game
        </div>
        {/* <div
          onMouseDown={() => setOpenOption('Help')}
          onTouchStart={() => setOpenOption(openOption ? null : 'Help')}
          onMouseOver={() => hoverOption('Help')}
          className="mine__top-bar__text"
        >
          Help
        </div> */}
      </div>

      <section className="mine__content" onMouseDown={onMouseDownContent}>
        <div className="mine__score-bar">
          <div className="mine__digits__outer">
            {renderDigits(remainMines())}
          </div>
          <div className="mine__face__outer">
            <button ref={face} className="mine__face" onClick={() => onReset()}>
              {statusFace()}
              <img alt="smile" src={smile} style={{ display: 'none' }} />
            </button>
          </div>
          <div className="mine__digits__outer">{renderDigits(seconds)}</div>
        </div>
        <div
          className="mine__content__inner"
          onMouseUp={onMouseUpCeils}
          style={{
            gridTemplateColumns: `repeat(${columns}, 16px)`,
            gridTemplateRows: `repeat(${rows}, 16px)`,
          }}
        >
          <Ceils
            ceils={ceils}
            onMouseDown={onMouseDownCeils}
            onMouseEnter={onMouseOverCeils}
          />
        </div>
      </section>
    </div>
  );
}

function getTextImg(index: number) {
  return [empty, open1, open2, open3, open4, open5, open6, open7, open8][index];
}

type CeilsProps = {
  ceils: Ceil[];
  onMouseDown: (e: React.MouseEvent, index: number) => void;
  onMouseEnter: (index: number) => void;
};

function Ceils({ ceils, onMouseDown, onMouseEnter }: CeilsProps) {
  function renderContent(ceil: Ceil) {
    const { state, minesAround, opening } = ceil;

    switch (state) {
      case 'open':
        return <MinesAround mines={minesAround} />;
      case 'flag':
        return <Flag />;
      case 'misflagged':
        return <MisFlagged />;
      case 'mine':
        return <Mine />;
      case 'die':
        return <Die />;
      case 'unknown':
        return opening ? <QuestionOpen /> : <Question />;
      default:
        return opening ? <CeilBackgroundOpen /> : <CeilBackgroundCover />;
    }
  }

  return (
    <>
      {ceils.map((ceil, index) => (
        <div
          key={index}
          onMouseEnter={() => onMouseEnter(index)}
          onMouseDown={e => onMouseDown(e, index)}
          className="mine__ceil"
        >
          {renderContent(ceil)}
        </div>
      ))}
    </>
  );
}

const Die = () => (
  <>
    <CeilBackgroundOpen />
    <img alt="death" src={mineDeath} />
  </>
);

const MisFlagged = () => (
  <>
    <CeilBackgroundOpen />
    <img alt="misFlagged" src={misFlagged} />
  </>
);

const Flag = () => (
  <>
    <CeilBackgroundCover />
    <img alt="flag" src={flag} />
  </>
);

const MinesAround = ({ mines }: { mines: number }) => (
  <>
    <CeilBackgroundOpen />
    <img alt="mines-around" src={getTextImg(mines)} />
  </>
);

const Question = () => (
  <>
    <CeilBackgroundCover />
    <img alt="question" src={question} />
  </>
);

const QuestionOpen = () => (
  <>
    <CeilBackgroundOpen />
    <img alt="question" src={question} />
  </>
);

const Mine = () => (
  <>
    <CeilBackgroundOpen />
    <img alt="mine" src={mine} />
  </>
);

const CeilBackgroundCover = () => (
  <div
    className="ceil-background-cover"
    style={{
      position: 'absolute',
      width: '16px',
      height: '16px',
      borderLeft: 'rgb(245, 245, 245) solid 2px',
      borderTop: 'rgb(245, 245, 245) solid 2px',
      borderRight: 'rgb(128, 128, 128) solid 2px',
      borderBottom: 'rgb(128, 128, 128) solid 2px',
    }}
  />
);

const CeilBackgroundOpen = () => (
  <div
    className="ceil-background-open"
    style={{
      position: 'absolute',
      width: '16px',
      height: '16px',
      borderLeft: 'rgb(128, 128, 128) solid 1px',
      borderTop: 'rgb(128, 128, 128) solid 1px',
    }}
  />
);

export default MinesweeperView;

