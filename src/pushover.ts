const API = "https://api.pushover.net/1";

export type ValidateResponse = {
  status: number;
  devices?: string[];
  errors?: string[];
};

export type SoundsResponse = {
  status: number;
  sounds?: Record<string, string>;
};

export type MessageResponse = {
  status: number;
  errors?: string[];
  request?: string;
};

export type MessagePayload = {
  token: string;
  user: string;
  message: string;
  device?: string;
  sound?: string;
  priority?: string;
  title?: string;
  url?: string;
  retry?: string;
  expire?: string;
};

export const validateUser = async (
  token: string,
  user: string,
): Promise<ValidateResponse> => {
  const res = await fetch(`${API}/users/validate.json`, {
    method: "POST",
    body: new URLSearchParams({ token, user }),
  });
  return (await res.json()) as ValidateResponse;
};

export const fetchSounds = async (token: string): Promise<SoundsResponse> => {
  const res = await fetch(`${API}/sounds.json?token=${token}`);
  return (await res.json()) as SoundsResponse;
};

export const sendMessage = async (
  payload: MessagePayload,
): Promise<{ status: number; json: MessageResponse }> => {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(payload)) if (v) body.set(k, v);

  const res = await fetch(`${API}/messages.json`, { method: "POST", body });
  const json = (await res.json()) as MessageResponse;
  return { status: res.status, json };
};
