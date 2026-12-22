import React, { useState, useEffect, useRef } from "react";
import { playSound, stopSound } from "../../utils/sound.utils";

const CountdownModal = ({ isVisible, onClose, selectedPlayer }) => {
  const numOfSeconds = 30; // Timer duration in seconds
  const [timeLeft, setTimeLeft] = useState(numOfSeconds);
  const [showTimeOver, setShowTimeOver] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isVisible) {
      setTimeLeft(numOfSeconds);
      setShowTimeOver(false);
      stopSound("ticking");
      stopSound("vineBoom");
      return;
    }

    playSound("ticking", { loop: true });
    playSound("vineBoom");

    const timer = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime <= 1) {
          stopSound("ticking");
          playSound("ring");
          setShowTimeOver(true);

          setTimeout(() => {
            onCloseRef.current();
          }, 3000);

          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
      stopSound("ticking");
      stopSound("vineBoom");
    };
  }, [isVisible]);

  if (!isVisible) return null;

  const timerSizeClass = selectedPlayer
    ? "h-[min(28dvh,56vw,20rem)] landscape:h-[min(46dvh,32vw,22rem)]"
    : "h-[min(52dvh,72vw,26rem)]";

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-[clamp(0.5rem,2vmin,1.25rem)]">
      <div className="relative flex h-[min(94dvh,94vh)] w-[min(96vw,72rem)] max-h-full max-w-full flex-col items-center justify-center overflow-hidden rounded-[clamp(1rem,2.5vmin,1.5rem)] border-[clamp(2px,0.55vmin,4px)] border-yellow-500 bg-gradient-to-br from-gray-900 to-black px-[clamp(0.75rem,3vmin,2.5rem)] py-[clamp(0.75rem,2.5vmin,2rem)] shadow-2xl">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-[clamp(0.5rem,2vmin,1.5rem)] top-[clamp(0.5rem,2vmin,1.5rem)] z-10 text-gray-400 transition-colors hover:text-white"
          aria-label="Close countdown"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-[clamp(1.35rem,3.6vmin,2rem)] w-[clamp(1.35rem,3.6vmin,2rem)]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        {showTimeOver ? (
          /* Time Over Display */
          <div className="flex h-full w-full flex-col items-center justify-center gap-[clamp(0.5rem,2.5vmin,1.5rem)] px-[clamp(0.5rem,2vmin,1rem)] text-center animate-pulse">
            <h1 className="max-w-full font-bold leading-none text-red-500 text-[clamp(1.75rem,8vmin,6rem)] animate-bounce">
              TIME OVER!
            </h1>
            {selectedPlayer ? (
              <div className="flex min-h-0 flex-col items-center">
                <div className="mb-[clamp(0.35rem,1.5vmin,1.25rem)] h-[clamp(5rem,22vmin,12rem)] w-[clamp(5rem,22vmin,12rem)] overflow-hidden rounded-full border-[clamp(3px,0.8vmin,8px)] border-red-500 shadow-2xl animate-pulse">
                  <img
                    src={selectedPlayer.avatarUrl}
                    alt={selectedPlayer.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <h2 className="max-w-[min(88vw,28rem)] truncate font-bold text-white text-[clamp(1.15rem,4vmin,3rem)]">
                  {selectedPlayer.name}
                </h2>
              </div>
            ) : (
              <div className="flex min-h-0 flex-col items-center">
                <div className="mb-[clamp(0.35rem,1.5vmin,1.25rem)] flex h-[clamp(5rem,22vmin,12rem)] w-[clamp(5rem,22vmin,12rem)] items-center justify-center rounded-full border-[clamp(3px,0.8vmin,8px)] border-red-500 bg-gradient-to-br from-yellow-400 to-yellow-600 shadow-2xl animate-pulse">
                  <span className="text-[clamp(2rem,8vmin,3.75rem)]">⏰</span>
                </div>
                <h2 className="font-bold text-white text-[clamp(1.15rem,4vmin,3rem)]">
                  General Timer
                </h2>
              </div>
            )}
          </div>
        ) : (
          /* Normal Countdown Display */
          <div className="flex h-full w-full min-h-0 flex-col items-center justify-center gap-[clamp(0.4rem,2vmin,1.75rem)]">
            <h1 className="shrink-0 whitespace-nowrap text-center font-bold leading-none text-yellow-500 text-[clamp(1.45rem,7.2vmin,5.25rem)]">
              COUNT DOWN
            </h1>

            <div
              className={`flex min-h-0 w-full flex-1 items-center justify-center ${
                selectedPlayer
                  ? "flex-col gap-[clamp(0.6rem,2.5vmin,1.75rem)] landscape:flex-row landscape:gap-[clamp(1rem,4vmin,3.5rem)]"
                  : ""
              }`}
            >
              {/* Selected Player Display */}
              {selectedPlayer && (
                <div className="flex shrink-0 flex-col items-center">
                  <div className="mb-[clamp(0.25rem,1.2vmin,0.85rem)] h-[clamp(4.25rem,16vmin,10rem)] w-[clamp(4.25rem,16vmin,10rem)] overflow-hidden rounded-full border-[clamp(2px,0.5vmin,4px)] border-yellow-500 shadow-2xl landscape:h-[clamp(5rem,18vmin,10rem)] landscape:w-[clamp(5rem,18vmin,10rem)]">
                    <img
                      src={selectedPlayer.avatarUrl}
                      alt={selectedPlayer.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <h2 className="max-w-[min(80vw,16rem)] truncate text-center font-bold text-white text-[clamp(1rem,3.4vmin,2.4rem)]">
                    {selectedPlayer.name}
                  </h2>
                </div>
              )}

              {/* Large circular timer */}
              <div
                className={`relative aspect-square shrink ${timerSizeClass} max-h-full max-w-full`}
              >
                <svg
                  className="h-full w-full -rotate-90"
                  viewBox="0 0 100 100"
                >
                  {/* Background circle */}
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    stroke="#374151"
                    strokeWidth="8"
                    fill="none"
                  />
                  {/* Progress circle */}
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    stroke="#EAB308"
                    strokeWidth="8"
                    fill="none"
                    strokeLinecap="round"
                    style={{
                      strokeDasharray: `${2 * Math.PI * 45}`,
                      strokeDashoffset: `${
                        2 * Math.PI * 45 * (1 - timeLeft / numOfSeconds)
                      }`,
                      transition: "stroke-dashoffset 1s linear",
                    }}
                  />
                </svg>

                {/* Timer number in center */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-bold leading-none text-white text-[clamp(2.4rem,11vmin,7.5rem)]">
                    {timeLeft}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CountdownModal;
