'use client'

import { useState, useActionState } from 'react'
import { login } from '@/app/actions/auth'
import Link from 'next/link'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff, Loader2, Swords, Dumbbell, Shield, Trophy } from "lucide-react"

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(login, null)
  const [showPw, setShowPw] = useState(false)

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-950">
      
      {/* Left Column - Branding / Visuals (Hidden on mobile) */}
      <div className="hidden lg:flex relative flex-col justify-between p-12 bg-slate-900 border-r border-slate-800/60 overflow-hidden">
        {/* Abstract Glowing Orbs */}
        <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-amber-500/20 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2 mix-blend-screen pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-orange-600/10 rounded-full blur-[150px] translate-x-1/3 translate-y-1/3 mix-blend-screen pointer-events-none" />
        
        {/* Subtle Grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-amber-400 to-orange-600 p-2.5 rounded-xl shadow-lg shadow-amber-500/20">
              <Swords className="w-6 h-6 text-slate-950" />
            </div>
            <span className="text-2xl font-black text-white tracking-tight">IronQuest</span>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <h1 className="text-5xl font-black text-white tracking-tight leading-[1.1] mb-6">
            Forge your <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">legacy.</span><br />
            Level up your life.
          </h1>
          <p className="text-lg text-slate-400 font-medium mb-10 leading-relaxed">
            Turn your workouts into epic quests. Track progress, earn XP, unlock achievements, and dominate the leaderboard.
          </p>
          
          <div className="grid grid-cols-3 gap-6">
            <div className="flex flex-col gap-2">
              <div className="w-10 h-10 rounded-lg bg-slate-800/50 border border-slate-700/50 flex items-center justify-center text-amber-400">
                <Dumbbell className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-slate-300">Track Workouts</span>
            </div>
            <div className="flex flex-col gap-2">
              <div className="w-10 h-10 rounded-lg bg-slate-800/50 border border-slate-700/50 flex items-center justify-center text-amber-400">
                <Shield className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-slate-300">Earn XP & Ranks</span>
            </div>
            <div className="flex flex-col gap-2">
              <div className="w-10 h-10 rounded-lg bg-slate-800/50 border border-slate-700/50 flex items-center justify-center text-amber-400">
                <Trophy className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-slate-300">Conquer Quests</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column - Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-12 relative">
        {/* Mobile background glows */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none lg:hidden">
           <div className="absolute top-[-10%] left-[-10%] w-[300px] h-[300px] bg-amber-500/20 rounded-full blur-[100px]" />
           <div className="absolute bottom-[-10%] right-[-10%] w-[300px] h-[300px] bg-orange-600/20 rounded-full blur-[100px]" />
        </div>

        <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-8 duration-700 relative z-10">
          
          {/* Mobile Header */}
          <div className="lg:hidden flex justify-center mb-8">
            <div className="bg-gradient-to-br from-amber-400 to-orange-600 p-3.5 rounded-2xl shadow-lg shadow-amber-500/20">
              <Swords className="w-8 h-8 text-slate-950" />
            </div>
          </div>

          <div className="text-center lg:text-left mb-8">
            <h2 className="text-3xl font-black text-white tracking-tight mb-2">Welcome back</h2>
            <p className="text-slate-400 font-medium">Enter your credentials to continue your journey.</p>
          </div>

          <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800/60 p-8 rounded-2xl shadow-2xl">
            {state?.error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold p-4 rounded-xl mb-6 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                {state.error}
              </div>
            )}

            <form action={formAction} className="space-y-6">
              <div className="space-y-3">
                 <Label htmlFor="email" className="text-slate-300 font-semibold">Email address</Label>
                 <Input 
                   id="email" 
                   name="email" 
                   type="email" 
                   required 
                   autoComplete="email" 
                   placeholder="hero@ironquest.com" 
                   className="bg-slate-950/50 border-slate-800 text-white placeholder:text-slate-500 focus-visible:ring-amber-500/50 focus-visible:border-amber-500 h-12 rounded-xl transition-all duration-200"
                 />
              </div>
              
              <div className="space-y-3">
                 <div className="flex items-center justify-between">
                   <Label htmlFor="password" className="text-slate-300 font-semibold">Password</Label>
                   <Link href="#" className="text-sm font-medium text-amber-500 hover:text-amber-400 transition-colors">
                     Forgot password?
                   </Link>
                 </div>
                 <div className="relative group">
                   <Input 
                     id="password" 
                     name="password" 
                     type={showPw ? 'text' : 'password'} 
                     required 
                     autoComplete="current-password" 
                     placeholder="••••••••" 
                     className="bg-slate-950/50 border-slate-800 text-white placeholder:text-slate-500 focus-visible:ring-amber-500/50 focus-visible:border-amber-500 h-12 rounded-xl transition-all duration-200 pr-12"
                   />
                   <Button
                     type="button"
                     variant="ghost"
                     size="icon"
                     className="absolute right-1 top-1 h-10 w-10 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                     onClick={() => setShowPw(!showPw)}
                   >
                     {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                     <span className="sr-only">{showPw ? 'Hide password' : 'Show password'}</span>
                   </Button>
                 </div>
              </div>

              <Button 
                type="submit" 
                disabled={isPending} 
                className="w-full h-12 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(245,158,11,0.25)] hover:shadow-[0_0_25px_rgba(245,158,11,0.4)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] mt-4"
              >
                 {isPending ? (
                   <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Authenticating...</>
                 ) : (
                   'Enter the Arena ⚡'
                 )}
              </Button>
            </form>
          </div>

          <p className="text-center mt-8 text-slate-400 text-sm font-medium">
            Don't have an account?{' '}
            <Link href="/signup" className="text-amber-500 hover:text-amber-400 font-bold transition-colors">
              Create your legacy →
            </Link>
          </p>

        </div>
      </div>
    </div>
  )
}
