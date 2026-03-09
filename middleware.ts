
import NextAuth from "next-auth"
import authConfig from "./auth.config"

const { auth } = NextAuth(authConfig)
export default auth

export const config = {
    matcher: ["/ai-learning/((?!api|_next/static|_next/image|favicon.ico).*)", "/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
