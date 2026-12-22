import { settleWithPreferences } from "./settlement.utils";

export function generalMinimalSettlement(playersData, preferences = {}) {
  /**
   * playersData = [
   *   { user: "marko",   amountPaid: 3, amountDue: 0   },
   *   { user: "yuval",   amountPaid: 4, amountDue: 0   },
   *   ...
   * ]
   *
   * - "amountPaid" is the total money they invested.
   * - "amountDue" is how much they ended up with.
   *
   * preferences = { [creditorId]: [preferredPayerId, ...] }
   *
   * Returns an array of transactions:
   *   [ [debtorName, creditorName, amount], ... ]
   *
   * Preferred payer pairs are settled first. Remaining balances use
   * a minimal number of pairwise transactions (Optimal Account Balancing).
   */

  const players = playersData.map((d) => d.user);
  const amountPaid = playersData.map((d) => d.amountPaid);
  const amountDue = playersData.map((d) => d.amountDue);
  const net = players.map((_, i) => amountDue[i] - amountPaid[i]);

  return settleWithPreferences(players, net, preferences);
}

// ---------------------------------------------------------
// 2) A checker function to validate correctness
// ---------------------------------------------------------
function validateTransactions(playersData, transactions) {
  /*
   * We'll compute the net array: net[i] = amountDue[i] - amountPaid[i].
   * Then for each transaction (debtor, creditor, amount):
   *   net[debtorIndex]   += amount
   *   net[creditorIndex] -= amount
   * If at the end all net[i] == 0, it's valid.
   */

  // Build name->index map
  const nameToIndex = {};
  playersData.forEach((d, i) => {
    nameToIndex[d.user] = i;
  });

  // net[i]
  const net = playersData.map((d) => d.amountDue - d.amountPaid);

  // Apply transactions
  transactions.forEach(([debtor, creditor, amt]) => {
    const dIdx = nameToIndex[debtor];
    const cIdx = nameToIndex[creditor];
    net[dIdx] += amt;
    net[cIdx] -= amt;
  });

  return net.every((n) => n === 0);
}

// ---------------------------------------------------------
// 3) Example test cases
// ---------------------------------------------------------
const testCases = [
  {
    description: "Simple 3-player test",
    data: [
      { user: "Alice", amountPaid: 100, amountDue: 0 },
      { user: "Bob", amountPaid: 0, amountDue: 100 },
      { user: "Charlie", amountPaid: 0, amountDue: 0 },
    ],
  },
  {
    description: "4 players (2 owe, 2 are owed)",
    data: [
      { user: "A", amountPaid: 900, amountDue: 0 },
      { user: "B", amountPaid: 0, amountDue: 150 },
      { user: "C", amountPaid: 0, amountDue: 600 },
      { user: "D", amountPaid: 0, amountDue: 150 },
    ],
  },
];
