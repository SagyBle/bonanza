import { useEffect, useRef, useState } from "react";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../config/firebase";
import shufflePlayers from "../utils/shufflePlayers";
import {
  compactPlayerOrders,
  ordersAreContiguous,
} from "../utils/playerOrder.utils";

function persistPlayerOrders(groupId, tableId, players) {
  players.forEach((player) => {
    const playerRef = doc(
      db,
      `groups/${groupId}/tables/${tableId}/players`,
      player.id
    );
    updateDoc(playerRef, { order: player.order }).catch((err) =>
      console.error("Failed to save order for player:", player.id, err)
    );
  });
}

export default function useShuffledPlayers(groupId, tableId) {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const initialized = useRef(false);

  useEffect(() => {
    if (!groupId || !tableId) return;

    const playersRef = collection(
      db,
      `groups/${groupId}/tables/${tableId}/players`
    );

    const unsubscribe = onSnapshot(playersRef, (snapshot) => {
      const incomingPlayers = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      if (!initialized.current) {
        const allHaveOrder = incomingPlayers.every(
          (p) => typeof p.order === "number"
        );

        if (allHaveOrder) {
          const sorted = [...incomingPlayers].sort((a, b) => a.order - b.order);
          if (ordersAreContiguous(sorted)) {
            setPlayers(sorted);
          } else {
            const compacted = compactPlayerOrders(sorted);
            setPlayers(compacted);
            persistPlayerOrders(groupId, tableId, compacted);
          }
        } else {
          // First-time table load — shuffle and persist order
          const shuffled = shufflePlayers(incomingPlayers);
          setPlayers(shuffled);
          persistPlayerOrders(groupId, tableId, shuffled);
        }

        initialized.current = true;
      } else {
        setPlayers((prevPlayers) => {
          const updatedMap = new Map(incomingPlayers.map((p) => [p.id, p]));

          const merged = prevPlayers
            .filter((p) => updatedMap.has(p.id))
            .map((p) => updatedMap.get(p.id))
            .concat(
              incomingPlayers.filter(
                (p) => !prevPlayers.some((prev) => prev.id === p.id)
              )
            )
            .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));

          return ordersAreContiguous(merged)
            ? merged
            : compactPlayerOrders(merged);
        });

        if (!ordersAreContiguous(incomingPlayers) && incomingPlayers.length > 0) {
          persistPlayerOrders(
            groupId,
            tableId,
            compactPlayerOrders(incomingPlayers)
          );
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [groupId, tableId]);

  if (players) {
    players.sort((a, b) => a.order - b.order);
  }
  return { players, loading, setPlayers };
}
