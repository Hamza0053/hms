function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid request payload.",
        issues: parsed.error.issues,
      });
    }
    req.validatedBody = parsed.data;
    return next();
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid query parameters.",
      });
    }
    req.validatedQuery = parsed.data;
    return next();
  };
}

module.exports = { validateBody, validateQuery };
