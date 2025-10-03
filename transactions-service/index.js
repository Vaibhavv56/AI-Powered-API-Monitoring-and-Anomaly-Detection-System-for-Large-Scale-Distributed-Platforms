const express = require("express");
const client = require("prom-client");

const app = express();
app.use(express.json());

const register = new client.Registry();
client.collectDefaultMetrics({ register });

// Metrics
const transactionCounter = new client.Counter({
  name: "transactions_total",
  help: "Total number of transactions",
  labelNames: ["type"]
});

const transactionFailures = new client.Counter({
  name: "transaction_failures_total",
  help: "Total number of failed transactions"
});

const balanceGauge = new client.Gauge({
  name: "account_balance",
  help: "Balance of each account",
  labelNames: ["accountId"]
});

const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5]
});

register.registerMetric(transactionCounter);
register.registerMetric(transactionFailures);
register.registerMetric(balanceGauge);
register.registerMetric(httpRequestDuration);

// In-memory accounts
let accounts = {
  1: { id: 1, name: "Alice", balance: 1000 },
  2: { id: 2, name: "Bob", balance: 500 }
};
Object.values(accounts).forEach(acc => balanceGauge.set({ accountId: acc.id }, acc.balance));

// Middleware for timing
app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on("finish", () => {
    end({ method: req.method, route: req.route?.path || req.path, status_code: res.statusCode });
  });
  next();
});

// Deposit
app.post("/deposit", (req, res) => {
  const { accountId, amount } = req.body;
  if (!accounts[accountId]) {
    transactionFailures.inc();
    return res.status(404).json({ error: "Account not found" });
  }
  accounts[accountId].balance += amount;
  transactionCounter.inc({ type: "deposit" });
  balanceGauge.set({ accountId }, accounts[accountId].balance);
  res.json(accounts[accountId]);
});

// Withdraw
app.post("/withdraw", (req, res) => {
  const { accountId, amount } = req.body;
  if (!accounts[accountId]) {
    transactionFailures.inc();
    return res.status(404).json({ error: "Account not found" });
  }
  if (accounts[accountId].balance < amount) {
    transactionFailures.inc();
    return res.status(400).json({ error: "Insufficient funds" });
  }
  accounts[accountId].balance -= amount;
  transactionCounter.inc({ type: "withdraw" });
  balanceGauge.set({ accountId }, accounts[accountId].balance);
  res.json(accounts[accountId]);
});

// Transfer
app.post("/transfer", (req, res) => {
  const { fromId, toId, amount } = req.body;
  if (!accounts[fromId] || !accounts[toId]) {
    transactionFailures.inc();
    return res.status(404).json({ error: "Invalid accounts" });
  }
  if (accounts[fromId].balance < amount) {
    transactionFailures.inc();
    return res.status(400).json({ error: "Insufficient funds" });
  }
  accounts[fromId].balance -= amount;
  accounts[toId].balance += amount;
  transactionCounter.inc({ type: "transfer" });

  balanceGauge.set({ accountId: fromId }, accounts[fromId].balance);
  balanceGauge.set({ accountId: toId }, accounts[toId].balance);

  res.json({ from: accounts[fromId], to: accounts[toId] });
});

// Metrics
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

app.listen(3002, () => console.log("✅ Transactions service on port 3002"));
































// const express = require("express");
// const client = require("prom-client");
// const winston = require("winston");
// require("winston-loki");

// const app = express();
// app.use(express.json());

// // ---------------- Loki Setup ----------------
// const logger = winston.createLogger({
//   transports: [
//     new winston.transports.Loki({
//       host: "http://localhost:3100",   // Loki URL
//       labels: { service: "transactions-service" }, // Add service label
//       json: true,
//       format: winston.format.json()
//     })
//   ]
// });

// // ---------------- Prometheus Setup ----------------
// const register = new client.Registry();
// client.collectDefaultMetrics({ register });

// // Metrics
// const transactionCounter = new client.Counter({
//   name: "transactions_total",
//   help: "Total number of transactions",
//   labelNames: ["type"]
// });

// const transactionFailures = new client.Counter({
//   name: "transaction_failures_total",
//   help: "Total number of failed transactions"
// });

// const balanceGauge = new client.Gauge({
//   name: "account_balance",
//   help: "Balance of each account",
//   labelNames: ["accountId"]
// });

// const httpRequestDuration = new client.Histogram({
//   name: "http_request_duration_seconds",
//   help: "Duration of HTTP requests in seconds",
//   labelNames: ["method", "route", "status_code"],
//   buckets: [0.1, 0.3, 0.5, 1, 2, 5]
// });

// register.registerMetric(transactionCounter);
// register.registerMetric(transactionFailures);
// register.registerMetric(balanceGauge);
// register.registerMetric(httpRequestDuration);

// // In-memory accounts
// let accounts = {
//   1: { id: 1, name: "Alice", balance: 1000 },
//   2: { id: 2, name: "Bob", balance: 500 }
// };
// Object.values(accounts).forEach(acc => balanceGauge.set({ accountId: acc.id }, acc.balance));

// // Middleware for timing
// app.use((req, res, next) => {
//   const end = httpRequestDuration.startTimer();
//   res.on("finish", () => {
//     end({ method: req.method, route: req.route?.path || req.path, status_code: res.statusCode });
//   });
//   next();
// });

// // ---------------- Endpoints ----------------

// // Deposit
// app.post("/deposit", (req, res) => {
//   const { accountId, amount } = req.body;
//   if (!accounts[accountId]) {
//     transactionFailures.inc();
//     logger.error("Deposit failed: Account not found", { accountId, amount });
//     return res.status(404).json({ error: "Account not found" });
//   }
//   accounts[accountId].balance += amount;
//   transactionCounter.inc({ type: "deposit" });
//   balanceGauge.set({ accountId }, accounts[accountId].balance);

//   logger.info("Deposit successful", { accountId, amount, balance: accounts[accountId].balance });
//   res.json(accounts[accountId]);
// });

// // Withdraw
// app.post("/withdraw", (req, res) => {
//   const { accountId, amount } = req.body;
//   if (!accounts[accountId]) {
//     transactionFailures.inc();
//     logger.error("Withdraw failed: Account not found", { accountId, amount });
//     return res.status(404).json({ error: "Account not found" });
//   }
//   if (accounts[accountId].balance < amount) {
//     transactionFailures.inc();
//     logger.warn("Withdraw failed: Insufficient funds", { accountId, amount, balance: accounts[accountId].balance });
//     return res.status(400).json({ error: "Insufficient funds" });
//   }
//   accounts[accountId].balance -= amount;
//   transactionCounter.inc({ type: "withdraw" });
//   balanceGauge.set({ accountId }, accounts[accountId].balance);

//   logger.info("Withdraw successful", { accountId, amount, balance: accounts[accountId].balance });
//   res.json(accounts[accountId]);
// });

// // Transfer
// app.post("/transfer", (req, res) => {
//   const { fromId, toId, amount } = req.body;
//   if (!accounts[fromId] || !accounts[toId]) {
//     transactionFailures.inc();
//     logger.error("Transfer failed: Invalid accounts", { fromId, toId, amount });
//     return res.status(404).json({ error: "Invalid accounts" });
//   }
//   if (accounts[fromId].balance < amount) {
//     transactionFailures.inc();
//     logger.warn("Transfer failed: Insufficient funds", { fromId, toId, amount, balance: accounts[fromId].balance });
//     return res.status(400).json({ error: "Insufficient funds" });
//   }
//   accounts[fromId].balance -= amount;
//   accounts[toId].balance += amount;
//   transactionCounter.inc({ type: "transfer" });

//   balanceGauge.set({ accountId: fromId }, accounts[fromId].balance);
//   balanceGauge.set({ accountId: toId }, accounts[toId].balance);

//   logger.info("Transfer successful", {
//     fromId,
//     toId,
//     amount,
//     fromBalance: accounts[fromId].balance,
//     toBalance: accounts[toId].balance
//   });

//   res.json({ from: accounts[fromId], to: accounts[toId] });
// });

// // Metrics
// app.get("/metrics", async (req, res) => {
//   res.set("Content-Type", register.contentType);
//   res.end(await register.metrics());
// });

// app.listen(3002, () => {
//   logger.info("✅ Transactions service started", { port: 3002 });
//   console.log("✅ Transactions service on port 3002");
// });
