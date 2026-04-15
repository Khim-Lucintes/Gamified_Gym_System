'use client'

import { useState, useActionState } from 'react'
import { login } from '@/app/actions/auth'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff, Loader2, Swords } from "lucide-react"

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(login, null)
  const [showPw, setShowPw] = useState(false)

  return (
    <div className="min-h-screen grid items-center justify-center p-4 bg-muted/30">
      <Card className="w-full max-w-sm shadow-xl animate-in fade-in zoom-in-95 duration-500">
        <CardHeader className="text-center pb-6">
          <div className="mx-auto bg-gradient-to-br from-amber-500 to-amber-700 w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20 mb-6">
            <Swords className="w-7 h-7 text-slate-900" />
          </div>
          <CardTitle className="text-2xl font-black tracking-tight">Welcome back</CardTitle>
          <CardDescription className="font-medium mt-1.5">Sign in to continue your quest</CardDescription>
        </CardHeader>
        
        <CardContent>
          {state?.error && (
            <div className="bg-destructive/15 text-destructive text-sm font-semibold p-3 rounded-md mb-6 border border-destructive/20 text-center">
              {state.error}
            </div>
          )}

          <form action={formAction} className="space-y-5">
            <div className="space-y-2.5">
               <Label htmlFor="email">Email</Label>
               <Input 
                 id="email" 
                 name="email" 
                 type="email" 
                 required 
                 autoComplete="email" 
                 placeholder="you@example.com" 
               />
            </div>
            
            <div className="space-y-2.5">
               <Label htmlFor="password">Password</Label>
               <div className="relative">
                 <Input 
                   id="password" 
                   name="password" 
                   type={showPw ? 'text' : 'password'} 
                   required 
                   autoComplete="current-password" 
                   placeholder="••••••••" 
                   className="pr-10"
                 />
                 <Button
                   type="button"
                   variant="ghost"
                   size="icon"
                   className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-muted-foreground"
                   onClick={() => setShowPw(!showPw)}
                 >
                   {showPw ? <EyeOff className="w-4 h-4 text-foreground" /> : <Eye className="w-4 h-4" />}
                   <span className="sr-only">{showPw ? 'Hide password' : 'Show password'}</span>
                 </Button>
               </div>
            </div>

            <Button type="submit" disabled={isPending} className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold mt-2">
               {isPending ? (
                 <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Signing in...</>
               ) : (
                 'Sign In ⚡'
               )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex justify-center border-t py-6 bg-muted/20">
          <span className="text-sm text-muted-foreground mr-1.5">New to IronQuest?</span>
          <Button variant="link" asChild className="p-0 h-auto text-amber-500 font-bold">
            <Link href="/signup">Create account →</Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
