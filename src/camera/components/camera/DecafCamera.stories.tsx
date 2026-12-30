/**
 * @module stories/camera
 * @description Storybook stories for DecafCamera in the CSF3 meta pattern.
 * @summary Covers the front-camera default, the rear camera, the mirrored override, the manual
 * start and capture flow through the React 19 ref handle, the fullscreen preview, the dark
 * palette and a theme override. The hardware story needs a real camera and browser permission;
 * without them the component shows its translated error state, which is also a covered state.
 */
import React, { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { safeImageSrc } from "../../../lib/pipes/safe-html.js";
import {
  DecafCamera,
  type DecafCameraHandle,
  type DecafCameraProps,
} from "./DecafCamera.js";
import { cameraTheme } from "./theme.js";

/**
 * @description Manual start and capture demo driven through the component ref handle.
 * @summary The buttons call `start()`, `capture()`, `switchDevice()` and `stop()`; the captured
 * frame renders only after `safeImageSrc` accepts the `data:image/*` URL.
 */
function ManualCamera(args: DecafCameraProps): React.ReactElement {
  const camera = useRef<DecafCameraHandle>(null);
  const [photo, setPhoto] = useState("");
  const [state, setState] = useState(camera.current?.state ?? "idle");
  const safePhoto = photo ? safeImageSrc(photo) : null;

  return (
    <div className="flex flex-col gap-3">
      <DecafCamera
        {...args}
        ref={camera}
        autostart={false}
        onReady={() => {
          setState("ready");
          args.onReady?.();
        }}
        onFailed={(error) => {
          setState("error");
          args.onFailed?.(error);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-lg bg-primary-600 px-4 py-2 text-sm text-white dark:bg-primary-500"
          onClick={() => {
            void camera.current?.start();
            setState(camera.current?.state ?? state);
          }}
        >
          Start
        </button>
        <button
          type="button"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-200"
          disabled={camera.current?.state !== "ready"}
          onClick={() => setPhoto(camera.current?.capture() ?? "")}
        >
          Capture
        </button>
        <button
          type="button"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-200"
          disabled={(camera.current?.devices.length ?? 0) < 2}
          onClick={() => void camera.current?.switchDevice()}
        >
          Switch camera
        </button>
        <button
          type="button"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-200"
          onClick={() => {
            camera.current?.stop();
            setState("idle");
          }}
        >
          Stop
        </button>
      </div>
      {safePhoto ? (
        <img
          src={safePhoto}
          alt="Captured frame"
          className="w-60 rounded-lg border border-gray-200 dark:border-gray-700"
        />
      ) : null}
    </div>
  );
}

const meta = {
  title: "Entries/Camera",
  component: DecafCamera,
  parameters: { layout: "padded" },
  args: {
    autostart: true,
    facing: "user",
    mirrored: undefined,
    fullscreen: false,
    label: "",
    className: "max-w-md",
    uid: "camera-story-uid",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
    onFailed: fn(),
    onDevicesFound: fn(),
    onReady: fn(),
  },
  argTypes: {
    facing: {
      control: "inline-radio",
      options: ["user", "environment"],
      description: "Camera asked through video.facingMode",
    },
    mirrored: {
      control: "select",
      options: [undefined, true, false],
      description: "Preview flip; unset follows facing",
    },
    fullscreen: {
      control: "boolean",
      description: "Cover the whole viewport instead of the embedded 4:3 frame",
    },
    label: {
      control: "text",
      description: "Accessible name of the preview; empty uses camera.preview",
    },
    className: { control: "text", description: "Extra classes joined to the root slot" },
    enableDarkMode: {
      control: "boolean",
      description: "Follow the dark palette signal when enabled",
    },
    theme: { control: "object", description: "Theme override merged over cameraTheme" },
  },
} satisfies Meta<typeof DecafCamera>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Front camera preview with the default props.
 */
export const Default: Story = {};

/**
 * @description Rear camera requested through `facing="environment"`.
 */
export const RearCamera: Story = {
  name: "Rear camera",
  args: { facing: "environment" },
};

/**
 * @description Front camera with mirroring explicitly turned off.
 */
export const MirroringOff: Story = {
  name: "Mirroring off",
  args: { facing: "user", mirrored: false },
};

/**
 * @description Manual start, capture, device switch and stop through the ref handle.
 */
export const ManualStart: Story = {
  name: "Manual start and capture",
  render: (args) => <ManualCamera {...args} />,
};

/**
 * @description Fullscreen preview covering the viewport.
 */
export const Fullscreen: Story = {
  args: { fullscreen: true },
};

/**
 * @description Camera rendered with the dark palette active.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () =>
          document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return (
        <div className="bg-gray-950 p-4">
          <Story />
        </div>
      );
    },
  ],
};

/**
 * @description Theme override replacing the root and frame slots through `theme`.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      root: `${cameraTheme.root} rounded-xl border border-gray-200 p-4 dark:border-gray-700`,
      frame: `${cameraTheme.frame} rounded-2xl`,
    },
  },
};
