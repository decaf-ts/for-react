/**
 * @module stories/card
 * @description Storybook stories for DecafCard in the CSF3 meta pattern.
 * @summary Covers the default card through Controls, the title/description variants, the
 * composed companions, the button and anchor branches, the internal route branch, disabled
 * state, colors, box shadows, image positions, translation, borders, dark mode and theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafCard } from "./DecafCard.js";
import { DecafCardTitle } from "./DecafCardTitle.js";
import { DecafCardSubtitle } from "./DecafCardSubtitle.js";
import { DecafCardDescription } from "./DecafCardDescription.js";
import { DecafCardMeta } from "./DecafCardMeta.js";

const meta = {
  title: "Surfaces/Card",
  component: DecafCard,
  parameters: { layout: "centered" },
  args: {
    theme: undefined,
    title: "Card Title",
    description: "Card description text.",
    className: "",
    onClick: fn(),
  },
  argTypes: {
    size: {
      control: "select",
      options: ["blank", "small", "default", "medium", "large"],
      description: "Body padding scale",
    },
    boxShadow: {
      control: "inline-radio",
      options: ["none", "small", "default", "medium", "large"],
      description: "Surface elevation",
    },
    color: {
      control: "select",
      options: [
        undefined,
        "primary",
        "secondary",
        "tertiary",
        "success",
        "warning",
        "info",
        "danger",
        "error",
        "light",
        "medium",
        "dark",
        "transparent",
        "default",
      ],
      description: "Semantic surface color",
    },
    imagePosition: {
      control: "inline-radio",
      options: ["top", "bottom", "left", "right"],
      description: "Image placement",
    },
  },
} satisfies Meta<typeof DecafCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default card driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Card with title and description.
 */
export const WithDescription: Story = {
  args: { title: "With Description", description: "Some detailed description here." },
};

/**
 * @description Card with title and description and composition companions.
 */
export const ComposedContent: Story = {
  name: "Composed content",
  render: () => (
    <DecafCard>
      <DecafCardMeta className="mb-1">Task</DecafCardMeta>
      <DecafCardTitle>Weekly report</DecafCardTitle>
      <DecafCardSubtitle>Last 7 days</DecafCardSubtitle>
      <DecafCardDescription content="Summarized activity for the current week." />
    </DecafCard>
  ),
};

/**
 * @description Card without a header block.
 */
export const NoTitle: Story = {
  name: "No title",
  render: () => (
    <DecafCard title="" description="">
      <p>Projected content without a header.</p>
    </DecafCard>
  ),
};

/**
 * @description Button card with click wiring.
 */
export const ButtonCard: Story = {
  name: "Button card",
  args: {
    title: "Clickable card",
    description: "The whole card behaves as a button.",
    button: true,
  },
};

/**
 * @description Anchor card to an external URL.
 */
export const AnchorCard: Story = {
  name: "Anchor card",
  args: {
    title: "External link",
    description: "Renders as an anchor with the forwarded attributes.",
    href: "https://example.com",
    target: "_blank",
    rel: "noopener",
  },
};

/**
 * @description Internal route anchor card.
 */
export const InternalRouteCard: Story = {
  name: "Internal route card",
  args: {
    title: "Go to invoices",
    description: "Internal hrefs navigate through the router.",
    href: "/invoices",
    routerDirection: "forward",
  },
};

/**
 * @description Disabled button card.
 */
export const DisabledButtonCard: Story = {
  name: "Disabled button card",
  args: {
    title: "Disabled card",
    description: "Clicks are blocked and styling dims.",
    button: true,
    disabled: true,
  },
};

/**
 * @description Gallery walking the semantic color surfaces.
 */
export const Colors: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {(
        [
          "primary",
          "secondary",
          "tertiary",
          "success",
          "warning",
          "info",
          "danger",
          "light",
          "medium",
          "dark",
          "transparent",
          "default",
        ] as const
      ).map((color) => (
        <DecafCard key={color} color={color} title={color} />
      ))}
    </div>
  ),
};

/**
 * @description Gallery walking the box shadow scale.
 */
export const BoxShadows: Story = {
  name: "Box shadows",
  render: () => (
    <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
      {(["none", "small", "default", "medium", "large"] as const).map((shadow) => (
        <DecafCard key={shadow} title={shadow} description="boxShadow" boxShadow={shadow} />
      ))}
    </div>
  ),
};

/**
 * @description Gallery walking the body size scale.
 */
export const Sizes: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {(["blank", "small", "default", "medium", "large"] as const).map((size) => (
        <DecafCard key={size} title={size} description="Body size" size={size} />
      ))}
    </div>
  ),
};

/**
 * @description Gallery of image placements with the fixed grid assets.
 */
export const ImagePositions: Story = {
  name: "Image positions",
  render: () => (
    <div className="grid grid-cols-1 gap-4">
      <DecafCard
        title="Top image"
        description="Image above the content."
        image="/assets/images/grid-image/image-01.svg"
        imageAlt="Top"
      />
      <DecafCard
        title="Left image"
        description="Row layout with the image on the side."
        image="/assets/images/grid-image/image-02.svg"
        imageAlt="Left"
        imagePosition="left"
      />
      <DecafCard
        title="Right image"
        description="Row layout with the image on the right."
        image="/assets/images/grid-image/image-03.svg"
        imageAlt="Right"
        imagePosition="right"
      />
      <DecafCard
        title="Bottom image"
        description="Image below the content."
        image="/assets/images/grid-image/image-04.svg"
        imageAlt="Bottom"
        imagePosition="bottom"
      />
    </div>
  ),
};

/**
 * @description Translation contract with translatable true and false.
 */
export const TranslatableTitle: Story = {
  name: "Translatable title",
  render: () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <DecafCard title="menu.dashboard" description="Translated with the default translatable=true." />
      <DecafCard
        title="menu.dashboard"
        translatable={false}
        description="Rendered verbatim with translatable=false."
      />
    </div>
  ),
};

/**
 * @description Border tri-state gallery.
 */
export const Borders: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <DecafCard title="Default surface" description="Borders undefined follows the surface (outlined)." />
      <DecafCard title="Forced border" description="borders=true on the neutral surface." borders={true} />
      <DecafCard title="No border" description="borders=false removes the outline." borders={false} />
      <DecafCard title="Colored default" description="Color surface has no outline by default." color="primary" />
      <DecafCard
        title="Colored border"
        description="borders=true forces the outline on a colored surface."
        color="primary"
        borders={true}
      />
    </div>
  ),
};

/**
 * @description Dark mode gallery.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () => document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return <Story />;
    },
  ],
  render: () => (
    <div className="grid grid-cols-1 gap-4 bg-gray-950 p-4 sm:grid-cols-2">
      <DecafCard>
        <DecafCardMeta className="mb-1">Task</DecafCardMeta>
        <DecafCardTitle>Weekly report</DecafCardTitle>
        <DecafCardSubtitle>Last 7 days</DecafCardSubtitle>
        <DecafCardDescription content="Summarized activity for the current week." />
      </DecafCard>
      <DecafCard color="primary" title="Primary" />
      <DecafCard color="success" title="Success" />
      <DecafCard color="error" title="Error" />
      <DecafCard
        title="Top image"
        image="/assets/images/grid-image/image-01.svg"
        imageAlt="Top"
      />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    title: "Theme override",
    theme: { titleWrap: "p-4", titleDivider: "border-b-2" },
  },
};
