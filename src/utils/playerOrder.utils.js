export function compactPlayerOrders(players) {
  return [...players]
    .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999))
    .map((player, index) => ({
      ...player,
      order: index,
    }));
}

export function ordersAreContiguous(players) {
  if (players.length === 0) return true;

  const sorted = [...players].sort(
    (a, b) => (a.order ?? 9999) - (b.order ?? 9999)
  );

  return sorted.every((player, index) => player.order === index);
}
