export function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint();

  res.once("finish", () => {
    const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    // Log route metadata only; never log request bodies, cookies, or credentials.
    console.info(`${req.method} ${req.path} ${res.statusCode} ${elapsedMs.toFixed(1)}ms`);
  });

  next();
}