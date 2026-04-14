'use client'

import { useState, useActionState } from 'react'
import { signup } from '@/app/actions/auth'
import Link from 'next/link'

export default function SignupPage() {
  const [state, formAction, isPending] = useActionState(signup, null)
  const [showPw, setShowPw] = useState(false)

  return (
    <div className="iq-auth-root">
      <div className="iq-auth-card iq-animate-in">
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 56, height: 56, borderRadius: 14,
            background: 'linear-gradient(135deg, #f59e0b, #b45309)',
            fontSize: 28, fontWeight: 900, color: '#0f172a',
            boxShadow: '0 0 24px rgba(245,158,11,0.35)', marginBottom: 20
          }}>⚔</div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--iq-text-primary)', marginBottom: 6 }}>
            Begin your quest
          </h1>
          <p style={{ color: 'var(--iq-text-secondary)', fontSize: 14 }}>
            Create your IronQuest account. It's free.
          </p>
        </div>

        {state?.error && (
          <div className="iq-alert iq-alert-error" style={{ marginBottom: 20 }}>
            {state.error}
          </div>
        )}

        <form action={formAction} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="iq-field">
            <label className="iq-label" htmlFor="email">Email address</label>
            <input
              id="email" name="email" type="email" required
              autoComplete="email" placeholder="you@example.com"
              className="iq-input"
            />
          </div>

          <div className="iq-field">
            <label className="iq-label" htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="password" name="password" type={showPw ? 'text' : 'password'}
                required autoComplete="new-password" placeholder="Min 6 characters"
                minLength={6}
                className="iq-input" style={{ paddingRight: 44 }}
              />
              <button
                type="button" onClick={() => setShowPw(p => !p)}
                style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', color: 'var(--iq-text-muted)',
                  cursor: 'pointer', fontSize: 16, padding: 0
                }}
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? '🙈' : '👁'}
              </button>
            </div>
            <span style={{ fontSize: 12, color: 'var(--iq-text-muted)' }}>
              Minimum 6 characters
            </span>
          </div>

          {/* Value props */}
          <div style={{
            display: 'flex', flexDirection: 'column', gap: 8,
            background: 'var(--iq-bg-input)', borderRadius: 'var(--iq-radius)',
            padding: '14px 16px', border: '1px solid var(--iq-border-subtle)'
          }}>
            {[
              { icon: '⚡', text: 'Earn XP for every workout' },
              { icon: '🏆', text: 'Climb 6 rank tiers to Legend' },
              { icon: '📈', text: 'Compete on weekly leaderboards' },
            ].map(({ icon, text }) => (
              <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--iq-text-secondary)' }}>
                <span style={{ fontSize: 16 }}>{icon}</span> {text}
              </div>
            ))}
          </div>

          <button
            type="submit" disabled={isPending}
            className="iq-btn iq-btn-primary iq-btn-lg iq-btn-full"
            style={{ marginTop: 4 }}
          >
            {isPending ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 16, height: 16, border: '2px solid rgba(15,23,42,0.3)', borderTopColor: '#0f172a', borderRadius: '50%', animation: 'iq-spin 0.8s linear infinite', display: 'inline-block' }} />
                Creating account…
              </span>
            ) : 'Create Account ⚡'}
          </button>

          <p style={{ fontSize: 12, color: 'var(--iq-text-muted)', textAlign: 'center', lineHeight: 1.5 }}>
            By signing up you agree to the Terms of Service and Privacy Policy.
          </p>
        </form>

        <div style={{ marginTop: 24, textAlign: 'center', borderTop: '1px solid var(--iq-border-subtle)', paddingTop: 20 }}>
          <span style={{ color: 'var(--iq-text-muted)', fontSize: 14 }}>Already have an account?{' '}</span>
          <Link href="/login" style={{ color: 'var(--iq-gold)', fontWeight: 600, fontSize: 14 }}>
            Sign in →
          </Link>
        </div>
      </div>
    </div>
  )
}
