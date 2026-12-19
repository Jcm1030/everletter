import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";
import { StationeryFonts } from "@/components/typography/stationery-fonts";

interface CreatePageProps {
  searchParams: Promise<{
    occasion?: string;
    preset?: string;
    draft?: string;
    template?: string;
    mode?: string;
  }>;
}

export const metadata = {
  title: "Creation Studio — Create a letter",
  description:
    "Compose interactive letters in the guided 2D Creation Studio or switch anytime to the optional 3D EVERLETTER Writing Room.",
};

export default async function CreatePage({ searchParams }: CreatePageProps) {
  const params = await searchParams;
  const initialMode = params.mode === "3d" ? "3d" : "2d";

  return (
    <>
      <StationeryFonts />
      <LetterComposerPreview
        initialOccasionSlug={params.occasion}
        initialPresetSlug={params.preset}
        initialDraftId={params.draft}
        initialTemplateId={params.template}
        initialWorkspaceMode={initialMode}
        showStudioHeader
      />
    </>
  );
}
