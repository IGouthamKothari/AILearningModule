
import type { NextAuthConfig } from "next-auth"

export const authConfig = {
    pages: {
        signIn: '/login',
    },
    callbacks: {
        authorized({ auth, request: { nextUrl } }) {
            const isLoggedIn = !!auth?.user;
            const isOnDashboard = nextUrl.pathname.includes('/dashboard');
            if (isOnDashboard) {
                if (isLoggedIn) return true;
                return false;
            } else if (isLoggedIn) {
                if (nextUrl.pathname.endsWith('/login') || nextUrl.pathname.endsWith('/register')) {
                    // NextJs basePath handles the prefix automatically in URL construction
                    return Response.redirect(new URL(`/ai-learning/dashboard`, nextUrl.origin));
                }
            }
            return true;
        },
    },
    providers: [],
} satisfies NextAuthConfig;

export default authConfig;
