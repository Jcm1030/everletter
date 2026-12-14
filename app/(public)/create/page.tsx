import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";

interface CreatePageProps {
  searchParams: Promise<{
    occasion?: string;
    preset?: string;
    draft?: string;
    mode?: string;
  }>;
}

export const metadata = {
  title: "Writing Room — Create a letter",
  description:
    "Compose interactive letters inside the full-screen 3D EVERLETTER Writing Room or switch to the guided 2D studio.",
};

export default async function CreatePage({ searchParams }: CreatePageProps) {
  const params = await searchParams;
  const initialMode = params.mode === "2d" ? "2d" : "3d";

  return (
    <LetterComposerPreview
      initialOccasionSlug={params.occasion}
      initialPresetSlug={params.preset}
      initialDraftId={params.draft}
      initialWorkspaceMode={initialMode}
      showStudioHeader
    />
  );
}
