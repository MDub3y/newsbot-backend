import { Router } from 'express';
import { clearSession, getSessionHistory, setTTL } from '../services/redis.js';

const router = Router();

router.get('/:id/history', async (req, res) => {
  const { id } = req.params;
  const history = await getSessionHistory(id);
  await setTTL(id);
  res.json({ sessionId: id, history });
});

router.post('/:id/reset', async (req, res) => {
  const { id } = req.params;
  await clearSession(id);
  res.json({ ok: true });
});

export default router;
