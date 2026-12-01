import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Columns3,
  MessageSquare,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import { Button, cx } from '../components/ui';
import { Logo } from '../components/AppLayout';

const FEATURES = [
  {
    icon: Columns3,
    title: 'See the work clearly',
    text: 'Organize tasks on a board, track progress, and spot what needs attention.',
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    icon: CalendarDays,
    title: 'Keep deadlines in view',
    text: 'Bring due dates and project milestones together in one useful calendar.',
    color: 'bg-sky-50 text-sky-600',
  },
  {
    icon: MessageSquare,
    title: 'Keep project conversations close',
    text: 'Ask questions in project chat or start a video call with the team.',
    color: 'bg-violet-50 text-violet-600',
  },
  {
    icon: Users,
    title: 'Give everyone a clear role',
    text: 'Bring teammates into the right projects and assign work with confidence.',
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    icon: BarChart3,
    title: 'Understand your progress',
    text: 'Use project summaries and analytics to see what is moving and what is not.',
    color: 'bg-amber-50 text-amber-600',
  },
  {
    icon: ShieldCheck,
    title: 'Work with the right access',
    text: 'Role-based permissions help keep each person focused on their work.',
    color: 'bg-rose-50 text-rose-600',
  },
];

const PREVIEW_TASKS = [
  { title: 'Map the customer journey', tag: 'Research', color: 'bg-violet-100 text-violet-700' },
  { title: 'Build the dashboard layout', tag: 'Design', color: 'bg-sky-100 text-sky-700' },
  { title: 'Review first concepts', tag: 'Review', color: 'bg-amber-100 text-amber-700' },
];

const WorkspacePreview = () => (
  <div className="relative mx-auto w-full max-w-[620px]">
    <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-indigo-200/70 via-violet-100/60 to-sky-100/70 blur-2xl" />
    <div className="relative rounded-2xl border border-white/80 bg-white p-2 shadow-2xl shadow-indigo-950/10 ring-1 ring-slate-900/5">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        <div className="flex h-10 items-center gap-1.5 border-b border-slate-200 bg-white px-3">
          <span className="h-2 w-2 rounded-full bg-rose-300" />
          <span className="h-2 w-2 rounded-full bg-amber-300" />
          <span className="h-2 w-2 rounded-full bg-emerald-300" />
          <div className="ml-3 flex h-5 min-w-0 flex-1 items-center rounded bg-slate-50 px-2 text-[9px] text-slate-400 sm:max-w-52">
            taskflow.app / projects / website-refresh
          </div>
        </div>

        <div className="flex min-h-[330px]">
          <aside className="hidden w-36 shrink-0 border-r border-slate-200 bg-white p-3 sm:block">
            <div className="flex items-center gap-2 px-1 py-2">
              <img src="/favicon.svg" alt="" className="h-5 w-5" />
              <span className="text-xs font-semibold text-slate-800">TaskFlow</span>
            </div>
            <div className="mt-4 space-y-1">
              {['Dashboard', 'Projects', 'My tasks', 'Calendar'].map((item, index) => (
                <div
                  key={item}
                  className={cx(
                    'rounded-md px-2 py-1.5 text-[10px] font-medium',
                    index === 1 ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500',
                  )}
                >
                  {item}
                </div>
              ))}
            </div>
            <div className="mt-6 border-t border-slate-100 pt-3">
              <p className="px-2 text-[8px] font-semibold uppercase tracking-wider text-slate-400">Your projects</p>
              <div className="mt-2 flex items-center gap-2 rounded-md bg-slate-50 px-2 py-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                <span className="truncate text-[9px] font-medium text-slate-600">Website refresh</span>
              </div>
              <div className="mt-1 flex items-center gap-2 px-2 py-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="truncate text-[9px] text-slate-500">Mobile app</span>
              </div>
            </div>
          </aside>

          <div className="min-w-0 flex-1 p-3 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[9px] text-slate-400">Projects / Website refresh</p>
                <h2 className="mt-1 text-sm font-semibold text-slate-900 sm:text-base">Website refresh</h2>
                <p className="mt-1 text-[9px] text-slate-500 sm:text-[10px]">A clearer home for our customers</p>
              </div>
              <div className="flex -space-x-1.5 pt-1">
                {[
                  ['A', 'bg-indigo-500'],
                  ['M', 'bg-emerald-500'],
                  ['R', 'bg-amber-500'],
                ].map(([initial, color]) => (
                  <span key={initial} className={cx('flex h-6 w-6 items-center justify-center rounded-full text-[9px] font-semibold text-white ring-2 ring-white', color)}>
                    {initial}
                  </span>
                ))}
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[8px] font-medium text-slate-500 ring-2 ring-white">
                  +2
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <p className="text-[9px] text-slate-500">Project progress</p>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-base font-semibold text-slate-900">68%</span>
                  <span className="text-[9px] font-medium text-emerald-600">On track</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-[68%] rounded-full bg-indigo-500" />
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <p className="text-[9px] text-slate-500">Next milestone</p>
                <p className="mt-1.5 text-xs font-semibold text-slate-900">Design review</p>
                <p className="mt-1 text-[9px] text-slate-500">Friday · 4 tasks in progress</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <h3 className="text-[10px] font-semibold text-slate-800">Team board</h3>
              <span className="text-[9px] font-medium text-indigo-600">View project →</span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:gap-2">
              {[
                { label: 'To do', count: '2', dot: 'bg-slate-400', cards: [PREVIEW_TASKS[0]] },
                { label: 'In progress', count: '3', dot: 'bg-indigo-500', cards: [PREVIEW_TASKS[1]] },
                { label: 'In review', count: '1', dot: 'bg-amber-500', cards: [PREVIEW_TASKS[2]] },
              ].map((column) => (
                <div key={column.label} className="min-w-0 rounded-lg bg-slate-100/80 p-1.5 sm:p-2">
                  <div className="flex items-center gap-1 text-[8px] font-medium text-slate-600 sm:text-[9px]">
                    <span className={cx('h-1.5 w-1.5 rounded-full', column.dot)} />
                    <span className="truncate">{column.label}</span>
                    <span className="ml-auto text-slate-400">{column.count}</span>
                  </div>
                  {column.cards.map((task) => (
                    <div key={task.title} className="mt-1.5 rounded-md border border-slate-200/80 bg-white p-1.5 shadow-sm sm:p-2">
                      <p className="text-[8px] font-medium leading-relaxed text-slate-700 sm:text-[9px]">{task.title}</p>
                      <span className={cx('mt-1 inline-block rounded px-1 py-0.5 text-[7px] font-medium', task.color)}>{task.tag}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
    <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl border border-slate-100 bg-white p-3 shadow-xl shadow-slate-900/10 sm:flex">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
        <Check className="h-4 w-4" />
      </span>
      <span>
        <span className="block text-[10px] font-semibold text-slate-800">Progress, at a glance</span>
        <span className="block text-[9px] text-slate-500">Your whole team, moving together</span>
      </span>
    </div>
  </div>
);

const Landing = () => (
  <div className="min-h-screen overflow-hidden bg-white text-slate-900">
    <header className="relative z-10 border-b border-slate-200/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link to="/" aria-label="TaskFlow home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          <a href="#features" className="text-sm font-medium text-slate-600 transition hover:text-indigo-600">Features</a>
          <a href="#how-it-works" className="text-sm font-medium text-slate-600 transition hover:text-indigo-600">How it works</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/login">
            <Button variant="ghost" className="hidden sm:inline-flex">Sign in</Button>
          </Link>
          <Link to="/register">
            <Button size="sm" className="sm:h-10 sm:px-4">Get started <ArrowRight className="h-4 w-4" /></Button>
          </Link>
        </div>
      </div>
    </header>

    <main>
      <section className="relative isolate">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-indigo-50 via-white to-white" />
        <div className="absolute -right-36 top-12 -z-10 h-96 w-96 rounded-full bg-violet-100/50 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[0.88fr_1.12fr] lg:gap-10 lg:pb-28 lg:pt-24">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3 py-1.5 text-xs font-medium text-indigo-700 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              One calm workspace for your team
            </div>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.6rem]">
              Good work happens when the whole team is <span className="text-indigo-600">in sync.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-600 sm:text-lg">
              Plan projects, share responsibilities, and keep every conversation close to the work. Less chasing updates, more moving forward.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register">
                <Button size="lg" className="shadow-lg shadow-indigo-600/20">
                  Start for free <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="secondary">Sign in to your workspace</Button>
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
              {['Projects & tasks', 'Team chat', 'Video calls'].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  {item}
                </span>
              ))}
            </div>
          </div>
          <WorkspacePreview />
        </div>
      </section>

      <section id="features" className="border-y border-slate-100 bg-slate-50/80 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-indigo-600">Everything stays connected</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              From first idea to finished work
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              Give your team a shared view of the plan, the progress, and what needs to happen next.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm shadow-slate-900/[0.02] transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-950/5">
                <span className={cx('flex h-11 w-11 items-center justify-center rounded-xl', feature.color)}>
                  <feature.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-base font-semibold text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div className="max-w-lg">
              <p className="text-sm font-semibold text-indigo-600">A simpler way to work</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                Everyone knows what comes next.
              </h2>
              <p className="mt-4 leading-7 text-slate-600">
                Set up a project once, then keep your team, tasks, and decisions connected as the work moves forward.
              </p>
              <Link to="/register" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                Create your workspace <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { number: '01', icon: Users, title: 'Bring in your team', text: 'Add teammates to the projects they work on.' },
                { number: '02', icon: ClipboardCheck, title: 'Make work clear', text: 'Assign tasks, owners, and realistic deadlines.' },
                { number: '03', icon: Video, title: 'Stay connected', text: 'Share updates in chat or talk face to face.' },
              ].map((step) => (
                <article key={step.number} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <step.icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-semibold tracking-widest text-slate-300">{step.number}</span>
                  </div>
                  <h3 className="mt-5 text-sm font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pb-16 sm:px-8 sm:pb-20">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-700 to-violet-800 px-6 py-12 text-center shadow-xl shadow-indigo-950/15 sm:px-12 sm:py-16">
          <div className="absolute -right-16 -top-32 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-40 -left-16 h-72 w-72 rounded-full bg-violet-400/20 blur-3xl" />
          <div className="relative mx-auto max-w-2xl">
            <p className="text-sm font-medium text-indigo-200">A clearer way to move projects forward</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Make your next project feel more manageable.
            </h2>
            <p className="mx-auto mt-4 max-w-xl leading-7 text-indigo-100">
              Bring the plan, the people, and the conversations into one place.
            </p>
            <Link to="/register" className="mt-7 inline-flex">
              <Button size="lg" className="bg-white text-indigo-700 shadow-lg hover:bg-indigo-50">
                Get started <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </main>

    <footer className="border-t border-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-7 sm:flex-row sm:px-8">
        <Logo />
        <p className="text-xs text-slate-400">© {new Date().getFullYear()} TaskFlow. Work moves better together.</p>
        <Link to="/login" className="text-sm font-medium text-slate-500 transition hover:text-indigo-600">Sign in</Link>
      </div>
    </footer>
  </div>
);

export default Landing;
