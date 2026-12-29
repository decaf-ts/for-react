/**
 * @module stories/renderer
 * @description Storybook stories for {@link DecafRenderer}, the public renderer of the Decaf
 * rendering engine, in the CSF3 meta pattern.
 * @summary Covers both render sources - a direct component (registered selector and component
 * type) and a decorated model (CREATE, READ, UPDATE and DELETE) - plus projected content, an
 * explicit tag override, event bubbling through `onListen` wired to an Actions spy and the
 * closing Dark mode story carrying the `dcf-palette-dark` palette.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { uimodel } from "@decaf-ts/ui-decorators";
import { RgxRenderingEngine } from "../../engine/RgxRenderingEngine.js";
import { DecafCard } from "../card/DecafCard.js";
import { registerDefaultComponents } from "../register-defaults.js";
import { DecafRenderer } from "./DecafRenderer.js";

const STORY_BUTTON_TAG = "ngx-decaf-renderer-story-button";

function RendererStoryButton(props: Record<string, any>): React.ReactElement {
  const { node, ref } = props;
  return (
    <button
      type="button"
      className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-900 dark:border-gray-600 dark:text-gray-100"
      ref={ref as React.Ref<HTMLButtonElement>}
      onClick={() =>
        node?.emit("clickEvent", {
          name: "clickEvent",
          data: { clicked: true },
        })
      }
    >
      {props["label"] ?? "Click me"}
    </button>
  );
}

@uimodel("ngx-decaf-card", {
  title: "Model source",
  description: "Rendered from decorated model metadata.",
})
@model()
class RendererStoryModel extends Model {
  name!: string;

  constructor(args: ModelArg<RendererStoryModel> = {}) {
    super(args);
  }
}

function registerStoryComponents(): void {
  registerDefaultComponents();
  RgxRenderingEngine.registerComponent(
    STORY_BUTTON_TAG,
    RendererStoryButton,
    { kind: "display" }
  );
}

const meta = {
  title: "Renderers/Renderer",
  component: DecafRenderer,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => {
      registerStoryComponents();
      return <Story />;
    },
  ],
  args: {
    theme: undefined,
    onListen: fn(),
  },
} satisfies Meta<typeof DecafRenderer>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Direct component source resolved by registered selector.
 * @summary `tag="ngx-decaf-card"` has the highest selection precedence; the engine
 * materializes the registered card and hydrates the caller props onto it.
 */
export const Default: Story = {
  args: {
    tag: "ngx-decaf-card",
    props: {
      title: "Rendered by tag",
      description:
        "Dynamically materialized by the engine from a registered selector.",
    },
  },
};

/**
 * @description Direct component source given as a component type.
 */
export const ComponentTypeSource: Story = {
  name: "Component type source",
  args: {
    tag: DecafCard as never,
    props: {
      title: "Rendered by type",
      description:
        "The engine received the DecafCard component itself, not a selector.",
    },
  },
};

/**
 * @description Consumer content projected inside the rendered component.
 */
export const ProjectedContent: Story = {
  name: "Projected content",
  args: {
    tag: "ngx-decaf-card",
    props: {
      title: "Projected content",
      description: "The body below is projected inside the rendered card.",
    },
    content: (
      <p className="text-sm text-gray-600 dark:text-gray-300">
        This paragraph is written as the renderer content prop and projected
        into the rendered component.
      </p>
    ),
  },
};

/**
 * @description Model source under CREATE.
 */
export const ModelSource: Story = {
  name: "Model source",
  args: {
    model: new RendererStoryModel({ name: "Demo Item" }),
    operation: OperationKeys.CREATE,
  },
};

/**
 * @description Model source under READ.
 */
export const ModelSourceRead: Story = {
  name: "Model source READ",
  args: {
    model: new RendererStoryModel({ name: "Demo Item" }),
    operation: OperationKeys.READ,
  },
};

/**
 * @description Model source under UPDATE.
 */
export const ModelSourceUpdate: Story = {
  name: "Model source UPDATE",
  args: {
    model: new RendererStoryModel({ name: "Demo Item" }),
    operation: OperationKeys.UPDATE,
  },
};

/**
 * @description Model source under DELETE.
 */
export const ModelSourceDelete: Story = {
  name: "Model source DELETE",
  args: {
    model: new RendererStoryModel({ name: "Demo Item" }),
    operation: OperationKeys.DELETE,
  },
};

/**
 * @description Explicit tag override for a model operation.
 */
export const ExplicitTagOverride: Story = {
  name: "Explicit tag override",
  args: {
    model: new RendererStoryModel({ name: "Read-rendered card" }),
    tag: "ngx-decaf-card",
    operation: OperationKeys.READ,
    globals: {
      title: "Read-rendered card",
      description:
        "Selected by the explicit tag for READ while retaining model context.",
    },
  },
};

/**
 * @description Event bubbling from the rendered tree to `onListen`.
 */
export const EventBubbling: Story = {
  name: "Event bubbling",
  args: {
    tag: STORY_BUTTON_TAG,
    props: { label: "Emit a clickEvent" },
  },
};

/**
 * @description Dark mode gallery carrying the `dcf-palette-dark` palette.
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
      return <Story />;
    },
  ],
  args: {
    tag: "ngx-decaf-card",
    props: {
      title: "Dark rendered card",
      description: "Materialized by the renderer under the dark palette.",
      button: true,
    },
  },
};
