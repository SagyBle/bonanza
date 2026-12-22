import { useEffect, useMemo, useRef, useState } from "react";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../config/firebase";

const PlayerPaymentPreferences = ({ groupId }) => {
  const [players, setPlayers] = useState([]);
  const [open, setOpen] = useState(false);
  const [playerFilter, setPlayerFilter] = useState("");
  const [expandedPlayerId, setExpandedPlayerId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!groupId) return;

    const playersRef = collection(db, `groups/${groupId}/generalPlayers`);
    const unsubscribe = onSnapshot(
      playersRef,
      (snapshot) => {
        const nextPlayers = snapshot.docs
          .map((playerDoc) => ({
            id: playerDoc.id,
            ...playerDoc.data(),
            preferredPayers: Array.isArray(playerDoc.data().preferredPayers)
              ? playerDoc.data().preferredPayers
              : [],
          }))
          .sort((a, b) => (a.name || "").localeCompare(b.name || "", "he"));
        setPlayers(nextPlayers);
      },
      (err) => {
        console.error("Error loading general players:", err);
        setError("שגיאה בטעינת רשימת השחקנים");
      }
    );

    return () => unsubscribe();
  }, [groupId]);

  const playersById = useMemo(() => {
    const map = {};
    players.forEach((player) => {
      map[player.id] = player;
    });
    return map;
  }, [players]);

  const visiblePlayers = useMemo(() => {
    const query = playerFilter.trim().toLowerCase();
    if (!query) return players;
    return players.filter((player) =>
      (player.name || "").toLowerCase().includes(query)
    );
  }, [players, playerFilter]);

  const savePreferredPayers = async (playerId, preferredPayers) => {
    setSavingId(playerId);
    setError("");
    try {
      await updateDoc(doc(db, `groups/${groupId}/generalPlayers`, playerId), {
        preferredPayers,
      });
    } catch (err) {
      console.error("Failed to save preferred payers:", err);
      setError("שמירת ההעדפות נכשלה. נסו שוב.");
    } finally {
      setSavingId(null);
    }
  };

  const handleAddPreferredPayer = async (player, payerId) => {
    if (!payerId || payerId === player.id) return;
    if (player.preferredPayers.includes(payerId)) return;
    await savePreferredPayers(player.id, [...player.preferredPayers, payerId]);
  };

  const handleRemovePreferredPayer = async (player, payerId) => {
    await savePreferredPayers(
      player.id,
      player.preferredPayers.filter((id) => id !== payerId)
    );
  };

  return (
    <div className="p-2 sm:p-4 max-w-2xl mx-auto w-full mt-4" dir="rtl">
      <div className="bg-white border border-gray-300 rounded-2xl shadow-md overflow-visible">
        <div
          onClick={() => setOpen(!open)}
          className="flex justify-between items-center p-4 cursor-pointer bg-gray-100 rounded-t-2xl hover:bg-gray-200 select-none"
        >
          <h1 className="text-lg sm:text-xl font-semibold text-blue-800">
            העדפות קבלת כסף
          </h1>
          <span className="text-lg text-gray-600">{open ? "▲" : "▼"}</span>
        </div>

        {open && (
          <div className="p-3 sm:p-4 space-y-4">
            <p className="text-sm text-gray-600">
              כל שחקן יכול לבחור ממי הוא מעדיף לקבל כסף. בחישוב ההעברות תינתן
              עדיפות להעברות האלה, אם הן אפשריות לפי היתרות.
            </p>

            {error && (
              <div className="p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm">
                {error}
              </div>
            )}

            {players.length === 0 ? (
              <p className="text-gray-500 text-sm">אין עדיין שחקנים בקבוצה.</p>
            ) : (
              <>
                <input
                  type="text"
                  value={playerFilter}
                  onChange={(e) => setPlayerFilter(e.target.value)}
                  placeholder="חפש שחקן..."
                  className="w-full p-2 border border-gray-300 rounded-lg"
                />

                <ul className="space-y-3">
                  {visiblePlayers.map((player) => {
                    const isExpanded = expandedPlayerId === player.id;
                    const preferredNames = player.preferredPayers
                      .map((id) => playersById[id]?.name)
                      .filter(Boolean);

                    return (
                      <li
                        key={player.id}
                        className="relative border border-gray-200 rounded-xl p-3 bg-gray-50 overflow-visible"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPlayerId(isExpanded ? null : player.id)
                          }
                          className="w-full flex justify-between items-start gap-3 text-right"
                        >
                          <div>
                            <h2 className="font-semibold text-gray-800">
                              {player.name}
                            </h2>
                            <p className="text-sm text-gray-600 mt-1">
                              {preferredNames.length
                                ? `מעדיף לקבל מ: ${preferredNames.join(", ")}`
                                : "אין העדפות שמורות"}
                            </p>
                          </div>
                          <span className="text-gray-500">
                            {isExpanded ? "▲" : "▼"}
                          </span>
                        </button>

                        {isExpanded && (
                          <PreferredPayerEditor
                            player={player}
                            players={players}
                            playersById={playersById}
                            saving={savingId === player.id}
                            onAdd={handleAddPreferredPayer}
                            onRemove={handleRemovePreferredPayer}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const PreferredPayerEditor = ({
  player,
  players,
  playersById,
  saving,
  onAdd,
  onRemove,
}) => {
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef(null);

  const availablePlayers = players.filter(
    (candidate) =>
      candidate.id !== player.id &&
      !player.preferredPayers.includes(candidate.id)
  );

  const filteredPlayers = query.trim()
    ? availablePlayers.filter((candidate) =>
        (candidate.name || "")
          .toLowerCase()
          .includes(query.trim().toLowerCase())
      )
    : availablePlayers;

  const handleSelect = async (payer) => {
    await onAdd(player, payer.id);
    setQuery("");
    setHighlightedIndex(-1);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const handleKeyDown = (e) => {
    if (!filteredPlayers.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredPlayers.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const selected =
        highlightedIndex >= 0
          ? filteredPlayers[highlightedIndex]
          : filteredPlayers[0];
      if (selected) handleSelect(selected);
    } else if (e.key === "Escape") {
      setQuery("");
      setHighlightedIndex(-1);
    }
  };

  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap gap-2">
        {player.preferredPayers.length === 0 && (
          <span className="text-sm text-gray-500">לא נבחרו שחקנים</span>
        )}
        {player.preferredPayers.map((payerId) => (
          <span
            key={payerId}
            className="flex items-center gap-2 bg-blue-600 text-white py-1 px-3 rounded-full text-sm"
          >
            {playersById[payerId]?.name || "שחקן לא ידוע"}
            <button
              type="button"
              onClick={() => onRemove(player, payerId)}
              className="text-white hover:text-red-200"
              disabled={saving}
              aria-label="הסר העדפה"
            >
              ×
            </button>
          </span>
        ))}
      </div>

      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlightedIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder="חפש שחקן להוספה..."
          disabled={saving}
          className="w-full p-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder:text-gray-400"
        />

        {query.trim() && filteredPlayers.length > 0 && (
          <ul className="relative z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-40 overflow-y-auto text-right text-gray-900">
            {filteredPlayers.map((candidate, index) => (
              <li
                key={candidate.id}
                onClick={() => handleSelect(candidate)}
                className={`p-2 cursor-pointer hover:bg-blue-50 ${
                  index === highlightedIndex ? "bg-blue-100" : ""
                }`}
              >
                {candidate.name}
              </li>
            ))}
          </ul>
        )}

        {query.trim() && filteredPlayers.length === 0 && (
          <p className="mt-1 text-sm text-gray-500">לא נמצאו שחקנים תואמים</p>
        )}
      </div>

      {saving && <p className="text-xs text-gray-500">שומר...</p>}
    </div>
  );
};

export default PlayerPaymentPreferences;
