const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('./db');
const { startKafka } = require('./kafka');

const PROTO_PATH = path.join(__dirname, '../proto/billing.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, { keepCase: true, longs: String, enums: String, defaults: true, oneofs: true });
const billingProto = grpc.loadPackageDefinition(packageDef).billing;

async function generateBill(call, callback) {
  try {
    const { patientId, appointmentId, amount } = call.request;
    const db = await getDb();
    const bill = { id: uuidv4(), patientId, appointmentId, amount, status: 'unpaid' };
    await db.bills.insert(bill);
    callback(null, bill);
  } catch (err) { callback({ code: grpc.status.INTERNAL, message: err.message }); }
}

async function getBillsByPatient(call, callback) {
  try {
    const db = await getDb();
    const docs = await db.bills.find({ selector: { patientId: call.request.patientId } }).exec();
    callback(null, { bills: docs.map(d => d.toJSON()) });
  } catch (err) { callback({ code: grpc.status.INTERNAL, message: err.message }); }
}

async function payBill(call, callback) {
  try {
    const db = await getDb();
    const doc = await db.bills.findOne(call.request.id).exec();
    if (!doc) return callback({ code: grpc.status.NOT_FOUND, message: 'Bill not found' });
    await doc.patch({ status: 'paid' });
    callback(null, doc.toJSON());
  } catch (err) { callback({ code: grpc.status.INTERNAL, message: err.message }); }
}

function main() {
  const server = new grpc.Server();
  server.addService(billingProto.BillingService.service, {
    GenerateBill: generateBill,
    GetBillsByPatient: getBillsByPatient,
    PayBill: payBill
  });
  server.bindAsync('0.0.0.0:50053', grpc.ServerCredentials.createInsecure(), () => {
    console.log('Billing Service gRPC running on port 50053');
  });
  startKafka().catch(e => console.error('Kafka error (billing-service):', e.message));
}
main();