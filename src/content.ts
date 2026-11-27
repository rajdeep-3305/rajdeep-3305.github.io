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

export const hooks = {
  about: "Scroll down for the actual repos behind the handle.",
  interface: "Everything up here runs on a browser canvas or inside a sandboxed subprocess.",
}
