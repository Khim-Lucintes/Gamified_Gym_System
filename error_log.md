11:34:45.234 Running build in Washington, D.C., USA (East) – iad1
11:34:45.236 Build machine configuration: 2 cores, 8 GB
11:34:45.482 Cloning github.com/Khim-Lucintes/Gamified_Gym_System (Branch: main, Commit: 90990d2)
11:34:45.489 Previous build caches not available.
11:34:45.846 Cloning completed: 358.000ms
11:34:46.496 Running "vercel build"
11:34:46.518 Vercel CLI 53.3.2
11:34:46.849 Installing dependencies...
11:34:54.092 npm warn deprecated node-domexception@1.0.0: Use your platform's native DOMException instead
11:34:55.633 npm warn deprecated @supabase/auth-helpers-nextjs@0.15.0: Package no longer supported. Contact Support at https://www.npmjs.com/support for more info.
11:35:02.683 
11:35:02.683 added 697 packages in 14s
11:35:02.684 
11:35:02.684 232 packages are looking for funding
11:35:02.684   run `npm fund` for details
11:35:02.778 Detected Next.js version: 16.2.2
11:35:02.786 Running "npm run build"
11:35:02.901 
11:35:02.901 > gamified-gym-workout-system@0.1.0 build
11:35:02.901 > next build
11:35:02.901 
11:35:03.415   Applying modifyConfig from Vercel
11:35:03.421 Attention: Next.js now collects completely anonymous telemetry regarding usage.
11:35:03.421 This information is used to shape Next.js' roadmap and prioritize features.
11:35:03.422 You can learn more, including how to opt-out if you'd not like to participate in this anonymous program, by visiting the following URL:
11:35:03.422 https://nextjs.org/telemetry
11:35:03.422 
11:35:03.450 ▲ Next.js 16.2.2 (Turbopack)
11:35:03.450 
11:35:03.454 ⚠ The "middleware" file convention is deprecated. Please use "proxy" instead. Learn more: https://nextjs.org/docs/messages/middleware-to-proxy
11:35:03.490   Creating an optimized production build ...
11:35:17.933 
11:35:17.934 > Build error occurred
11:35:17.939 Error: Turbopack build failed with 26 errors:
11:35:17.939 ./app/api/admin/challenges/[id]/route.js:1:1
11:35:17.940 Export apiError doesn't exist in target module
11:35:17.940 > 1 | import { requireAdmin, ok, apiError } from '@/lib/api-auth'
11:35:17.940     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.940   2 | import { publishChallenge, archiveChallenge } from '@/lib/services/admin.service'
11:35:17.941   3 | import { createClient } from '@/lib/supabase/server'
11:35:17.941   4 |
11:35:17.941 
11:35:17.941 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.941 Did you mean to import withErrorHandler?
11:35:17.941 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.941 
11:35:17.941 
11:35:17.942 ./app/api/admin/challenges/route.js:1:1
11:35:17.942 Export apiError doesn't exist in target module
11:35:17.942 > 1 | import { requireAdmin, ok, apiError } from '@/lib/api-auth'
11:35:17.942     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.942   2 | import { createChallenge } from '@/lib/services/admin.service'
11:35:17.942   3 | import { getAllChallengesForAdmin } from '@/lib/repositories/challenge'
11:35:17.942   4 |
11:35:17.942 
11:35:17.943 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.945 Did you mean to import withErrorHandler?
11:35:17.946 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.946 
11:35:17.946 
11:35:17.946 ./app/api/admin/users/[id]/route.js:1:1
11:35:17.946 Export apiError doesn't exist in target module
11:35:17.946 > 1 | import { requireAdmin, ok, apiError } from '@/lib/api-auth'
11:35:17.946     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.946   2 | import { banUser, flagUser, restoreUser } from '@/lib/services/admin.service'
11:35:17.947   3 | import { getAdminUserDetail } from '@/lib/repositories/admin'
11:35:17.947   4 |
11:35:17.947 
11:35:17.947 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.948 Did you mean to import withErrorHandler?
11:35:17.948 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.948 
11:35:17.948 
11:35:17.948 ./app/api/admin/users/route.js:1:1
11:35:17.948 Export apiError doesn't exist in target module
11:35:17.948 > 1 | import { requireAdmin, ok, apiError } from '@/lib/api-auth'
11:35:17.949     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.949   2 | import { getAdminUsersList } from '@/lib/repositories/admin'
11:35:17.949   3 |
11:35:17.949   4 | /**
11:35:17.949 
11:35:17.949 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.949 Did you mean to import withErrorHandler?
11:35:17.949 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.950 
11:35:17.950 
11:35:17.950 ./app/api/admin/xp-grant/route.js:1:1
11:35:17.950 Export apiError doesn't exist in target module
11:35:17.950 > 1 | import { requireAdmin, ok, apiError } from '@/lib/api-auth'
11:35:17.950     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.951   2 | import { grantXP } from '@/lib/services/admin.service'
11:35:17.953   3 |
11:35:17.953   4 | /**
11:35:17.954 
11:35:17.960 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.960 Did you mean to import withErrorHandler?
11:35:17.960 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.960 
11:35:17.961 
11:35:17.961 ./app/api/session/start/route.js:1:1
11:35:17.961 Export apiError doesn't exist in target module
11:35:17.961 > 1 | import { requireUser, ok, apiError } from '@/lib/api-auth'
11:35:17.961     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.961   2 | import { startWorkoutSession } from '@/lib/services/session.service'
11:35:17.962   3 |
11:35:17.962   4 | /**
11:35:17.962 
11:35:17.962 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.962 Did you mean to import withErrorHandler?
11:35:17.962 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.962 
11:35:17.963 
11:35:17.963 ./app/api/superadmin/admins/[id]/route.js:1:1
11:35:17.963 Export apiError doesn't exist in target module
11:35:17.963 > 1 | import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
11:35:17.963     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.963   2 | import { promoteToAdmin, revokeAdmin } from '@/lib/services/admin.service'
11:35:17.964   3 |
11:35:17.964   4 | /**
11:35:17.964 
11:35:17.964 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.964 Did you mean to import withErrorHandler?
11:35:17.964 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.964 
11:35:17.965 
11:35:17.965 ./app/api/superadmin/audit-log/route.js:1:1
11:35:17.965 Export apiError doesn't exist in target module
11:35:17.965 > 1 | import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
11:35:17.965     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.965   2 | import { getAuditLog } from '@/lib/repositories/admin'
11:35:17.966   3 |
11:35:17.966   4 | /**
11:35:17.966 
11:35:17.966 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.966 Did you mean to import withErrorHandler?
11:35:17.967 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.967 
11:35:17.967 
11:35:17.967 ./app/api/superadmin/config/route.js:2:1
11:35:17.967 Export apiError doesn't exist in target module
11:35:17.968   1 | import { createClient } from '@/lib/supabase/server'
11:35:17.968 > 2 | import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
11:35:17.968     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.968   3 | import { updateSystemConfig } from '@/lib/services/admin.service'
11:35:17.968   4 |
11:35:17.968   5 | /**
11:35:17.968 
11:35:17.969 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.969 Did you mean to import withErrorHandler?
11:35:17.969 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.969 
11:35:17.969 
11:35:17.969 ./app/api/superadmin/reports/[id]/route.js:1:1
11:35:17.969 Export apiError doesn't exist in target module
11:35:17.969 > 1 | import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
11:35:17.970     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.970   2 | import { updateReportStatus } from '@/lib/repositories/admin'
11:35:17.970   3 |
11:35:17.970   4 | const VALID_ACTIONS = ['reviewed', 'resolved', 'dismissed']
11:35:17.970 
11:35:17.970 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.970 Did you mean to import withErrorHandler?
11:35:17.971 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.971 
11:35:17.971 
11:35:17.971 ./app/api/superadmin/reports/route.js:1:1
11:35:17.971 Export apiError doesn't exist in target module
11:35:17.971 > 1 | import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
11:35:17.971     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.971   2 | import { getReports } from '@/lib/repositories/admin'
11:35:17.972   3 |
11:35:17.972   4 | const VALID_STATUSES = ['open', 'reviewed', 'resolved', 'dismissed']
11:35:17.972 
11:35:17.972 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.972 Did you mean to import withErrorHandler?
11:35:17.972 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.972 
11:35:17.973 
11:35:17.973 ./app/api/user/[username]/route.js:2:1
11:35:17.973 Export apiError doesn't exist in target module
11:35:17.973   1 | import { createClient } from '@/lib/supabase/server'
11:35:17.973 > 2 | import { requireUser, ok, apiError } from '@/lib/api-auth'
11:35:17.973     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.973   3 | import { getFollowCounts, getFollowStatus } from '@/lib/repositories/social'
11:35:17.973   4 |
11:35:17.974   5 | /**
11:35:17.974 
11:35:17.974 The export apiError was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.974 Did you mean to import withErrorHandler?
11:35:17.974 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.976 
11:35:17.976 
11:35:17.977 ./lib/services/admin.service.js:2:1
11:35:17.977 Export awardAdminGrantXP doesn't exist in target module
11:35:17.977   1 | import { createClient } from '@/lib/supabase/server'
11:35:17.977 > 2 | import { awardAdminGrantXP } from '@/lib/services/xp.service'
11:35:17.977     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.977   3 |
11:35:17.977   4 | // ---------------------------------------------------------
11:35:17.978   5 | // AUDIT LOGGING
11:35:17.978 
11:35:17.978 The export awardAdminGrantXP was not found in module [project]/lib/services/xp.service.js [app-route] (ecmascript).
11:35:17.978 Did you mean to import awardWorkoutXP?
11:35:17.978 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.978 
11:35:17.978 Import trace:
11:35:17.978   App Route:
11:35:17.979     ./lib/services/admin.service.js
11:35:17.979     ./app/api/superadmin/config/route.js
11:35:17.979 
11:35:17.979 
11:35:17.979 ./app/api/admin/challenges/[id]/route.js:1:1
11:35:17.979 Export ok doesn't exist in target module
11:35:17.979 > 1 | import { requireAdmin, ok, apiError } from '@/lib/api-auth'
11:35:17.979     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.980   2 | import { publishChallenge, archiveChallenge } from '@/lib/services/admin.service'
11:35:17.980   3 | import { createClient } from '@/lib/supabase/server'
11:35:17.980   4 |
11:35:17.980 
11:35:17.980 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.980 Did you mean to import withErrorHandler?
11:35:17.980 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.981 
11:35:17.981 
11:35:17.981 ./app/api/admin/challenges/route.js:1:1
11:35:17.981 Export ok doesn't exist in target module
11:35:17.981 > 1 | import { requireAdmin, ok, apiError } from '@/lib/api-auth'
11:35:17.981     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.981   2 | import { createChallenge } from '@/lib/services/admin.service'
11:35:17.982   3 | import { getAllChallengesForAdmin } from '@/lib/repositories/challenge'
11:35:17.982   4 |
11:35:17.982 
11:35:17.982 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.982 Did you mean to import withErrorHandler?
11:35:17.982 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.982 
11:35:17.982 
11:35:17.983 ./app/api/admin/users/[id]/route.js:1:1
11:35:17.983 Export ok doesn't exist in target module
11:35:17.983 > 1 | import { requireAdmin, ok, apiError } from '@/lib/api-auth'
11:35:17.983     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.983   2 | import { banUser, flagUser, restoreUser } from '@/lib/services/admin.service'
11:35:17.983   3 | import { getAdminUserDetail } from '@/lib/repositories/admin'
11:35:17.983   4 |
11:35:17.983 
11:35:17.983 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.983 Did you mean to import withErrorHandler?
11:35:17.984 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.984 
11:35:17.984 
11:35:17.984 ./app/api/admin/users/route.js:1:1
11:35:17.984 Export ok doesn't exist in target module
11:35:17.984 > 1 | import { requireAdmin, ok, apiError } from '@/lib/api-auth'
11:35:17.984     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.984   2 | import { getAdminUsersList } from '@/lib/repositories/admin'
11:35:17.985   3 |
11:35:17.985   4 | /**
11:35:17.985 
11:35:17.985 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.985 Did you mean to import withErrorHandler?
11:35:17.985 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.985 
11:35:17.985 
11:35:17.986 ./app/api/admin/xp-grant/route.js:1:1
11:35:17.986 Export ok doesn't exist in target module
11:35:17.986 > 1 | import { requireAdmin, ok, apiError } from '@/lib/api-auth'
11:35:17.986     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.986   2 | import { grantXP } from '@/lib/services/admin.service'
11:35:17.986   3 |
11:35:17.986   4 | /**
11:35:17.986 
11:35:17.987 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.987 Did you mean to import withErrorHandler?
11:35:17.987 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.987 
11:35:17.987 
11:35:17.987 ./app/api/session/start/route.js:1:1
11:35:17.987 Export ok doesn't exist in target module
11:35:17.988 > 1 | import { requireUser, ok, apiError } from '@/lib/api-auth'
11:35:17.988     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.988   2 | import { startWorkoutSession } from '@/lib/services/session.service'
11:35:17.988   3 |
11:35:17.988   4 | /**
11:35:17.988 
11:35:17.988 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.989 Did you mean to import withErrorHandler?
11:35:17.989 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.989 
11:35:17.989 
11:35:17.989 ./app/api/superadmin/admins/[id]/route.js:1:1
11:35:17.989 Export ok doesn't exist in target module
11:35:17.989 > 1 | import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
11:35:17.989     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.990   2 | import { promoteToAdmin, revokeAdmin } from '@/lib/services/admin.service'
11:35:17.990   3 |
11:35:17.990   4 | /**
11:35:17.990 
11:35:17.990 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.990 Did you mean to import withErrorHandler?
11:35:17.990 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.991 
11:35:17.991 
11:35:17.991 ./app/api/superadmin/audit-log/route.js:1:1
11:35:17.991 Export ok doesn't exist in target module
11:35:17.991 > 1 | import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
11:35:17.991     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.991   2 | import { getAuditLog } from '@/lib/repositories/admin'
11:35:17.992   3 |
11:35:17.992   4 | /**
11:35:17.992 
11:35:17.992 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.992 Did you mean to import withErrorHandler?
11:35:17.992 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.992 
11:35:17.993 
11:35:17.993 ./app/api/superadmin/config/route.js:2:1
11:35:17.993 Export ok doesn't exist in target module
11:35:17.993   1 | import { createClient } from '@/lib/supabase/server'
11:35:17.993 > 2 | import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
11:35:17.993     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.993   3 | import { updateSystemConfig } from '@/lib/services/admin.service'
11:35:17.993   4 |
11:35:17.993   5 | /**
11:35:17.993 
11:35:17.993 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.993 Did you mean to import withErrorHandler?
11:35:17.993 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.993 
11:35:17.993 
11:35:17.993 ./app/api/superadmin/reports/[id]/route.js:1:1
11:35:17.993 Export ok doesn't exist in target module
11:35:17.994 > 1 | import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
11:35:17.994     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.994   2 | import { updateReportStatus } from '@/lib/repositories/admin'
11:35:17.994   3 |
11:35:17.994   4 | const VALID_ACTIONS = ['reviewed', 'resolved', 'dismissed']
11:35:17.994 
11:35:17.994 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.994 Did you mean to import withErrorHandler?
11:35:17.994 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.994 
11:35:17.994 
11:35:17.994 ./app/api/superadmin/reports/route.js:1:1
11:35:17.994 Export ok doesn't exist in target module
11:35:17.994 > 1 | import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
11:35:17.994     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.994   2 | import { getReports } from '@/lib/repositories/admin'
11:35:17.994   3 |
11:35:17.994   4 | const VALID_STATUSES = ['open', 'reviewed', 'resolved', 'dismissed']
11:35:17.994 
11:35:17.994 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.994 Did you mean to import withErrorHandler?
11:35:17.994 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.994 
11:35:17.994 
11:35:17.994 ./app/api/user/[username]/route.js:2:1
11:35:17.994 Export ok doesn't exist in target module
11:35:17.994   1 | import { createClient } from '@/lib/supabase/server'
11:35:17.995 > 2 | import { requireUser, ok, apiError } from '@/lib/api-auth'
11:35:17.995     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.995   3 | import { getFollowCounts, getFollowStatus } from '@/lib/repositories/social'
11:35:17.995   4 |
11:35:17.995   5 | /**
11:35:17.995 
11:35:17.995 The export ok was not found in module [project]/lib/api-auth.js [app-route] (ecmascript).
11:35:17.995 Did you mean to import withErrorHandler?
11:35:17.996 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.996 
11:35:17.996 
11:35:17.996 ./app/api/session/start/route.js:2:1
11:35:17.996 Export startWorkoutSession doesn't exist in target module
11:35:17.996   1 | import { requireUser, ok, apiError } from '@/lib/api-auth'
11:35:17.996 > 2 | import { startWorkoutSession } from '@/lib/services/session.service'
11:35:17.996     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
11:35:17.997   3 |
11:35:17.997   4 | /**
11:35:17.997   5 |  * POST /api/session/start
11:35:17.997 
11:35:17.997 The export startWorkoutSession was not found in module [project]/lib/services/session.service.js [app-route] (ecmascript).
11:35:17.997 Did you mean to import startOrResumeSession?
11:35:17.997 All exports of the module are statically known (It doesn't have dynamic exports). So it's known statically that the requested export doesn't exist.
11:35:17.998 
11:35:17.998 
11:35:17.998     at <unknown> (./app/api/admin/challenges/[id]/route.js:1:1)
11:35:17.998     at <unknown> (./app/api/admin/challenges/route.js:1:1)
11:35:17.998     at <unknown> (./app/api/admin/users/[id]/route.js:1:1)
11:35:17.998     at <unknown> (./app/api/admin/users/route.js:1:1)
11:35:17.998     at <unknown> (./app/api/admin/xp-grant/route.js:1:1)
11:35:17.998     at <unknown> (./app/api/session/start/route.js:1:1)
11:35:17.999     at <unknown> (./app/api/superadmin/admins/[id]/route.js:1:1)
11:35:17.999     at <unknown> (./app/api/superadmin/audit-log/route.js:1:1)
11:35:17.999     at <unknown> (./app/api/superadmin/config/route.js:2:1)
11:35:17.999     at <unknown> (./app/api/superadmin/reports/[id]/route.js:1:1)
11:35:17.999     at <unknown> (./app/api/superadmin/reports/route.js:1:1)
11:35:17.999     at <unknown> (./app/api/user/[username]/route.js:2:1)
11:35:17.999     at <unknown> (./lib/services/admin.service.js:2:1)
11:35:17.999     at <unknown> (./app/api/admin/challenges/[id]/route.js:1:1)
11:35:18.000     at <unknown> (./app/api/admin/challenges/route.js:1:1)
11:35:18.000     at <unknown> (./app/api/admin/users/[id]/route.js:1:1)
11:35:18.000     at <unknown> (./app/api/admin/users/route.js:1:1)
11:35:18.000     at <unknown> (./app/api/admin/xp-grant/route.js:1:1)
11:35:18.000     at <unknown> (./app/api/session/start/route.js:1:1)
11:35:18.001     at <unknown> (./app/api/superadmin/admins/[id]/route.js:1:1)
11:35:18.001     at <unknown> (./app/api/superadmin/audit-log/route.js:1:1)
11:35:18.001     at <unknown> (./app/api/superadmin/config/route.js:2:1)
11:35:18.001     at <unknown> (./app/api/superadmin/reports/[id]/route.js:1:1)
11:35:18.001     at <unknown> (./app/api/superadmin/reports/route.js:1:1)
11:35:18.001     at <unknown> (./app/api/user/[username]/route.js:2:1)
11:35:18.001     at <unknown> (./app/api/session/start/route.js:2:1)
11:35:18.042 Error: Command "npm run build" exited with 1