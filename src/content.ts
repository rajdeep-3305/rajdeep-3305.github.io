export const layers = [
  { id: "interface", label: "userspace" },
  { id: "platform", label: "framework" },
  { id: "kernel", label: "kernel" },
] as const

export type LayerId = (typeof layers)[number]["id"]

export const about = {
  handle: "@rajdeep-3305",
  location: "Kolkata, India",
  quote: "Fragments drift — some known, some lost, some scripted in quiet code.",
  lead: "Mostly keeping old silicon useful and odd ideas local.",
  body: "I'm Rajdeep, based in Kolkata. On GitHub most of my commits go into AxionAOSP, maintaining device and kernel trees for phones I actually use, writing small Linux drivers in C, and building browser tools when an idea gets stuck in my head.",
  bench: [
    { label: "Device", value: "Redmi Note 12 Pro 5G" },
    { label: "ROM", value: "AxionOS 2.9 Noesis" },
    { label: "Kernel", value: "4.19-cip · MT6877" },
    { label: "Also", value: "everpal · gta4xl" },
    { label: "Writes", value: "C · Java · Kotlin · Python" },
    { label: "Orgs", value: "AxionAOSP · rubyx-prjkt" },
  ],
}

export const veyloglyph = {
  href: "https://rajdeep-3305.github.io/veyloglyph/",
  source: "https://github.com/rajdeep-3305/veyloglyph",
}

export const runedact = {
  href: "https://runedact.onrender.com/",
  source: "https://github.com/rajdeep-3305/Runedact",
  limits: "setrlimit · 2 s CPU · 64 MB RAM · 1 process · AST pass · leak guard",
  coldStart: "Lives on Render's free tier, so the first wake-up takes ~17 s.",
}

export const portingGuides = {
  main: {
    name: "android-porting-guide",
    stars: 25,
    line: "Notes and walkthroughs for custom ROMs, GSIs, recovery porting, AVB, and SELinux headaches.",
    href: "https://github.com/rajdeep-3305/android-porting-guide",
  },
  bbk: {
    name: "bbk-rom-porting",
    stars: 4,
    line: "Field notes from porting ColorOS, OxygenOS, and RealmeUI.",
    href: "https://github.com/rajdeep-3305/bbk-rom-porting",
  },
}

export const hintProblem = {
  prompt: "Given a sorted list of integers and a target, find two numbers that add up to the target.",
  hints: [
    {
      level: "Concept",
      body: "The list is sorted. You can use that order instead of checking every pair.",
    },
    {
      level: "Structure",
      body: "Two indices, one at each end. The sum tells you which one to move.",
    },
    {
      level: "Target",
      body: "If the sum is too small, move the left index right. If it is too large, move the right index left.",
    },
  ],
}

export const hooks = {
  about: "Scroll down for the actual repos behind the handle.",
  interface: "Everything up here runs on a browser canvas or inside a sandboxed subprocess.",
}
