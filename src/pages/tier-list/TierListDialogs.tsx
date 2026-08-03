import type { Ref, RefObject } from "react";
import { ClearAllControl } from "@/components/shared/ClearAllControl";
import type { ControlHandle } from "@/components/shared/controlHandle";
import { ExportControl } from "@/components/shared/ExportControl";
import { ImportControl } from "@/components/shared/ImportControl";
import type { TierListData, PresetOption } from "@/data/types";

/**
 * The three ref-based control dialogs shared by every tier-list view. The
 * Character / Weapon / Artifact views used to render this exact JSX (plus the
 * same refs and the same preset-loading effect) verbatim (A5).
 */
export function TierListDialogs({
  importRef,
  exportRef,
  clearRef,
  presetOptions,
  loadPreset,
  onImport,
  onExport,
  author,
  description,
  onClear,
}: {
  importRef: RefObject<ControlHandle | null>;
  exportRef: RefObject<ControlHandle | null>;
  clearRef: RefObject<ControlHandle | null>;
  presetOptions: PresetOption[];
  loadPreset: (path: string) => Promise<TierListData>;
  onImport: (data: TierListData) => void;
  onExport: (author: string, description: string) => void;
  author: string;
  description: string;
  onClear: () => void;
}) {
  return (
    <>
      <ImportControl<TierListData>
        ref={importRef as Ref<ControlHandle>}
        options={presetOptions}
        loadPreset={loadPreset}
        onApply={onImport}
        onLocalImport={onImport}
        variant="tier-list"
      />
      <ExportControl
        ref={exportRef as Ref<ControlHandle>}
        onExport={onExport}
        variant="tier-list"
        defaultAuthor={author}
        defaultDescription={description}
      />
      <ClearAllControl
        ref={clearRef as Ref<ControlHandle>}
        onConfirm={onClear}
        variant="tier-list"
      />
    </>
  );
}
