
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-900 text-white overflow-hidden relative">
      {/* Background Gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[120px]" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/20 rounded-full blur-[100px]" />
        <div className="absolute bottom-[0%] left-[20%] w-[40%] h-[40%] bg-teal-600/10 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 text-center max-w-4xl px-6">
        <div className="mb-8 inline-block rounded-full bg-blue-900/30 px-4 py-1.5 text-sm font-semibold text-blue-400 border border-blue-800/50 backdrop-blur-sm">
          🚀 The Future of Adaptive Learning
        </div>

        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 bg-gradient-to-r from-blue-300 via-white to-purple-300 bg-clip-text text-transparent drop-shadow-sm">
          Adaptive AI <br /> Learning Mentor
        </h1>

        <p className="text-xl text-gray-400 mb-12 max-w-2xl mx-auto leading-relaxed">
          Master any concept with a personalized AI tutor that adapts to your unique learning style. logic, and pace.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            href="/login"
            className="group relative px-8 py-4 bg-white text-gray-900 font-bold rounded-full hover:bg-gray-100 transition-all shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:shadow-[0_0_30px_rgba(255,255,255,0.5)]"
          >
            Get Started
            <span className="inline-block ml-2 transition-transform group-hover:translate-x-1">→</span>
          </Link>

          <Link
            href="/register"
            className="px-8 py-4 bg-transparent border border-gray-700 text-gray-300 font-bold rounded-full hover:bg-gray-800 hover:text-white transition-all backdrop-blur-sm"
          >
            Create Account
          </Link>
        </div>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          <FeatureCard
            icon="🧠"
            title="Deep Understanding"
            desc="Move beyond memorization. Our AI verifies you truly grasp the concepts."
          />
          <FeatureCard
            icon="🎯"
            title="Personalized Path"
            desc="The curriculum adapts in real-time to your weaknesses and learning speed."
          />
          <FeatureCard
            icon="👨‍🏫"
            title="Mentor Guided"
            desc="Real mentors oversee your progress and approve your mastery."
          />
        </div>
      </div>
    </main>
  );
}

function FeatureCard({ icon, title, desc }: { icon: string, title: string, desc: string }) {
  return (
    <div className="p-6 rounded-2xl bg-gray-800/50 border border-gray-700/50 hover:bg-gray-800 hover:border-blue-500/30 transition-all hover:-translate-y-1">
      <div className="text-4xl mb-4">{icon}</div>
      <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
      <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
    </div>
  )
}
