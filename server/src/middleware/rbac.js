export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient role permissions' });
    }
    next();
  };
}

export function requireApproved(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.status !== 'APPROVED') {
    return res.status(403).json({
      error:
        req.user.status === 'PENDING'
          ? 'Your account is pending admin approval'
          : 'Your account registration was rejected',
      status: req.user.status,
    });
  }
  next();
}

export function requireVerifiedDonor(req, res, next) {
  if (!req.user || req.user.role !== 'DONOR') {
    return res.status(403).json({ error: 'Donor role required' });
  }
  const status = req.user.donorProfile?.verificationStatus;
  if (status !== 'TESTED_PASS') {
    return res.status(403).json({
      error: 'Please visit a blood bank to complete your health test and profile verification first',
      verificationStatus: status || 'UNVERIFIED',
    });
  }
  next();
}
