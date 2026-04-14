/**
 * ROUTE HANDLER EXAMPLE — app/api/workouts/route.js
 *
 * RULES:
 *   - Create server Supabase client per request (never share across requests)
 *   - Auth check FIRST — always return 401 before any business logic
 *   - Validate ALL inputs before calling services
 *   - Delegate 100% of logic to a service function
 *   - Map thrown errors to correct HTTP status codes
 *   - Log errors with [METHOD /path] prefix for easy tracing
 *   - Return NextResponse.json() always
 */

import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { logWorkout, getWorkoutHistory } from '@/lib/services/workoutService';

// ─── GET /api/workouts ────────────────────────────────────────────────────────
export async function GET(request) {
  try {
    const supabase = await createServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse optional pagination params from URL
    const { searchParams } = new URL(request.url);
    const limit  = Math.min(parseInt(searchParams.get('limit')  ?? '20', 10), 100);
    const offset = Math.max(parseInt(searchParams.get('offset') ?? '0',  10), 0);

    const result = await getWorkoutHistory(supabase, user.id, { limit, offset });
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error('[GET /api/workouts]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// ─── POST /api/workouts ───────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const supabase = await createServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse & validate body
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const { exerciseId } = body;
    if (!exerciseId || typeof exerciseId !== 'string') {
      return NextResponse.json(
        { error: 'exerciseId is required and must be a string' },
        { status: 400 }
      );
    }

    // Delegate to service
    const result = await logWorkout(supabase, user.id, exerciseId);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error('[POST /api/workouts]', err.message);

    // Map service errors to HTTP status codes
    if (err.message.includes('not found'))             return NextResponse.json({ error: err.message }, { status: 404 });
    if (err.message.includes('Level'))                 return NextResponse.json({ error: err.message }, { status: 403 });
    if (err.message.includes('required'))              return NextResponse.json({ error: err.message }, { status: 400 });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
