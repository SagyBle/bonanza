import React, { useState, useRef, useEffect } from "react";
import tableHoriz from "../../assets/images/tableHoriz.png";
import alexisWhite from "../../assets/icons/alexiswhite.svg";
import WideAsmachta from "./WideAsmachta";
import CountdownModal from "./CountdownModal";
import PlayerSelectionModal from "./PlayerSelectionModal";
import {
  doc,
  updateDoc,
  increment,
  getDoc,
  addDoc,
  collection,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../../config/firebase";
import { playEntrySound } from "../../utils/sound.utils";

const getPlayerPositions = (numPlayers) => {
  // Positions are shown from 12 oclock in the clock direction.
  const positions = {
    1: [{ top: -45, left: 0 }], // Single player at top
    2: [
      // Two players opposite each other
      { top: -45, left: 0 },
      { top: 45, left: 0 },
    ],
    3: [
      // Triangle formation
      { top: -45, left: 0 },
      { top: 25, left: 42 },
      { top: 25, left: -42 },
    ],
    4: [
      // Square formation
      { top: -45, left: 0 },
      { top: 0, left: 52 },
      { top: 45, left: 0 },
      { top: 0, left: -52 },
    ],
    5: [
      // Pentagon formation - evenly distributed
      { top: -45, left: 0 }, // Position: top=-45, left=0 (Center top)
      { top: -15, left: 45 }, // Position: top=-15, left=45 (Right top)
      { top: 44, left: 25 }, // Position: top=44, left=25 (Right bottom)
      { top: 44, left: -25 }, // Position: top=44, left=-25 (Left bottom)
      { top: -15, left: -45 }, // Position: top=-15, left=-45 (Left top)
    ],
    6: [
      // Hexagon formation
      { top: -45, left: 0 }, // Position: top=-45, left=0 (Center top)
      { top: -32, left: 40 }, // Position: top=-25, left=52 (Right top)
      { top: 32, left: 40 }, // Position: top=25, left=52 (Right bottom)
      { top: 45, left: 0 }, // Position: top=45, left=0 (Center bottom)
      { top: 32, left: -40 }, // Position: top=25, left=-52 (Left bottom)
      { top: -32, left: -40 }, // Position: top=-25, left=-52 (Left top)
    ],
    7: [
      // Heptagon formation
      { top: -50, left: 0 }, // Position: top=-45, left=0 (Center top)
      { top: -40, left: 30 }, // Position: top=-30, left=52 (Right top)
      { top: 0, left: 38 }, // Position: top=15, left=52 (Right middle)
      { top: 45, left: 20 }, // Position: top=45, left=0 (Center bottom)
      { top: 45, left: -20 }, // Position: top=45, left=0 (Center bottom)
      { top: 0, left: -38 }, // Position: top=15, left=-52 (Left middle)
      { top: -40, left: -30 }, // Position: top=-30, left=-52 (Left top)
    ],
    8: [
      // Octagon formation
      { top: -47, left: 0 }, // Position: top=-45, left=0 (Center top)
      { top: -40, left: 30 }, // Position: top=-35, left=52 (Right top)
      { top: 0, left: 40 }, // Position: top=0, left=52 (Right middle)
      { top: 40, left: 30 }, // Position: top=35, left=52 (Right bottom)
      { top: 47, left: 0 }, // Position: top=45, left=0 (Center bottom)
      { top: 40, left: -30 }, // Position: top=35, left=-52 (Left bottom)
      { top: 0, left: -40 }, // Position: top=0, left=-52 (Left middle)
      { top: -40, left: -30 }, // Position: top=-35, left=-52 (Left top)
    ],
    9: [
      // 9 players - 2 left side (9 o'clock), 3 top, 2 right side, 2 bottom
      { top: -52, left: 0 }, // Position: top=-47, left=0 (Top center)
      { top: -47, left: 23 }, // Position: top=-47, left=15 (Top right)
      { top: -20, left: 40 }, // Position: top=-10, left=49 (Right upper)
      { top: 20, left: 40 }, // Position: top=20, left=49 (Right lower)
      { top: 47, left: 18 }, // Position: top=47, left=15 (Bottom right)
      { top: 47, left: -18 }, // Position: top=47, left=-15 (Bottom left)
      { top: 20, left: -40 }, // Position: top=20, left=-49 (Left lower)
      { top: -20, left: -40 }, // Position: top=-10, left=-49 (Left upper)
      { top: -47, left: -23 }, // Position: top=-47, left=-15 (Top left)
    ],
    10: [
      // 10 players
      { top: -52, left: 0 }, // 12 o'clock (Top center)
      { top: -47, left: 23 }, // 1:30 o'clock
      { top: -20, left: 40 }, // 3 o'clock
      { top: 20, left: 40 }, // 4:30 o'clock
      { top: 45, left: 23 }, // 6 o'clock (Bottom right)
      { top: 50, left: 0 }, // 6:30 o'clock (Bottom center)
      { top: 45, left: -23 }, // 7:30 o'clock (Bottom left)
      { top: 20, left: -40 }, // 9 o'clock
      { top: -20, left: -40 }, // 10:30 o'clock
      { top: -47, left: -23 }, // 11:30 o'clock
    ],
    11: [
      // 11 players - 4 on top symmetrically
      { top: -47, left: 12 }, // 1 o'clock (Top center right)
      { top: -42, left: 32 }, // 2 o'clock (Top far right)
      { top: -20, left: 40 }, // 3 o'clock (Right upper)
      { top: 20, left: 40 }, // 4 o'clock (Right lower)
      { top: 45, left: 23 }, // 5 o'clock (Bottom right)
      { top: 45, left: 0 }, // 6 o'clock (Bottom center)
      { top: 45, left: -23 }, // 7 o'clock (Bottom left)
      { top: 18, left: -40 }, // 8 o'clock (Left lower)
      { top: -18, left: -40 }, // 9 o'clock (Left upper)
      { top: -42, left: -32 }, // 10:30 o'clock (Top far left)
      { top: -47, left: -12 }, // 11 o'clock (Top center)
    ],
    12: [
      // 12 players - 4 on top and 4 on bottom symmetrically
      { top: -47, left: 12 }, // 1:00 o'clock (Top center right)
      { top: -42, left: 35 }, // 2:00 o'clock (Top far right)
      { top: -20, left: 45 }, // 3:00 o'clock (Right upper)
      { top: 20, left: 45 }, // 4:30 o'clock (Right lower)
      { top: 42, left: 35 }, // 5:30 o'clock (Bottom far right)
      { top: 47, left: 12 }, // 6:00 o'clock (Bottom center right)
      { top: 47, left: -12 }, // 6:30 o'clock (Bottom center left)
      { top: 42, left: -35 }, // 7:30 o'clock (Bottom far left)
      { top: 20, left: -45 }, // 9:00 o'clock (Left lower)
      { top: -20, left: -45 }, // 10:30 o'clock (Left upper)
      { top: -42, left: -35 }, // 11:00 o'clock (Top far left)
      { top: -47, left: -12 }, // 12:00 o'clock (Top center)
    ],
  };

  return positions[numPlayers] || [];
};

const CHIPS_PER_ENTRY = 100;

const getDisplayedChipResult = (player) => {
  if (player.finalTotalChips === 0) {
    return -((player.entries || 0) * CHIPS_PER_ENTRY);
  }
  return player.finalTotalChips;
};

const WideDisplayNewPage = ({
  onClose,
  players,
  setPlayers,
  groupId,
  tableId,
  isCapturing = false,
}) => {
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [showAsmachta, setShowAsmachta] = useState(false);
  const prevEntriesRef = useRef({});
  const [clickedPlayerId, setClickedPlayerId] = useState(null);
  const [showCountdown, setShowCountdown] = useState(false);
  const [showPlayerSelection, setShowPlayerSelection] = useState(false);
  const [countdownPlayer, setCountdownPlayer] = useState(null);
  const [clickTimes, setClickTimes] = useState([]);
  const [moneyChipsRelation, setMoneyChipsRelation] = useState(null);

  // 1. Set up the Firestore snapshot listener ONCE
  useEffect(() => {
    const playersRef = collection(
      db,
      `groups/${groupId}/tables/${tableId}/players`
    );

    const unsubscribe = onSnapshot(playersRef, (snapshot) => {
      const updatedPlayers = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setPlayers(updatedPlayers);
    });

    return () => unsubscribe(); // Clean up the listener on unmount
  }, [groupId, tableId, setPlayers]);

  useEffect(() => {
    const loadMoneyChipsRelation = async () => {
      try {
        const [tableSnap, groupSnap] = await Promise.all([
          getDoc(doc(db, `groups/${groupId}/tables/${tableId}`)),
          getDoc(doc(db, `groups/${groupId}`)),
        ]);

        const tableRelation = tableSnap.exists()
          ? tableSnap.data().moneyChipsRelation
          : null;
        const groupData = groupSnap.exists() ? groupSnap.data() : {};
        const groupRelation =
          groupData.moneyChipsRelation ??
          (groupData.forMoney && groupData.getChips
            ? Number(groupData.getChips) / Number(groupData.forMoney)
            : null);

        setMoneyChipsRelation(tableRelation ?? groupRelation ?? null);
      } catch (error) {
        console.error("Failed to load chips-to-money relation:", error);
      }
    };

    if (groupId && tableId) {
      loadMoneyChipsRelation();
    }
  }, [groupId, tableId]);

  // 2. React to changes in players data
  useEffect(() => {
    players.forEach((player) => {
      const prevEntry = prevEntriesRef.current[player.id];

      if (prevEntry !== undefined && player.entries > prevEntry) {
        console.log("Entry changed for player:", player.name);
        setSelectedPlayer(player);
        setShowAsmachta(true);
        playEntrySound(player.entries);
      }

      // Save current entry for next comparison
      prevEntriesRef.current[player.id] = player.entries;
    });
  }, [players]);

  // Example players array - replace with your actual data
  // const players = [
  //   { id: 1, name: "player 1" },
  //   { id: 2, name: "Player 2" },
  //   { id: 3, name: "Player 3" },
  //   { id: 4, name: "Player 4" },
  //   { id: 5, name: "Player 5" },
  //   { id: 6, name: "Player 6" },
  //   { id: 7, name: "Player 7" },
  //   { id: 8, name: "Player 8" },
  //   { id: 9, name: "Player 9" },
  //   // { id: 10, name: "Player 10" },
  //   // { id: 11, name: "Player 11" },
  //   // { id: 12, name: "Player 12" },
  //   // ... add more players as needed
  // ];

  const handleAddEntry = async (player) => {
    try {
      setClickedPlayerId(player.id);
      setTimeout(() => setClickedPlayerId(null), 300); // Remove animation class after 300ms

      const playerDocRef = doc(
        db,
        `groups/${groupId}/tables/${tableId}/players`,
        player.id
      );
      const playerSnapshot = await getDoc(playerDocRef);
      const playerData = playerSnapshot.data();

      // Update the entries field
      await updateDoc(playerDocRef, {
        timestamp: new Date().toISOString(),
        entries: increment(1),
      });

      // Add history record
      const historyCollectionRef = collection(
        db,
        `groups/${groupId}/tables/${tableId}/history`
      );
      await addDoc(historyCollectionRef, {
        playerId: player.id,
        playerName: player.name,
        timestamp: new Date().toISOString(),
        type: "entry_increased",
        updatedEntries: playerData.entries + 1,
      });
    } catch (error) {
      console.error("Error adding entry:", error);
      setClickedPlayerId(null); // Clear animation if there's an error
    }
  };

  const handleCloseAsmachta = () => {
    setShowAsmachta(false);
    setSelectedPlayer(null);
  };

  const handlePlayerSelect = (player) => {
    setCountdownPlayer(player);
    setShowPlayerSelection(false);
    setShowCountdown(true);
  };

  const handleStartCountdown = () => {
    setShowPlayerSelection(true);
  };

  const handleCloseCountdown = () => {
    setShowCountdown(false);
    setCountdownPlayer(null);
  };

  const handleTripleClick = () => {
    const currentTime = Date.now();

    // Add current click time and filter out clicks older than 1 second
    setClickTimes((prevTimes) => {
      const newTimes = [...prevTimes, currentTime].filter(
        (time) => currentTime - time <= 1000
      );

      // If we have 3 clicks within 1 second, trigger countdown
      if (newTimes.length >= 3) {
        setCountdownPlayer(null); // No specific player
        setShowCountdown(true);
        return []; // Reset click times
      }

      return newTimes;
    });
  };

  const positions = getPlayerPositions(players.length);

  React.useEffect(() => {
    document.body.style.overflow = "hidden";
    document.body.style.height = "100vh";
    document.documentElement.style.height = "100vh";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
      document.body.style.height = "";
      document.documentElement.style.height = "";
      document.documentElement.style.overflow = "";
    };
  }, []);

  const handleClose = () => {
    document.exitFullscreen().catch(() => {});
    onClose();
  };

  const totalHands = players.reduce(
    (sum, player) => sum + (player.entries || 0),
    0
  );
  const totalChips = totalHands * CHIPS_PER_ENTRY;
  const totalShekels =
    moneyChipsRelation && moneyChipsRelation > 0
      ? totalChips / moneyChipsRelation
      : null;
  const shekelLabel =
    totalShekels == null
      ? null
      : Number.isInteger(totalShekels)
      ? totalShekels.toLocaleString("he-IL")
      : totalShekels.toLocaleString("he-IL", {
          maximumFractionDigits: 2,
        });
  const isSeatingShare =
    isCapturing &&
    players.every((player) => (player.entries || 1) <= 1);

  return (
    <div id="wide-display-capture" className="fixed inset-0 z-50 bg-black">
      {showAsmachta && selectedPlayer && (
        <WideAsmachta player={selectedPlayer} onClose={handleCloseAsmachta} />
      )}

      {showPlayerSelection && (
        <PlayerSelectionModal
          isVisible={showPlayerSelection}
          players={players}
          onPlayerSelect={handlePlayerSelect}
          onClose={() => setShowPlayerSelection(false)}
        />
      )}

      {showCountdown && (
        <CountdownModal
          isVisible={showCountdown}
          selectedPlayer={countdownPlayer}
          onClose={handleCloseCountdown}
        />
      )}

      {!isCapturing && (
        <>
          {/* Close button */}
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 z-50 px-4 py-2 bg-gradient-to-r from-yellow-400 to-yellow-600 text-black font-bold rounded-lg shadow-lg hover:from-yellow-500 hover:to-yellow-700 transition-all flex items-center gap-2"
          >
            <span>Exit Full Screen</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 9V4.5M9 9H4.5M9 9 3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5 5.25 5.25"
              />
            </svg>
          </button>

          <button
            className="absolute top-4 left-4 z-50 px-4 py-2 bg-gradient-to-r from-green-400 to-green-600 text-black font-bold rounded-lg shadow-lg hover:from-green-500 hover:to-green-700 transition-all flex items-center gap-2"
            onClick={handleStartCountdown}
          >
            <span>התחל ספירה לאחור</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </button>
        </>
      )}

      <div
        className="w-screen h-screen flex items-center justify-center"
        onClick={handleTripleClick}
      >
        <div className="w-[70vw] h-[60vh] relative">
          {/* Table Image in the center */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full h-full flex items-center justify-center">
            <img
              src={tableHoriz}
              alt="Table"
              crossOrigin="anonymous"
              className="w-full h-full object-contain"
            />

            {!isSeatingShare && (
            <div className="absolute top-[70%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none text-center">
              <div className="rounded-2xl bg-black/50 px-5 py-1.5 shadow-lg backdrop-blur-[2px]">
                <div className="text-3xl font-bold tracking-wide text-yellow-300 drop-shadow">
                  {totalChips.toLocaleString("he-IL")}
                </div>
                {shekelLabel && (
                  <div className="text-base font-semibold text-yellow-100/90">
                    ({shekelLabel} ש״ח)
                  </div>
                )}
              </div>
            </div>
            )}

            {/* Players */}
            {players.map((player) => {
              const position = positions[player.order];
              if (!position) return null;
              const chipResult = getDisplayedChipResult(player);
              return (
                <div
                  key={player.id}
                  className="absolute w-28 h-28 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center"
                  style={{
                    top: `calc(50% + ${position.top}%)`,
                    left: `calc(50% + ${position.left}%)`,
                  }}
                >
                    {/* Calculate number position based on player position */}
                    {!isSeatingShare && (
                    <div
                      className={`absolute ${
                        // Top players (position.top < -20)
                        position.top < -20
                          ? "-top-12 left-1/2 -translate-x-1/2"
                          : // Bottom players (position.top > 20)
                          position.top > 20
                          ? "top-1/2 left-[96%] -translate-y-1/2"
                          : // Left side players (position.left < -20)
                          position.left < -20
                          ? "top-1/2 -left-12 -translate-y-1/2"
                          : // Right side players (position.left > 20)
                            "top-1/2 left-[96%] -translate-y-1/2"
                      }`}
                    >
                      <div className="relative w-8 h-8">
                        {/* Outer ring */}
                        <div
                          className={`absolute inset-0 bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-xl border-2 border-yellow-300 ${
                            player.finalTotalChips ||
                            player.finalTotalChips === 0
                              ? "opacity-20"
                              : ""
                          }`}
                        ></div>
                        {/* Inner circle */}
                        <div
                          className={`absolute inset-0.5 bg-gradient-to-br from-red-600 to-red-800 rounded-full flex items-center justify-center ${
                            player.finalTotalChips ||
                            player.finalTotalChips === 0
                              ? "opacity-20"
                              : ""
                          }`}
                        >
                          <span
                            className={`text-2xl font-bold text-yellow-300 font-casino ${
                              player.finalTotalChips ||
                              player.finalTotalChips === 0
                                ? "opacity-80"
                                : ""
                            }`}
                            // style={{ textShadow: "1px 1px 2px rgba(0,0,0,0.7)" }}
                          >
                            {player.entries}
                          </span>
                        </div>
                      </div>
                    </div>
                    )}
                    <div className="relative group">
                      <img
                        src={
                          player.entries >= 4 && player.sheepAvatarUrl
                            ? player.sheepAvatarUrl
                            : player.avatarUrl
                        }
                        alt={player.name + "sss"}
                        crossOrigin="anonymous"
                        className={`w-20 h-20 object-contain rounded-full transition-transform duration-300 ${
                          player.finalTotalChips || player.finalTotalChips === 0
                            ? "opacity-20"
                            : ""
                        } ${
                          clickedPlayerId === player.id
                            ? "scale-110 animate-pulse"
                            : ""
                        }`}
                      />
                      {/* Plus icon overlay on hover - only show if player hasn't left */}
                      {!(
                        player.finalTotalChips || player.finalTotalChips === 0
                      ) && (
                        <div
                          className={`absolute top-0 left-0 w-20 h-20 rounded-full bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer`}
                          onClick={() => handleAddEntry(player)}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                            stroke="currentColor"
                            className="w-12 h-12 text-white"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M12 4.5v15m7.5-7.5h-15"
                            />
                          </svg>
                        </div>
                      )}
                      {/* Show final chips for players who have left */}
                      {(player.finalTotalChips ||
                        player.finalTotalChips === 0) && (
                        <div className="absolute top-[85%] left-0 right-0 flex justify-center">
                          <span
                            className={`text-xl font-bold px-3 py-1 rounded-full ${
                              chipResult > 0
                                ? "bg-green-900 bg-opacity-50 text-green-400"
                                : "bg-red-900 bg-opacity-40 text-red-400 opacity-70"
                            }`}
                          >
                            {chipResult > 0 ? "+" : ""}
                            {chipResult}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="mt-2">
                      <span
                        className={`text-lg font-heebo font-bold text-black whitespace-nowrap ${
                          player.finalTotalChips || player.finalTotalChips === 0
                            ? "opacity-20"
                            : ""
                        }`}
                        style={{
                          fontFamily: "Rubik, sans-serif",
                          textShadow:
                            "-1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 1px 1px 0 #fff",
                          fontSize: "0.9rem",
                        }}
                      >
                        {player.name}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
        {/* Alexis White Logo */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
          <img
            src={alexisWhite}
            alt="Alexis"
            crossOrigin="anonymous"
            className="h-8 opacity-50 hover:opacity-100 transition-opacity"
          />
        </div>
      </div>
    </div>
  );
};

export default WideDisplayNewPage;
