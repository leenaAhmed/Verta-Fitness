import { env } from '../../config/env.js'
import { activeChallengeFriends } from './notifications.repository.js'
import { notifyAboutFriend } from './push.js'

const FRESH_MS = 6 * 60 * 60 * 1000

interface ChallengeRef {
  id: string
  name: string
}

export const onCheer = (challenge: ChallengeRef, from: { userId: string; name: string }, toId: string) =>
  notifyAboutFriend(toId, {
    title: `${from.name} cheered you ❤️`,
    body: `Keep going in “${challenge.name}”.`,
    url: `/challenges/${challenge.id}`,
    tag: `cheer-${from.userId}`,
  })

export const onJoin = (challenge: ChallengeRef, joined: { userId: string; name: string }, ownerId: string) =>
  notifyAboutFriend(ownerId, {
    title: `${joined.name} joined your challenge 🎉`,
    body: `You’re in “${challenge.name}” together now.`,
    url: `/challenges/${challenge.id}`,
    tag: `join-${challenge.id}-${joined.userId}`,
  })

/** Tells the people in the same running challenges. Says only that they trained, which the challenge shows too. */
export async function onWorkoutFinished(user: { id: string; name: string }, finishedAt: string, previousAt?: string) {
  // Not for one that was saved late, nor twice for a session split in two.
  const finishedMs = Date.parse(finishedAt)
  if (!env.vapid || Date.now() - finishedMs > FRESH_MS) return
  if (previousAt && Math.abs(finishedMs - Date.parse(previousAt)) < FRESH_MS) return
  try {
    const friends = await activeChallengeFriends(user.id)
    await Promise.all(
      friends.map((f) =>
        notifyAboutFriend(f.userId, {
          title: `${user.name} just trained 💪`,
          body: `Your turn? See where you stand in “${f.challengeName}”.`,
          url: `/challenges/${f.challengeId}`,
          tag: `trained-${user.id}`,
        }),
      ),
    )
  } catch (err) {
    console.error('[push]', err)
  }
}
