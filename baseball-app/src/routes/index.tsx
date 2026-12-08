import { createFileRoute } from "@tanstack/react-router";
import { StudioProvider } from "@/components/studio/studio-context";
import { StudioApp } from "@/components/studio/studio-app";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <StudioProvider>
      <StudioApp />
    </StudioProvider>
  );
}
