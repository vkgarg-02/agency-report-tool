module.exports = function planGate(requiredPlan) {
  const rank = {
    starter: 1,
    pro: 2,
    agency: 3
  };

  return function (req, res, next) {
    const userPlan = req.session.plan || "starter";

    if (rank[userPlan] < rank[requiredPlan]) {
      return res.status(403).json({
        error: "Upgrade required",
        requiredPlan
      });
    }

    next();
  };
};
