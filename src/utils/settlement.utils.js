const EPSILON = 0.005;

export function preferencesFromPlayers(players = []) {
  const preferences = {};
  players.forEach((player) => {
    preferences[player.id] = Array.isArray(player.preferredPayers)
      ? player.preferredPayers
      : [];
  });
  return preferences;
}

export function settleWithPreferences(players, nets, preferences = {}) {
  const remaining = nets.map((value) => roundAmount(value));
  const preferredTx = applyPreferredTransfers(players, remaining, preferences);
  const leftoverTx = minimalSettleFromNets(players, remaining);
  return mergeTransactions([...preferredTx, ...leftoverTx]);
}

function applyPreferredTransfers(players, remaining, preferences) {
  const indexById = {};
  players.forEach((playerId, index) => {
    indexById[playerId] = index;
  });

  const transactions = [];
  let progressed = true;

  while (progressed) {
    progressed = false;

    const debtorIndices = players
      .map((_, index) => index)
      .filter((index) => remaining[index] < -EPSILON)
      .sort((a, b) => remaining[a] - remaining[b]);

    for (const debtorIndex of debtorIndices) {
      if (remaining[debtorIndex] >= -EPSILON) continue;

      const debtorId = players[debtorIndex];
      const creditors = players
        .map((creditorId, creditorIndex) => ({
          id: creditorId,
          index: creditorIndex,
          credit: remaining[creditorIndex],
        }))
        .filter(
          (creditor) =>
            creditor.credit > EPSILON &&
            (preferences[creditor.id] || []).includes(debtorId)
        );

      if (!creditors.length) continue;

      const allocations = allocateProportionally(-remaining[debtorIndex], creditors);

      allocations.forEach(({ id, amount }) => {
        if (amount <= EPSILON) return;
        const creditorIndex = indexById[id];
        remaining[debtorIndex] = roundAmount(remaining[debtorIndex] + amount);
        remaining[creditorIndex] = roundAmount(remaining[creditorIndex] - amount);
        transactions.push([debtorId, id, amount]);
        progressed = true;
      });
    }
  }

  snapTinyBalances(remaining);
  return transactions;
}

function allocateProportionally(payable, creditors) {
  const totalCredit = creditors.reduce((sum, creditor) => sum + creditor.credit, 0);
  const amountToPay = Math.min(payable, totalCredit);

  if (amountToPay <= EPSILON || totalCredit <= EPSILON) {
    return [];
  }

  if (amountToPay + EPSILON >= totalCredit) {
    return creditors.map((creditor) => ({
      id: creditor.id,
      amount: roundAmount(creditor.credit),
    }));
  }

  const shares = creditors.map((creditor) => {
    const exact = amountToPay * (creditor.credit / totalCredit);
    const floored = Math.floor(exact * 100 + 1e-8) / 100;
    return {
      id: creditor.id,
      credit: creditor.credit,
      amount: floored,
      remainder: exact - floored,
    };
  });

  let leftover = roundAmount(
    amountToPay - shares.reduce((sum, share) => sum + share.amount, 0)
  );

  shares.sort((a, b) => b.remainder - a.remainder);

  let guard = 0;
  while (leftover > EPSILON && guard < shares.length * 200) {
    const share = shares[guard % shares.length];
    const room = roundAmount(share.credit - share.amount);
    if (room > EPSILON) {
      const add = Math.min(0.01, leftover, room);
      share.amount = roundAmount(share.amount + add);
      leftover = roundAmount(leftover - add);
    }
    guard += 1;
  }

  return shares
    .filter((share) => share.amount > EPSILON)
    .map((share) => ({ id: share.id, amount: share.amount }));
}

function mergeTransactions(transactions) {
  const merged = new Map();

  transactions.forEach(([debtor, creditor, amount]) => {
    if (Math.abs(amount) <= EPSILON) return;
    const key = `${debtor}=>${creditor}`;
    const current = merged.get(key) || { debtor, creditor, amount: 0 };
    current.amount = roundAmount(current.amount + amount);
    merged.set(key, current);
  });

  return [...merged.values()]
    .filter((tx) => tx.amount > EPSILON)
    .map((tx) => [tx.debtor, tx.creditor, tx.amount]);
}

function minimalSettleFromNets(players, nets) {
  const balances = [];
  nets.forEach((value, index) => {
    if (Math.abs(value) > EPSILON) {
      balances.push([index, value]);
    }
  });

  if (balances.length === 0) {
    return [];
  }

  const idxMap = balances.map((balance) => balance[0]);
  const amounts = balances.map((balance) => balance[1]);
  const memo = new Map();

  function dfs(state) {
    const key = JSON.stringify(state);
    if (memo.has(key)) {
      return memo.get(key);
    }

    const amts = state.slice();

    let start = 0;
    while (start < amts.length && Math.abs(amts[start]) <= EPSILON) {
      start++;
    }

    if (start >= amts.length) {
      const res = [0, []];
      memo.set(key, res);
      return res;
    }

    if (start === amts.length - 1) {
      if (Math.abs(amts[start]) > EPSILON) {
        const res = [Infinity, []];
        memo.set(key, res);
        return res;
      }
      const res = [0, []];
      memo.set(key, res);
      return res;
    }

    let bestCount = Infinity;
    let bestPath = [];

    for (let j = start + 1; j < amts.length; j++) {
      if (amts[start] * amts[j] < 0) {
        const origI = amts[start];
        const origJ = amts[j];
        const payment = Math.min(Math.abs(origI), Math.abs(origJ));
        const sum = origI + origJ;

        if (Math.abs(origI) > Math.abs(origJ)) {
          amts[start] = sum;
          amts[j] = 0;
        } else if (Math.abs(origI) < Math.abs(origJ)) {
          amts[start] = 0;
          amts[j] = sum;
        } else {
          amts[start] = 0;
          amts[j] = 0;
        }

        const [subCount, subPath] = dfs(amts);
        const thisTx = buildTransaction(idxMap, start, j, origI, payment);
        const candidateCount = 1 + subCount;
        const candidatePath = [thisTx, ...subPath];

        if (candidateCount < bestCount) {
          bestCount = candidateCount;
          bestPath = candidatePath;
        }

        amts[start] = origI;
        amts[j] = origJ;
      }
    }

    const result = [bestCount, bestPath];
    memo.set(key, result);
    return result;
  }

  function buildTransaction(idxMap, i, j, amtI, payment) {
    let debtorIndex;
    let creditorIndex;
    if (amtI < 0) {
      debtorIndex = idxMap[i];
      creditorIndex = idxMap[j];
    } else {
      debtorIndex = idxMap[j];
      creditorIndex = idxMap[i];
    }

    return [players[debtorIndex], players[creditorIndex], roundAmount(payment)];
  }

  const [bestCount, path] = dfs(amounts);

  if (bestCount === Infinity) {
    return [];
  }

  return path.filter((tx) => tx[2] > EPSILON);
}

function roundAmount(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function snapTinyBalances(nets) {
  nets.forEach((value, index) => {
    if (Math.abs(value) <= EPSILON) {
      nets[index] = 0;
    }
  });
}
