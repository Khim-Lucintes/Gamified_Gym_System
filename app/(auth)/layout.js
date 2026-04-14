// Auth layout — middleware already handles all redirects (logged-in → /dashboard,
// logged-out → /login), so this layout is intentionally minimal.
// It simply provides the outer HTML shell for the auth pages.
export default function AuthLayout({ children }) {
  return children
}
