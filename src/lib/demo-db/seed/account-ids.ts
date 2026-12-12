/**
 * Fixed ids of the development accounts created by `npm run db:seed`.
 * TEMP BRIDGE (auth phase): the demo commerce and progress data (orders, entitlements, attempts)
 * still lives in the demo store and points at these accounts. Remove with the demo store.
 */
export const ACCOUNT_IDS = {
  admin: "66a000000000000000000001",
  parents: {
    sarah: "66a0000000000000000000a1",
    nadia: "66a0000000000000000000a2",
    james: "66a0000000000000000000a4",
    emma: "66a0000000000000000000a5",
  },
  children: {
    ayaan: "66a0000000000000000000c1",
    zara: "66a0000000000000000000c2",
    leo: "66a0000000000000000000c3",
    mia: "66a0000000000000000000c4",
  },
} as const;
