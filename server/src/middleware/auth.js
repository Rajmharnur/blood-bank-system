import { prisma } from '../config/prisma.js';
import { verifyToken } from '../utils/jwt.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ error: 'Authentication token required' });
    }

    const decoded = verifyToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        phone: true,
        bloodBankProfile: { select: { id: true, name: true, city: true, area: true } },
        hospitalProfile: { select: { id: true, name: true, city: true, area: true } },
        donorProfile: {
          select: {
            id: true,
            fullName: true,
            bloodGroup: true,
            verificationStatus: true,
            isAvailable: true,
            city: true,
            area: true,
          },
        },
        requesterProfile: { select: { id: true, fullName: true, city: true, area: true } },
      },
    });

    if (!user) {
      return res.status(401).json({ error: 'User account not found' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}
