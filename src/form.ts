import { select, text, isCancel, cancel } from "@clack/prompts";

export type FormAnswers = {
  device: string;
  sound: string;
  priority: string;
  title: string;
  message: string;
  url: string;
};

type Option = { value: string; label: string };

const bail = <T,>(v: T | symbol): T => {
  if (isCancel(v)) {
    cancel("Cancelled.");
    process.exit(0);
  }
  return v;
};

const priorityOptions: Option[] = [
  { value: "-2", label: "Lowest" },
  { value: "-1", label: "Low" },
  { value: "0", label: "Normal" },
  { value: "1", label: "High" },
  { value: "2", label: "Emergency" },
];

export const buildDeviceOptions = (devices: string[]): Option[] => [
  { value: "", label: "All active devices" },
  ...devices.map((d) => ({ value: d, label: d })),
];

export const buildSoundOptions = (sounds: Record<string, string>): Option[] => [
  { value: "", label: "(Device default sound)" },
  ...Object.entries(sounds).map(([value, label]) => ({ value, label })),
];

export const runForm = async (
  deviceOptions: Option[],
  soundOptions: Option[],
): Promise<FormAnswers> => {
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

  return { device, sound, priority, title, message, url };
};
