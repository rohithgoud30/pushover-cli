import { intro, outro, select, text, isCancel, cancel, spinner } from "@clack/prompts";

const TOKEN = process.env.PUSHOVER_TOKEN;
const USER = process.env.PUSHOVER_USER;

if (!TOKEN || !USER) {
  console.error("Missing PUSHOVER_TOKEN or PUSHOVER_USER (run via `doppler run`).");
  process.exit(1);
}

const API = "https://api.pushover.net/1";

const loading = spinner();
loading.start("Loading devices and sounds");

const [validateRes, soundsRes] = await Promise.all([
  fetch(`${API}/users/validate.json`, {
    method: "POST",
    body: new URLSearchParams({ token: TOKEN, user: USER }),
  }),
  fetch(`${API}/sounds.json?token=${TOKEN}`),
]);

const validate = (await validateRes.json()) as { devices?: string[]; status?: number };
const soundsJson = (await soundsRes.json()) as { sounds?: Record<string, string> };

loading.stop("Loaded");

if (validate.status !== 1) {
  console.error("Pushover rejected the token/user. Check Doppler secrets.");
  process.exit(1);
}

const deviceOptions = [
  { value: "", label: "All active devices" },
  ...(validate.devices ?? []).map((d) => ({ value: d, label: d })),
];

const soundOptions = [
  { value: "", label: "(Device default sound)" },
  ...Object.entries(soundsJson.sounds ?? {}).map(([value, label]) => ({ value, label })),
];

const priorityOptions = [
  { value: "-2", label: "Lowest" },
  { value: "-1", label: "Low" },
  { value: "0", label: "Normal" },
  { value: "1", label: "High" },
  { value: "2", label: "Emergency" },
];

intro("Push a Notification");

const bail = <T,>(v: T | symbol): T => {
  if (isCancel(v)) {
    cancel("Cancelled.");
    process.exit(0);
  }
  return v;
};

const device = bail(await select({ message: "Device", options: deviceOptions }));
const sound = bail(await select({ message: "Sound", options: soundOptions }));
const priority = bail(
  await select({ message: "Priority", options: priorityOptions, initialValue: "0" }),
);
const title = bail(await text({ message: "Title (optional)", placeholder: "" }));
const message = bail(
  await text({
    message: "Message",
    validate: (v) => (v ? undefined : "Message is required"),
  }),
);
const url = bail(await text({ message: "URL (optional)", placeholder: "" }));

const body = new URLSearchParams({ token: TOKEN, user: USER, message });
const optional: Record<string, string> = {
  device,
  sound,
  title,
  url,
  priority: priority !== "0" ? priority : "",
};
for (const [k, v] of Object.entries(optional)) if (v) body.set(k, v);
if (priority === "2") {
  // Emergency priority requires retry interval + expiry per Pushover API
  body.set("retry", "30");
  body.set("expire", "3600");
}

const sending = spinner();
sending.start("Sending");
const res = await fetch(`${API}/messages.json`, { method: "POST", body });
const json = (await res.json()) as { status: number; errors?: string[] };
sending.stop(res.ok && json.status === 1 ? "Sent" : "Failed");

if (json.status !== 1) {
  console.error(json.errors ?? json);
  process.exit(1);
}

outro("Done");
