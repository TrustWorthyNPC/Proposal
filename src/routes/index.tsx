import { createFileRoute } from "@tanstack/react-router";
import { StoryExperience } from "@/components/story/story-experience";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "A Story Written in Grey · For Tanishka" },
      {
        name: "description",
        content:
          "A moonlit little story for Tanishka, Tanu, and Kittu — told in memories, quiet words, and one important question.",
      },
      { property: "og:title", content: "A Story Written in Grey · For Tanishka" },
      {
        property: "og:description",
        content:
          "A moonlit little story for Tanishka, Tanu, and Kittu — told in memories, quiet words, and one important question.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "A Story Written in Grey" },
      { property: "og:locale", content: "en_US" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "A Story Written in Grey · For Tanishka" },
      {
        name: "twitter:description",
        content:
          "A moonlit little story for Tanishka, Tanu, and Kittu — told in memories, quiet words, and one important question.",
      },
      { name: "theme-color", content: "#0e1118" },
    ],
  }),
  component: Index,
});

function Index() {
  return <StoryExperience />;
}
