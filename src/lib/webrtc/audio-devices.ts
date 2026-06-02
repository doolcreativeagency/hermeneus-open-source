export type AudioDeviceOption = {
  deviceId: string;
  label: string;
};

export function supportsOutputSelection() {
  return (
    typeof HTMLMediaElement !== "undefined" &&
    typeof (HTMLMediaElement.prototype as HTMLMediaElement & { setSinkId?: unknown })
      .setSinkId === "function"
  );
}

export async function ensureMicrophonePermission() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  return stream;
}

export async function listAudioDevices(): Promise<{
  inputs: AudioDeviceOption[];
  outputs: AudioDeviceOption[];
}> {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const inputs: AudioDeviceOption[] = [];
  const outputs: AudioDeviceOption[] = [];

  for (const device of devices) {
    if (device.kind === "audioinput") {
      inputs.push({
        deviceId: device.deviceId,
        label: device.label || `Micrófono ${inputs.length + 1}`,
      });
    }
    if (device.kind === "audiooutput") {
      outputs.push({
        deviceId: device.deviceId,
        label: device.label || `Altavoz ${outputs.length + 1}`,
      });
    }
  }

  return { inputs, outputs };
}

export async function getMicrophoneStream(deviceId?: string) {
  const constraints: MediaStreamConstraints = {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
    },
  };

  return navigator.mediaDevices.getUserMedia(constraints);
}

export async function applyAudioOutputDevice(
  element: HTMLAudioElement,
  deviceId: string,
) {
  if (!supportsOutputSelection() || !deviceId) {
    return;
  }

  const mediaElement = element as HTMLMediaElement & {
    setSinkId: (id: string) => Promise<void>;
  };
  await mediaElement.setSinkId(deviceId);
}
