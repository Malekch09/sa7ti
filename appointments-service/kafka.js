const { Kafka } = require('kafkajs');
const kafka = new Kafka({ clientId: 'appointments-service', brokers: ['localhost:9092'] });
const producer = kafka.producer();
let connected = false;

async function connectProducer() {
  if (!connected) {
    await producer.connect();
    connected = true;
    console.log('[appointments-service] Kafka producer connected');
  }
}

async function publishAppointmentScheduled(appointment) {
  await connectProducer();
  await producer.send({ topic: 'appointment.scheduled', messages: [{ value: JSON.stringify(appointment) }] });
  console.log('[appointments-service] published appointment.scheduled');
}

async function publishAppointmentCompleted(appointment) {
  await connectProducer();
  await producer.send({ topic: 'appointment.completed', messages: [{ value: JSON.stringify(appointment) }] });
  console.log('[appointments-service] published appointment.completed');
}

module.exports = { publishAppointmentScheduled, publishAppointmentCompleted };