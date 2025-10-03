// const express = require("express");
// const client = require("prom-client");

// const app = express();
// app.use(express.json());

// const register = new client.Registry();
// client.collectDefaultMetrics({ register });

// // Metrics
// const notificationsSent = new client.Counter({
//   name: "notifications_sent_total",
//   help: "Total notifications sent",
//   labelNames: ["type"]
// });

// const failedNotifications = new client.Counter({
//   name: "notifications_failed_total",
//   help: "Total failed notifications"
// });

// const queueGauge = new client.Gauge({
//   name: "notification_queue_length",
//   help: "Number of pending notifications in queue"
// });

// const httpRequestDuration = new client.Histogram({
//   name: "http_request_duration_seconds",
//   help: "Duration of HTTP requests in seconds",
//   labelNames: ["method", "route", "status_code"],
//   buckets: [0.1, 0.3, 0.5, 1, 2, 5]
// });

// register.registerMetric(notificationsSent);
// register.registerMetric(failedNotifications);
// register.registerMetric(queueGauge);
// register.registerMetric(httpRequestDuration);

// // Fake notification queue
// let notificationQueue = [];
// queueGauge.set(notificationQueue.length);

// // Middleware for timing
// app.use((req, res, next) => {
//   const end = httpRequestDuration.startTimer();
//   res.on("finish", () => {
//     end({ method: req.method, route: req.route?.path || req.path, status_code: res.statusCode });
//   });
//   next();
// });

// // Send notification
// app.post("/notify", (req, res) => {
//   const { userId, type, message } = req.body;
//   // Simulate random failure
//   if (Math.random() < 0.2) {
//     failedNotifications.inc();
//     return res.status(500).json({ error: "Notification failed" });
//   }
//   notificationsSent.inc({ type });
//   console.log(`📨 ${type.toUpperCase()} sent to User ${userId}: ${message}`);
//   res.json({ status: "sent", userId, type, message });
// });

// // Queue notification (simulates delay)
// app.post("/queue", (req, res) => {
//   notificationQueue.push(req.body);
//   queueGauge.set(notificationQueue.length);
//   res.json({ status: "queued", queueLength: notificationQueue.length });
// });

// // Process queue (simulate worker)
// setInterval(() => {
//   if (notificationQueue.length > 0) {
//     const job = notificationQueue.shift();
//     notificationsSent.inc({ type: job.type });
//     queueGauge.set(notificationQueue.length);
//     console.log(`✅ Processed queued notification for User ${job.userId}`);
//   }
// }, 5000);

// // Metrics endpoint
// app.get("/metrics", async (req, res) => {
//   res.set("Content-Type", register.contentType);
//   res.end(await register.metrics());
// });

// app.listen(3003, () => console.log("✅ Notifications service on port 3003"));



































const express = require("express");
const client = require("prom-client");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

// Get port dynamically for cloud (Render provides process.env.PORT)
const PORT = process.env.PORT || 3003;

const register = new client.Registry();
client.collectDefaultMetrics({ register });

// Metrics
const notificationsSent = new client.Counter({
  name: "notifications_sent_total",
  help: "Total notifications sent",
  labelNames: ["type"],
});

const failedNotifications = new client.Counter({
  name: "notifications_failed_total",
  help: "Total failed notifications",
});

const queueGauge = new client.Gauge({
  name: "notification_queue_length",
  help: "Number of pending notifications in queue",
});

const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5],
});

register.registerMetric(notificationsSent);
register.registerMetric(failedNotifications);
register.registerMetric(queueGauge);
register.registerMetric(httpRequestDuration);

// Fake notification queue
let notificationQueue = [];
queueGauge.set(notificationQueue.length);

// Middleware for timing
app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on("finish", () => {
    end({
      method: req.method,
      route: req.route?.path || req.path,
      status_code: res.statusCode,
    });
  });
  next();
});

// Health check for Render
app.get("/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// Send notification
app.post("/notify", (req, res) => {
  const { userId, type, message } = req.body;
  if (!userId || !type || !message) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  // Simulate random failure
  if (Math.random() < 0.2) {
    failedNotifications.inc();
    return res.status(500).json({ error: "Notification failed" });
  }

  notificationsSent.inc({ type });
  console.log(`📨 ${type.toUpperCase()} sent to User ${userId}: ${message}`);
  res.json({ status: "sent", userId, type, message });
});

// Queue notification (simulates delay)
app.post("/queue", (req, res) => {
  if (!req.body.userId || !req.body.type) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  notificationQueue.push(req.body);
  queueGauge.set(notificationQueue.length);
  res.json({ status: "queued", queueLength: notificationQueue.length });
});

// Process queue (simulate worker)
setInterval(() => {
  if (notificationQueue.length > 0) {
    const job = notificationQueue.shift();
    notificationsSent.inc({ type: job.type });
    queueGauge.set(notificationQueue.length);
    console.log(`✅ Processed queued notification for User ${job.userId}`);
  }
}, 5000);

// Metrics endpoint
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

// Start server
app.listen(PORT, () => console.log(`✅ Notifications service running on port ${PORT}`));
