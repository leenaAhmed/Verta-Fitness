import { Router, type Request } from 'express'
import { z } from 'zod'
import { HttpError, parse } from '../../lib/http.js'
import { currentUserId, requireAuth } from '../../middleware/auth.js'
import { onCheer, onJoin } from '../notifications/events.js'
import {
  MAX_CHALLENGES,
  METRICS,
  addCheer,
  addMember,
  countMemberships,
  createChallenge,
  deleteChallenge,
  findByCode,
  getChallenge,
  listChallenges,
  removeMember,
} from './challenges.repository.js'

const DAY_MS = 24 * 60 * 60 * 1000
const CLOCK_SKEW_MS = 2 * 60 * 1000

const createSchema = z
  .object({
    name: z.string().trim().min(1, 'Challenge name is required').max(60),
    metric: z.enum(METRICS),
    target: z.number().int().min(1, 'The goal must be at least 1').max(10_000_000),
    days: z.number().int().min(1).max(90),
    /** Midnight today where the user is. */
    startsAt: z.iso.datetime(),
  })
  .refine((c) => c.metric !== 'gym_days' || c.target <= c.days, {
    message: 'The goal can’t be more workout days than the challenge has',
  })

async function loadChallenge(req: Request) {
  const challenge = await getChallenge(currentUserId(req), String(req.params.id))
  if (!challenge) throw new HttpError(404, 'Challenge not found')
  return challenge
}

async function loadInvite(code: string) {
  const invite = await findByCode(code)
  if (!invite) throw new HttpError(404, 'This invite doesn’t work. Check the code or ask for a new one.')
  return invite
}

async function checkRoom(userId: string) {
  if ((await countMemberships(userId)) >= MAX_CHALLENGES) {
    throw new HttpError(409, `You can be in up to ${MAX_CHALLENGES} challenges. Leave one first.`)
  }
}

const hasEnded = (c: { endsAt: string }) => Date.parse(c.endsAt) <= Date.now()

const router = Router()

/** Public, so an invited friend sees what it is before making an account. */
router.get('/invite/:code', async (req, res) => {
  const { name, metric, target, startsAt, endsAt, ownerName, memberCount } = await loadInvite(req.params.code)
  res.json({ name, metric, target, startsAt, endsAt, ownerName, memberCount })
})

router.use(requireAuth)

router.get('/', async (req, res) => {
  res.json(await listChallenges(currentUserId(req)))
})

router.post('/', async (req, res) => {
  const userId = currentUserId(req)
  const input = parse(createSchema, req.body)
  const age = Date.now() - Date.parse(input.startsAt)
  if (age < -CLOCK_SKEW_MS || age > DAY_MS + 2 * 60 * 60 * 1000) throw new HttpError(400, 'Start time is not valid')
  await checkRoom(userId)
  const id = await createChallenge(userId, input)
  res.status(201).json(await getChallenge(userId, id))
})

router.post('/join', async (req, res) => {
  const userId = currentUserId(req)
  const { code } = parse(z.object({ code: z.string().trim().min(1, 'Enter the code').max(20) }), req.body)
  const invite = await loadInvite(code)
  const existing = await getChallenge(userId, invite.id)
  if (existing) {
    res.json(existing)
    return
  }
  if (hasEnded(invite)) throw new HttpError(410, 'This challenge has ended')
  await checkRoom(userId)
  if (!(await addMember(invite.id, userId))) throw new HttpError(409, 'This challenge is full')
  const joined = await getChallenge(userId, invite.id)
  const me = joined?.members.find((m) => m.userId === userId)
  if (me) await onJoin(invite, me, invite.ownerId)
  res.status(201).json(joined)
})

router.get('/:id', async (req, res) => {
  res.json(await loadChallenge(req))
})

router.delete('/:id', async (req, res) => {
  const challenge = await loadChallenge(req)
  if (challenge.ownerId !== currentUserId(req)) throw new HttpError(403, 'Only the person who made it can delete it')
  await deleteChallenge(challenge.id)
  res.status(204).end()
})

/** Leave (yourself), or remove someone from a challenge you made. */
router.delete('/:id/members/:userId', async (req, res) => {
  const challenge = await loadChallenge(req)
  const me = currentUserId(req)
  const target = req.params.userId
  if (target === challenge.ownerId) throw new HttpError(400, 'Delete the challenge instead of leaving it')
  if (target !== me && challenge.ownerId !== me) throw new HttpError(403, 'Only the person who made it can do this')
  await removeMember(challenge.id, target)
  res.status(204).end()
})

router.post('/:id/cheers', async (req, res) => {
  const challenge = await loadChallenge(req)
  const me = currentUserId(req)
  const { userId } = parse(z.object({ userId: z.string() }), req.body)
  if (userId === me || !challenge.members.some((m) => m.userId === userId)) {
    throw new HttpError(400, 'You can cheer the other people in the challenge')
  }
  if (hasEnded(challenge)) throw new HttpError(410, 'This challenge has ended')
  const isNew = await addCheer(challenge, me, userId)
  if (isNew) await onCheer(challenge, challenge.members.find((m) => m.userId === me)!, userId)
  res.status(201).json(await getChallenge(me, challenge.id))
})

export default router
