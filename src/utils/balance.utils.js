import { settleWithPreferences } from "./settlement.utils";

export function minimalSettlement(playersData, preferences = {}) {
  /**
   * playersData = [
   *   { user: "marko",   buy_ins: 3, final_value: 0   },
   *   { user: "yuval",   buy_ins: 4, final_value: 0   },
   *   ...
   * ]
   *
   * - "buy_ins" is how many times they joined; each costs 50.
   *   So total money invested = buy_ins * 50.
   * - "final_value" is how much they ended up with.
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
  const buyIns = playersData.map((d) => d.buy_ins * 100);
  const finals = playersData.map((d) => d.final_value);
  const net = players.map((_, i) => finals[i] - buyIns[i]);

  console.log({ net });

  return settleWithPreferences(players, net, preferences);
}

function validateTransactions(playersData, transactions) {
  /*
   * We'll compute the net array: net[i] = final_value - (buy_ins * 50).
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
  const net = playersData.map((d) => d.final_value - d.buy_ins * 50);

  // Apply transactions
  transactions.forEach(([debtor, creditor, amt]) => {
    const dIdx = nameToIndex[debtor];
    const cIdx = nameToIndex[creditor];
    net[dIdx] += amt;
    net[cIdx] -= amt;
  });

  // Check if all zero
  return net.every((n) => n === 0);
}

// const testCases = [
//   {
//     description: "Case 1 - Example from question",
//     data: [
//       { user: "marko", buy_ins: 3, final_value: 0 }, // invests 3*50=150
//       { user: "yuval", buy_ins: 4, final_value: 0 }, // invests 200
//       { user: "yahalom", buy_ins: 2, final_value: 100 }, // invests 100
//       { user: "sasson", buy_ins: 3, final_value: 150 }, // invests 150
//       { user: "bachar", buy_ins: 2, final_value: 0 }, // invests 100
//       { user: "tayeb", buy_ins: 4, final_value: 50 }, // invests 200
//       { user: "bartal", buy_ins: 3, final_value: 175 }, // invests 150
//       { user: "bitton", buy_ins: 2, final_value: 325 }, // invests 100
//       { user: "blecher", buy_ins: 1, final_value: 500 }, // invests 50
//       { user: "koren", buy_ins: 2, final_value: 0 }, // invests 100
//     ],
//   },
//   {
//     description: "Case 2 - Simple 3-player test",
//     data: [
//       // invests 50, ends 0 => net -50
//       { user: "Alice", buy_ins: 1, final_value: 0 },
//       // invests 50, ends 25 => net -25
//       { user: "Bob", buy_ins: 1, final_value: 25 },
//       // invests 50, ends 75 => net +25
//       { user: "Charlie", buy_ins: 1, final_value: 125 },
//     ],
//   },
//   {
//     description: "Case 3 - Everyone zero net",
//     data: [
//       // invests 100, ends 100 => net 0
//       { user: "Foo", buy_ins: 2, final_value: 100 },
//       // invests 150, ends 150 => net 0
//       { user: "Bar", buy_ins: 3, final_value: 150 },
//     ],
//   },
//   {
//     description: "Case 4 - 4 players (2 owe, 2 are owed)",
//     data: [
//       // invests 50, ends 0 => net -50
//       { user: "A", buy_ins: 1, final_value: 0 },

//       // invests 50, ends 25 => net -25
//       { user: "B", buy_ins: 1, final_value: 25 },

//       // invests 50, ends 50 => net 0
//       { user: "C", buy_ins: 1, final_value: 75 },

//       // invests 50, ends 100 => net +50
//       { user: "D", buy_ins: 1, final_value: 100 },
//     ],
//   },
// ];

// function runAllTests() {
//   testCases.forEach(({ description, data }, idx) => {
//     console.log("=============================================");
//     console.log(`Test #${idx + 1}: ${description}\n`);

//     const txs = minimalSettlement(data);
//     txs.forEach(([debtor, creditor, amt]) => {
//       console.log(`  ${debtor} pays ${creditor} => ${amt}`);
//     });

//     const valid = validateTransactions(data, txs);
//     console.log(`\nNumber of transactions: ${txs.length}`);
//     console.log(`Valid Settlement?  ${valid}\n`);
//   });
// }

// runAllTests();
