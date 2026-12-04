export const layers = [
  { id: "interface", label: "userspace" },
  { id: "platform", label: "framework" },
  { id: "kernel", label: "kernel" },
  { id: "hobbies", label: "hobbies" },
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

export const frameworkFixes = [
  {
    repo: "android_axion_sdk",
    pr: "#18",
    diff: "+12/-6",
    line: "Stopped a SystemUI restart from taking system_server down in a soft reboot.",
    note: "Detached stale dragonite binder hooks cleanly when SystemUI died instead of crashing system_server.",
    href: "https://github.com/AxionAOSP/android_axion_sdk/pull/18",
  },
  {
    repo: "android_axion_sdk",
    pr: "#19",
    diff: "+21/-9",
    line: "Fixed game-mode boost handle leaks and multi-process game detection.",
    note: "Released lingering boost handles on package switch and matched child/companion processes in games.",
    href: "https://github.com/AxionAOSP/android_axion_sdk/pull/19",
  },
  {
    repo: "android_frameworks_base",
    pr: "#72",
    diff: "+37/-12",
    line: "Fixed process freezing for non-cached and foreground sibling processes.",
    note: "Multi-process games run companion services at perceptible adj (201) while TOP; the freezer was hitting them mid-OomAdj.",
    href: "https://github.com/AxionAOSP/android_frameworks_base/pull/72",
  },
  {
    repo: "android_frameworks_av",
    pr: "#8",
    diff: "+6/-0",
    line: "Prevented audio effects from suspending software Dolby Atmos.",
    note: "Added the DAP SW UUID (9d4921da-…) to AudioFlinger's suspension bypass list to stop transition glitches.",
    href: "https://github.com/AxionAOSP/android_frameworks_av/pull/8",
  },
  {
    repo: "android_frameworks_av",
    pr: "#9",
    diff: "+906/-0",
    line: "Wired AC4Tbl decoder parameters for Dolby AC4 across av and native.",
    note: "Exposed Dolby AC4 table parameters across frameworks/av and frameworks/native so vendor decoders receive full metadata.",
    href: "https://github.com/AxionAOSP/android_frameworks_av/pull/9",
  },
  {
    repo: "android_system_core",
    pr: "#4",
    diff: "+1/-0",
    line: "Disabled RefBase CallStack unwinding in user builds.",
    note: "Without -DANDROID_UTILS_CALLSTACK_ENABLED=0, stray RefBase destructors symbolized ~50-frame stacks (~20 ms each on device).",
    href: "https://github.com/AxionAOSP/android_system_core/pull/4",
  },
  {
    repo: "android_frameworks_base",
    pr: "#51",
    diff: "+4/-4",
    line: "Relaxed default 5G NR SA SS-RSRP thresholds and dual-SIM roaming UI.",
    note: "AOSP defaults demanded -65 dBm for full bars even when real-world 5G SA sits smoothly around -90 to -115 dBm.",
    href: "https://github.com/AxionAOSP/android_frameworks_base/pull/51",
  },
  {
    repo: "android_external_wpa_supplicant_8",
    pr: "#1",
    diff: "+621/-1",
    line: "Imported MediaTek WLAN chip OUI updates.",
    note: "Brought in MediaTek vendor OUI definitions needed for MTK Wi-Fi targets on AOSP.",
    href: "https://github.com/AxionAOSP/android_external_wpa_supplicant_8/pull/1",
  },
]

export const axionOrg = {
  href: "https://github.com/AxionAOSP",
  searchHref: "https://github.com/search?q=is%3Apr+author%3Arajdeep-3305&type=pullrequests",
  line: "Most of this goes into @AxionAOSP, alongside maintaining the official rubyx OTA channel from v2.3 through v2.9.",
}

export const deviceTrees = [
  {
    name: "rubyx-prjkt",
    target: "Redmi Note 12 Pro / Pro+ 5G · MT6877",
    line: "Device, vendor, MIUI/Leica camera, Dolby Atmos + Vision, MediaTek IMS, and kernel trees.",
    href: "https://github.com/rubyx-prjkt",
    secondaryLabel: "device_xiaomi_rubyx",
    secondaryHref: "https://github.com/rubyx-prjkt/device_xiaomi_rubyx",
  },
  {
    name: "gta4xl-unified",
    target: "Galaxy Tab S6 Lite · Exynos",
    line: "Unified device, kernel, vendor, and Samsung SLSI graphics/audio HAL manifests.",
    href: "https://github.com/gta4xl-unified",
    secondaryLabel: "local_manifests",
    secondaryHref: "https://github.com/gta4xl-unified/local_manifests",
  },
  {
    name: "everpal",
    target: "Redmi Note 11T 5G / POCO M4 Pro 5G",
    line: "Device, vendor, and proprietary MIUI camera trees.",
    href: "https://github.com/rajdeep-3305/device_xiaomi_miuicamera-everpal",
    secondaryLabel: "vendor_miuicamera",
    secondaryHref: "https://github.com/rajdeep-3305/vendor_xiaomi_miuicamera-everpal",
  },
]

export const ringbuf = {
  href: "https://github.com/rajdeep-3305/linux-ringbuf-driver",
  lines: 677,
  licence: "GPL-2.0",
}

export const kernelTree = {
  href: "https://github.com/rubyx-prjkt/kernel_xiaomi_mt6877",
  ksuHref: "https://github.com/rajdeep-3305/KernelSU-Next",
  line: "Downstream 4.19.325-cip merges, an epoll_pwait2 backport, and KernelSU-Next / eclipse-ksu branches for MT6877.",
}

export const hobbies = {
  lead: "Away from logs and device trees, most downtime goes to songs on repeat, dense books, and cats.",
  music: {
    label: "Listening",
    title: "Songs on repeat",
    line: "There is usually music running in the background — late-night albums and long loops while tracing logs, reading, or just staring at the ceiling.",
  },
  cats: {
    label: "Company",
    title: "Cats around the desk",
    line: "Quiet company nearby while builds compile (including the one sitting up on the cover — go boop its nose).",
  },
  reading: [
    {
      author: "Franz Kafka",
      titles: ["The Metamorphosis", "The Trial", "The Castle"],
      note: "Claustrophobic rooms, absurd mazes, and systems with no clear manual.",
    },
    {
      author: "Fyodor Dostoevsky",
      titles: ["Crime and Punishment", "Notes from Underground", "The Brothers Karamazov"],
      note: "Restless monologues, guilt, and arguments that go all night.",
    },
    {
      author: "Friedrich Nietzsche",
      titles: ["Thus Spoke Zarathustra", "Beyond Good and Evil", "The Gay Science"],
      note: "Sharp aphorisms to read slowly in small doses.",
    },
  ],
}

export const hooks = {
  about: "Scroll down for the actual repos behind the handle.",
  interface: "Everything up here runs on a browser canvas or inside a sandboxed subprocess.",
  platform: "Beneath the UI, most of the real time goes to binder, audio HALs, and stubborn device trees.",
  kernel: "Past the framework, it is just C structs, wait queues, and 4.19 backports.",
  hobbies: "Past the hardware, just quiet playlists, worn paperbacks, and cats.",
}

export const contactLinks = [
  {
    label: "GitHub",
    value: "github.com/rajdeep-3305",
    href: "https://github.com/rajdeep-3305",
  },
  {
    label: "AxionAOSP",
    value: "github.com/AxionAOSP",
    href: "https://github.com/AxionAOSP",
  },
  {
    label: "rubyx",
    value: "github.com/rubyx-prjkt",
    href: "https://github.com/rubyx-prjkt",
  },
  {
    label: "Telegram",
    value: "t.me/casanova_3305",
    href: "https://t.me/casanova_3305",
  },
  {
    label: "Source",
    value: "github.com/rajdeep-3305/rajdeep-3305.github.io",
    href: "https://github.com/rajdeep-3305/rajdeep-3305.github.io",
  },
]

export const pollSource = `static __poll_t ringbuf_poll(struct file *filp, poll_table *wait)
{
	struct ringbuf_channel *chan = filp->private_data;
	size_t buffered;
	__poll_t mask = 0;

	if (!chan)
		return EPOLLERR;

	poll_wait(filp, &chan->read_queue, wait);
	poll_wait(filp, &chan->write_queue, wait);

	buffered = READ_ONCE(chan->count);
	if (buffered > 0)
		mask |= EPOLLIN | EPOLLRDNORM;
	if (buffered < chan->capacity)
		mask |= EPOLLOUT | EPOLLWRNORM;

	return mask;
}`
