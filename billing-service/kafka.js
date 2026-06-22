const { Kafka } = require('kafkajs');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('./db');

const kafka = new Kafka({ clientId: 'billing-service', brokers: ['localhost:9092'] });
const consumer = kafka.consumer({ groupId: 'billing-service-group' });

async function startKafka() {
  await consumer.connect();
  await consumer.subscribe({ topic: 'appointment.completed', fromBeginning: false });
  await consumer.run({
    eachMessage: async ({ message }) => {
      const appointment = JSON.parse(message.value.toString());
      console.log('[billing-service] received appointment.completed:', appointment);
      const db = await getDb();
      const bill = { id: uuidv4(), patientId: appointment.patientId, appointmentId: appointment.id, amount: 50.0, status: 'unpaid' };
      await db.bills.insert(bill);
      console.log('[billing-service] auto-generated bill:', bill);
    }
  });
}
module.exports = { startKafka };