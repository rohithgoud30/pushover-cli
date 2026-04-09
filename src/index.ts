import { intro, outro, spinner } from "@clack/prompts";
import { validateUser, fetchSounds, sendMessage, type MessagePayload } from "./pushover.ts";
import { buildDeviceOptions, buildSoundOptions, runForm } from "./form.ts";

const TOKEN = process.env.PUSHOVER_TOKEN;
const USER = process.env.PUSHOVER_USER;

if (!TOKEN || !USER) {
  console.error("Missing PUSHOVER_TOKEN or PUSHOVER_USER (run via `doppler run`).");
  process.exit(1);
}

intro("Push a Notification");

const loading = spinner();
loading.start("Loading devices and sounds");

const [validate, soundsJson] = await Promise.all([
  validateUser(TOKEN, USER),
  fetchSounds(TOKEN),
]);

loading.stop("Loaded");

if (validate.status !== 1) {
  console.error("Pushover rejected the token/user. Check Doppler secrets.");
  console.error(validate.errors ?? validate);
  process.exit(1);
}

const answers = await runForm(
  buildDeviceOptions(validate.devices ?? []),
  buildSoundOptions(soundsJson.sounds ?? {}),
);

const payload: MessagePayload = {
  token: TOKEN,
  user: USER,
  message: answers.message,
  device: answers.device,
  sound: answers.sound,
  title: answers.title,
  url: answers.url,
  priority: answers.priority !== "0" ? answers.priority : undefined,
};

if (answers.priority === "2") {
  // Emergency priority requires retry interval + expiry per Pushover API
  payload.retry = "30";
  payload.expire = "3600";
}

const sending = spinner();
sending.start("Sending");
const { status, json } = await sendMessage(payload);
sending.stop(status === 200 && json.status === 1 ? "Sent" : "Failed");

if (json.status !== 1) {
  console.error(json.errors ?? json);
  process.exit(1);
}

outro("Done");
