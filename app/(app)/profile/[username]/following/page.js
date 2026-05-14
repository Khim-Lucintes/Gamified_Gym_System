import { createClient } from '@/lib/supabase/server'
import { getFollowing } from '@/lib/repositories/social'
import { getRankColor, RANK_THRESHOLDS } from '@/lib/utils/constants'
import { formatXP, getInitials, avatarColor } from '@/lib/utils/formatters'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import FollowButton from '@/components/social/FollowButton'

export async function generateMetadata({ params }) {
  const { username } = await params
  return { title: `${username}'s Following — IronQuest` }
}

function UserRow({ person, viewerId, followingSet }) {
  const color    = getRankColor(person.rank_tier)
  const thresh   = RANK_THRESHOLDS[person.rank_tier] ?? {}
  const bg       = avatarColor(person.username)
  const initials = getInitials(person.username)
  const isSelf   = viewerId === person.id
  const isFollowing = followingSet.has(person.id)
  const followState = isSelf ? 'self' : isFollowing ? 'following' : 'none'

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '14px 20px',
      borderBottom: '1px solid rgba(255,255,255,0.07)',
    }}>
      <Link href={`/profile/${person.username}`} style={{ flexShrink: 0 }}>
        <div style={{
          width: 46, height: 46, borderRadius: '50%',
          background: bg, display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: 16, fontWeight: 800,
          color: '#111', boxShadow: `0 0 0 2px ${color}50`,
        }}>
          {initials}
        </div>
      </Link>

      <div style={{ flex: 1, minWidth: 0 }}>
        <Link href={`/profile/${person.username}`} style={{ textDecoration: 'none' }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#f3f4f6' }}>@{person.username}</div>
        </Link>
        <div style={{ fontSize: 12, marginTop: 2, display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{
            background: `${color}18`, color, border: `1px solid ${color}30`,
            padding: '1px 8px', borderRadius: 99, fontSize: 10, fontWeight: 700,
            textTransform: 'uppercase',
          }}>
            {thresh.emoji} {person.rank_tier}
          </span>
          <span style={{ color: '#f59e0b', fontWeight: 700 }}>{formatXP(person.total_xp ?? 0)} XP</span>
        </div>
      </div>

      {!isSelf && viewerId && (
        <FollowButton targetUserId={person.id} initialState={followState} />
      )}
    </div>
  )
}

export default async function FollowingPage({ params }) {
  const { username } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles').select('id, username').eq('username', username).single()
  if (!profile) notFound()

  const following = await getFollowing(profile.id).catch(() => [])

  let followingSet = new Set()
  if (user) {
    const { data: myFollows } = await supabase
      .from('follows').select('following_id').eq('follower_id', user.id)
    followingSet = new Set((myFollows ?? []).map(f => f.following_id))
  }

  return (
    <div style={{ maxWidth: 580, margin: '0 auto', paddingBottom: 60 }}>
      <div style={{ marginBottom: 24 }}>
        <Link href={`/profile/${username}`} style={{
          color: '#6b7280', fontSize: 13, fontWeight: 600,
          textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4,
          marginBottom: 12,
        }}>
          ← @{username}
        </Link>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: '#f3f4f6', margin: 0 }}>
          Following
          <span style={{
            marginLeft: 10, background: 'rgba(255,255,255,0.08)',
            padding: '2px 10px', borderRadius: 99,
            fontSize: 14, fontWeight: 700, color: '#9ca3af',
          }}>
            {following.length}
          </span>
        </h1>
      </div>

      <div style={{
        background: '#111827',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 16, overflow: 'hidden',
      }}>
        {following.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: '#6b7280' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
            <div style={{ fontWeight: 700, color: '#9ca3af' }}>Not following anyone yet</div>
            <Link href="/leaderboard" style={{
              display: 'inline-block', marginTop: 12, color: '#6366f1',
              fontSize: 13, fontWeight: 600, textDecoration: 'none',
            }}>
              Discover players on the Leaderboard →
            </Link>
          </div>
        ) : (
          following.map(person => (
            <UserRow
              key={person.id}
              person={person}
              viewerId={user?.id ?? null}
              followingSet={followingSet}
            />
          ))
        )}
      </div>
    </div>
  )
}
