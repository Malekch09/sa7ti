const { createRxDatabase } = require('rxdb');
const { getRxStorageMemory } = require('rxdb/plugins/storage-memory');

const billSchema = {
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 100 },
    patientId: { type: 'string' },
    appointmentId: { type: 'string' },
    amount: { type: 'number' },
    status: { type: 'string' }
  },
  required: ['id', 'patientId', 'appointmentId', 'amount', 'status']
};

let dbPromise;
async function getDb() {
  if (dbPromise) return dbPromise;
  dbPromise = (async () => {
    const db = await createRxDatabase({ name: 'billingdb', storage: getRxStorageMemory() });
    await db.addCollections({ bills: { schema: billSchema } });
    return db;
  })();
  return dbPromise;
}
module.exports = { getDb };